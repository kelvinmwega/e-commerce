import {
  APIGatewayProxyEvent,
  APIGatewayProxyResult,
  Context
} from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import { z } from 'zod';
import { ObjectId } from 'mongodb';

import { getMongoClient } from '@layer/db-client';
import {
  ok,
  created,
  badRequest,
  notFound,
  unauthorized,
  serverError,
  corsPreflightResponse
} from '@layer/http';
import { createContextLogger } from '@layer/logger';
import { validateBody, isValidationError } from '@layer/validation';
import { verifyToken, extractTokenFromHeader } from '@layer/jwt';
import { jsonParseErrorHandler } from '@layer/middleware';

// Validation Schemas
const CreateCategorySchema = z.object({
  name: z.string().min(1).max(32)
});

const UpdateCategorySchema = z.object({
  name: z.string().min(1).max(32)
});

type CreateCategoryInput = z.infer<typeof CreateCategorySchema>;
type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>;

const baseHandler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  const log = createContextLogger(context);
  const method = event.requestContext.httpMethod;
  const path = event.path; // Use event.path instead of resourcePath for actual path

  log.info({ method, path }, 'Categories request received');

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    return corsPreflightResponse();
  }

  try {
    const db = await getMongoClient();
    const categoriesCollection = db.collection('categories');

    // GET /categories (public)
    if (method === 'GET' && !path.includes('/categories/')) {
      const categories = await categoriesCollection
        .find()
        .sort({ name: 1 })
        .toArray();

      return ok(categories);
    }

    // GET /categories/:id (public)
    if (method === 'GET' && path.includes('/categories/')) {
      const pathParts = path.split('/');
      const categoryId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(categoryId)) {
        return badRequest('Invalid category ID');
      }

      const category = await categoriesCollection.findOne({
        _id: new ObjectId(categoryId)
      });

      if (!category) {
        return notFound('Category not found');
      }

      return ok(category);
    }

    // Verify authentication for write operations
    const authHeader =
      event.headers?.['authorization'] || event.headers?.['Authorization'];
    const token = extractTokenFromHeader(authHeader);
    if (!token) {
      return unauthorized('No token provided');
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return unauthorized('Invalid or expired token');
    }

    // Check if user is admin
    if (payload.role !== '1') {
      return unauthorized('Admin access required');
    }

    // POST /categories (admin only)
    if (method === 'POST') {
      const body = event.body;
      const validated = validateBody(
        CreateCategorySchema,
        body
      ) as CreateCategoryInput;

      if (isValidationError(validated)) {
        return validated;
      }

      const { name } = validated;

      // Check if category already exists
      const existingCategory = await categoriesCollection.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') }
      });

      if (existingCategory) {
        return badRequest('Category already exists with that name');
      }

      const result = await categoriesCollection.insertOne({
        name,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const category = await categoriesCollection.findOne({
        _id: result.insertedId
      });

      log.info({ categoryId: result.insertedId, name }, 'Category created');

      return created(category, 'Category created successfully');
    }

    // PUT /categories/:id (admin only)
    if (method === 'PUT' && path.includes('/categories/')) {
      const pathParts = path.split('/');
      const categoryId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(categoryId)) {
        return badRequest('Invalid category ID');
      }

      const body = event.body;
      const validated = validateBody(
        UpdateCategorySchema,
        body
      ) as UpdateCategoryInput;

      if (isValidationError(validated)) {
        return validated;
      }

      const { name } = validated;

      // Check if another category with same name exists
      const existingCategory = await categoriesCollection.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        _id: { $ne: new ObjectId(categoryId) }
      });

      if (existingCategory) {
        return badRequest('Another category already exists with that name');
      }

      const result = await categoriesCollection.findOneAndUpdate(
        { _id: new ObjectId(categoryId) },
        { $set: { name, updatedAt: new Date() } },
        { returnDocument: 'after' }
      );

      if (!result) {
        return notFound('Category not found');
      }

      log.info({ categoryId, name }, 'Category updated');

      return ok(result, 'Category updated successfully');
    }

    // DELETE /categories/:id (admin only)
    if (method === 'DELETE' && path.includes('/categories/')) {
      const pathParts = path.split('/');
      const categoryId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(categoryId)) {
        return badRequest('Invalid category ID');
      }

      // Check if any products use this category
      const productsCount = await db.collection('products').countDocuments({
        category: new ObjectId(categoryId)
      });

      if (productsCount > 0) {
        return badRequest(
          `Cannot delete category. ${productsCount} products are using it.`
        );
      }

      const result = await categoriesCollection.deleteOne({
        _id: new ObjectId(categoryId)
      });

      if (result.deletedCount === 0) {
        return notFound('Category not found');
      }

      log.info({ categoryId }, 'Category deleted');

      return ok({ message: 'Category deleted successfully' });
    }

    return badRequest('Unsupported route');
  } catch (error) {
    log.error({ error }, 'Categories handler error');
    return serverError('An error occurred processing your request');
  }
};

export const handler = middy(baseHandler)
  .use(httpJsonBodyParser({ disableContentTypeError: true }))
  .use(jsonParseErrorHandler())
  .use(httpErrorHandler());
