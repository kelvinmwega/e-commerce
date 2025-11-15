import { z } from 'zod';
import { badRequest } from './http.js';
import { APIGatewayProxyResult } from 'aws-lambda';

export function validateBody<T extends z.ZodType>(
  schema: T,
  body: any
): z.infer<T> | APIGatewayProxyResult {
  try {
    return schema.parse(body);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.errors.map(
        err =>
          `${err.path.length > 0 ? err.path.join('.') + ': ' : ''}${err.message}`
      );
      return badRequest(`Validation failed: ${messages.join(', ')}`);
    }
    return badRequest('Invalid request body');
  }
}

export function isValidationError(
  result: any
): result is APIGatewayProxyResult {
  return result && typeof result === 'object' && 'statusCode' in result;
}

// Common validation schemas
export const EmailSchema = z.string().email('Invalid email format');

export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const ObjectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format');

export const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

export const SortOrderSchema = z.enum(['asc', 'desc']).default('desc');
