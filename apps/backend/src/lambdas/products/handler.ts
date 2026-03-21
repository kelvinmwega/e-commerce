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
import {
  validateBody,
  isValidationError,
  ObjectIdSchema
} from '@layer/validation';
import { verifyToken, extractTokenFromHeader } from '@layer/jwt';
import { processAndUploadImage, deleteFromS3 } from '@layer/s3-utils';
import { jsonParseErrorHandler } from '@layer/middleware';

// Rewrite a stored direct-S3 URL to a CloudFront URL when CLOUDFRONT_DOMAIN is set.
// Products uploaded before CloudFront was configured have s3.amazonaws.com URLs stored
// in MongoDB. This corrects them on read without requiring a data migration.
const CLOUDFRONT_DOMAIN = process.env.CLOUDFRONT_DOMAIN;
const S3_URL_PATTERN = /^https?:\/\/[^/]+\.amazonaws\.com\/(.+)$/;

function toCloudFrontUrl(url: string | undefined): string {
  if (!url || !CLOUDFRONT_DOMAIN) return url || '';
  const match = url.match(S3_URL_PATTERN);
  return match ? `https://${CLOUDFRONT_DOMAIN}/${match[1]}` : url;
}

// Validation Schemas
const DimensionsSchema = z.object({
  length: z.number().positive().optional(), // mm
  width: z.number().positive().optional(), // mm
  height: z.number().positive().optional(), // mm
  weight: z.number().positive().optional() // kg
});

const CreateProductSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().positive(),
  category: ObjectIdSchema,
  quantity: z.number().int().nonnegative(),
  sold: z.number().int().nonnegative().default(0),
  shipping: z.boolean().default(false),
  imageBase64: z.string().optional(),
  imageUrl: z.string().optional(),
  sku: z.string().optional(),
  brand: z.string().optional(),
  dimensions: DimensionsSchema.optional(),
  specifications: z.record(z.string(), z.string()).optional()
});

const UpdateProductSchema = CreateProductSchema.partial();

type CreateProductInput = z.infer<typeof CreateProductSchema>;
type UpdateProductInput = z.infer<typeof UpdateProductSchema>;

