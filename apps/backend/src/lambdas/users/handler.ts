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
  badRequest,
  notFound,
  unauthorized,
  serverError,
  corsPreflightResponse
} from '@layer/http';
import { createContextLogger } from '@layer/logger';
import {
  validateBody,
  isValidationError,
  EmailSchema
} from '@layer/validation';
import { verifyToken, extractTokenFromHeader } from '@layer/jwt';
import { hashPassword } from '@layer/bcrypt';
import { jsonParseErrorHandler } from '@layer/middleware';

// Validation Schemas
const UpdateUserSchema = z.object({
  name: z.string().min(1).max(32).optional(),
  email: EmailSchema.optional(),
  about: z.string().optional(),
  password: z.string().min(8).optional()
});

type UpdateUserInput = z.infer<typeof UpdateUserSchema>;

const baseHandler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  const log = createContextLogger(context);
  const method = event.requestContext.httpMethod;
  const path = event.path; // Use event.path instead of resourcePath for actual path

  log.info({ method, path }, 'Users request received');

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    return corsPreflightResponse();
  }

  try {
    // Verify authentication - handle case-insensitive headers from API Gateway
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

    const db = await getMongoClient();
    const usersCollection = db.collection('users');

    // GET /users (admin only)
    if (method === 'GET' && !path.includes('/users/')) {
      if (payload.role !== '1') {
        return unauthorized('Admin access required');
      }

      const users = await usersCollection
        .find({}, { projection: { password: 0 } })
        .toArray();

      return ok(users);
    }

    // GET /users/:id
    if (method === 'GET' && path.includes('/users/')) {
      const pathParts = path.split('/');
      const userId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(userId)) {
        return badRequest('Invalid user ID');
      }

      const user = await usersCollection.findOne(
        { _id: new ObjectId(userId) },
        { projection: { password: 0 } }
      );

      if (!user) {
        return notFound('User not found');
      }

      return ok(user);
    }

    // PUT /users/:id (update own profile or admin)
    if (method === 'PUT' && path.includes('/users/')) {
      const pathParts = path.split('/');
      const userId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(userId)) {
        return badRequest('Invalid user ID');
      }

      // Check if user is updating their own profile or is admin
      if (payload.sub !== userId && payload.role !== '1') {
        return unauthorized('You can only update your own profile');
      }

      const body = event.body;
      const validated = validateBody(UpdateUserSchema, body) as UpdateUserInput;

      if (isValidationError(validated)) {
        return validated;
      }

      const validatedData = validated;
      const updateData: Partial<UpdateUserInput> & { updatedAt: Date } = {
        ...validatedData,
        updatedAt: new Date()
      };

      // If password is being updated, hash it
      if (updateData.password) {
        updateData.password = await hashPassword(updateData.password);
      }

      // If email is being updated, check it's not taken
      if (updateData.email) {
        const existingUser = await usersCollection.findOne({
          email: updateData.email.toLowerCase(),
          _id: { $ne: new ObjectId(userId) }
        });

        if (existingUser) {
          return badRequest('Email already in use');
        }

        updateData.email = updateData.email.toLowerCase();
      }

      const result = await usersCollection.findOneAndUpdate(
        { _id: new ObjectId(userId) },
        { $set: updateData },
        { returnDocument: 'after', projection: { password: 0 } }
      );

      if (!result) {
        return notFound('User not found');
      }

      log.info({ userId }, 'User updated successfully');

      return ok(result, 'User updated successfully');
    }

    // DELETE /users/:id (admin only)
    if (method === 'DELETE' && path.includes('/users/')) {
      if (payload.role !== '1') {
        return unauthorized('Admin access required');
      }

      const pathParts = path.split('/');
      const userId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(userId)) {
        return badRequest('Invalid user ID');
      }

      const result = await usersCollection.deleteOne({
        _id: new ObjectId(userId)
      });

      if (result.deletedCount === 0) {
        return notFound('User not found');
      }

      log.info({ userId }, 'User deleted successfully');

      return ok({ message: 'User deleted successfully' });
    }

    return badRequest('Unsupported route');
  } catch (error) {
    log.error({ error }, 'Users handler error');
    return serverError('An error occurred processing your request');
  }
};

export const handler = middy(baseHandler)
  .use(httpJsonBodyParser({ disableContentTypeError: true }))
  .use(jsonParseErrorHandler())
  .use(httpErrorHandler());
