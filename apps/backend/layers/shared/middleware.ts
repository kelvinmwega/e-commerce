import { MiddlewareObj } from '@middy/core';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { badRequest } from './http.js';

/**
 * Custom error handler middleware that converts JSON parsing errors
 * from 415 (Unsupported Media Type) to 400 (Bad Request)
 */
export const jsonParseErrorHandler = (): MiddlewareObj<
  APIGatewayProxyEvent,
  APIGatewayProxyResult
> => {
  const onError = async (request: any) => {
    const error = request.error;

    // Check if this is a JSON parsing error from httpJsonBodyParser
    if (
      error &&
      (error.message?.includes(
        'Content type defined as JSON but an invalid JSON was provided'
      ) ||
        error.message?.includes('Unexpected token') ||
        error.statusCode === 415)
    ) {
      // Override the error response with a 400 Bad Request
      request.response = badRequest('Invalid JSON format in request body');
      return;
    }

    // Let other errors pass through to the default error handler
  };

  return {
    onError
  };
};