const baseHandler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  const log = createContextLogger(context);
  const method = event.requestContext.httpMethod;
  const path = event.path; // Use event.path instead of resourcePath for actual path

  log.info({ method, path }, 'Products request received');

  if (method === 'OPTIONS') {
    return corsPreflightResponse();
  }

  try {
    const db = await getMongoClient();
    const productsCollection = db.collection('products');

    // GET /products (public)
    if (method === 'GET' && !path.includes('/products/')) {
      const queryParams = event.queryStringParameters || {};
      const sortBy = queryParams.sortBy || 'createdAt';
      const order = queryParams.order === 'asc' ? 1 : -1;
      const limit = parseInt(queryParams.limit || '10', 10);
      const skip = parseInt(queryParams.skip || '0', 10);
      const categoryParam = queryParams.category;

      // Build match filter for optional category filtering
      const matchFilter: Record<string, unknown> = {};
      if (categoryParam && ObjectId.isValid(categoryParam)) {
        matchFilter.category = new ObjectId(categoryParam);
      }

      const pipeline = [
        // Filter by category if provided (must be before $sort/$skip/$limit)
        ...(Object.keys(matchFilter).length > 0
          ? [{ $match: matchFilter }]
          : []),
        { $sort: { [sortBy]: order } },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: 'categories',
            localField: 'category',
            foreignField: '_id',
            as: 'categoryData'
          }
        },
        {
          $addFields: {
            category: { $arrayElemAt: ['$categoryData', 0] }
          }
        },
        { $project: { categoryData: 0 } }
      ];

      const rawProducts = await productsCollection
        .aggregate(pipeline)
        .toArray();

      const products = rawProducts.map(p => ({
        ...p,
        imageUrl: toCloudFrontUrl(p.imageUrl as string)
      }));

      const total = await productsCollection.countDocuments(matchFilter);

      return ok({ products, total, limit, skip });
    }

    // GET /products/:id (public)
    if (method === 'GET' && path.includes('/products/')) {
      const pathParts = path.split('/');
      const productId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(productId)) {
        return badRequest('Invalid product ID');
      }

      const results = await productsCollection
        .aggregate([
          { $match: { _id: new ObjectId(productId) } },
          {
            $lookup: {
              from: 'categories',
              localField: 'category',
              foreignField: '_id',
              as: 'categoryData'
            }
          },
          {
            $addFields: {
              category: { $arrayElemAt: ['$categoryData', 0] }
            }
          },
          { $project: { categoryData: 0 } }
        ])
        .toArray();

      const product = results[0];

      if (!product) {
        return notFound('Product not found');
      }

      return ok({
        ...product,
        imageUrl: toCloudFrontUrl(product.imageUrl as string)
      });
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

    // POST /products (admin only)
    if (method === 'POST') {
      if (payload.role !== '1') {
        return unauthorized('Admin access required');
      }

      const body = event.body;
      const validated = validateBody(
        CreateProductSchema,
        body
      ) as CreateProductInput;

      if (isValidationError(validated)) {
        return validated;
      }

      const validatedData = validated;
      const { imageBase64, category, ...productData } = validatedData;

      // Upload image if provided
      let imageUrl = '';
      if (imageBase64) {
        const uploadResult = await processAndUploadImage(
          imageBase64,
          `${productData.name.replace(/\s+/g, '-')}`
        );
        imageUrl = uploadResult.url;
      }

      // Validate category exists
      const categoryExists = await db.collection('categories').findOne({
        _id: new ObjectId(category)
      });

      if (!categoryExists) {
        return badRequest('Invalid category ID');
      }

      const result = await productsCollection.insertOne({
        ...productData,
        category: new ObjectId(category),
        imageUrl,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const product = await productsCollection.findOne({
        _id: result.insertedId
      });

      log.info({ productId: result.insertedId }, 'Product created');

      return created(product, 'Product created successfully');
    }

    // PUT /products/:id (admin only)
    if (method === 'PUT' && path.includes('/products/')) {
      if (payload.role !== '1') {
        return unauthorized('Admin access required');
      }

      const pathParts = path.split('/');
      const productId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(productId)) {
        return badRequest('Invalid product ID');
      }

      const body = event.body;
      const validated = validateBody(
        UpdateProductSchema,
        body
      ) as UpdateProductInput;

      if (isValidationError(validated)) {
        return validated;
      }

      const validatedData = validated;
      const { imageBase64, category, ...updateData } = validatedData;

      // Type for MongoDB update document
      const mongoUpdateData: Record<string, unknown> = { ...updateData };

      // Handle image update
      if (imageBase64) {
        // Get old product to delete old image
        const oldProduct = await productsCollection.findOne({
          _id: new ObjectId(productId)
        });

        if (oldProduct && oldProduct.imageUrl) {
          const oldKey = (oldProduct.imageUrl as string).split('.com/')[1];
          if (oldKey) {
            await deleteFromS3(oldKey).catch(() => {}); // Don't fail on delete error
          }
        }

        const uploadResult = await processAndUploadImage(
          imageBase64,
          `${validatedData.name || 'product'}`
        );
        mongoUpdateData.imageUrl = uploadResult.url;
      }

      // Handle category update
      if (category) {
        const categoryExists = await db.collection('categories').findOne({
          _id: new ObjectId(category)
        });

        if (!categoryExists) {
          return badRequest('Invalid category ID');
        }

        mongoUpdateData.category = new ObjectId(category);
      }

      const result = await productsCollection.findOneAndUpdate(
        { _id: new ObjectId(productId) },
        { $set: { ...mongoUpdateData, updatedAt: new Date() } },
        { returnDocument: 'after' }
      );

      if (!result) {
        return notFound('Product not found');
      }

      log.info({ productId }, 'Product updated');

      return ok(result, 'Product updated successfully');
    }

    // DELETE /products/:id (admin only)
    if (method === 'DELETE' && path.includes('/products/')) {
      if (payload.role !== '1') {
        return unauthorized('Admin access required');
      }

      const pathParts = path.split('/');
      const productId = pathParts[pathParts.length - 1];

      if (!ObjectId.isValid(productId)) {
        return badRequest('Invalid product ID');
      }

      // Get product to delete image
      const product = await productsCollection.findOne({
        _id: new ObjectId(productId)
      });

      if (!product) {
        return notFound('Product not found');
      }

      // Delete image from S3
      if (product.imageUrl) {
        const key = (product.imageUrl as string).split('.com/')[1];
        if (key) {
          await deleteFromS3(key).catch(() => {}); // Don't fail on delete error
        }
      }

      await productsCollection.deleteOne({ _id: new ObjectId(productId) });

      log.info({ productId }, 'Product deleted');

      return ok({ message: 'Product deleted successfully' });
    }

    return badRequest('Unsupported route');
  } catch (error) {
    log.error({ error }, 'Products handler error');
    return serverError('An error occurred processing your request');
  }
};

export const handler = middy(baseHandler)
  .use(httpJsonBodyParser({ disableContentTypeError: true }))
  .use(jsonParseErrorHandler())
  .use(httpErrorHandler());
