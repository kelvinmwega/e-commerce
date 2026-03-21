/**
 * Custom Error Types for API and Application Errors
 *
 * Provides structured error handling with specific error types
 * for different failure scenarios.
 */

/**
 * Base API Error class
 */
export class APIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public code?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * Network connectivity error (fetch failed, CORS, DNS, etc.)
 */
export class NetworkError extends APIError {
  constructor(message = 'Network request failed', originalError?: Error) {
    super(message, undefined, 'NETWORK_ERROR');
    this.name = 'NetworkError';
    this.cause = originalError;
  }
}

/**
 * Request timeout error
 */
export class TimeoutError extends APIError {
  constructor(message = 'Request timed out', timeoutMs?: number) {
    super(
      timeoutMs ? `${message} after ${timeoutMs}ms` : message,
      408,
      'TIMEOUT'
    );
    this.name = 'TimeoutError';
  }
}

/**
 * Server error (5xx responses)
 */
export class ServerError extends APIError {
  constructor(
    message = 'Server error occurred',
    statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message, statusCode, 'SERVER_ERROR');
    this.name = 'ServerError';
  }
}

/**
 * Client error (4xx responses)
 */
export class ClientError extends APIError {
  constructor(
    message: string,
    statusCode: number = 400,
    public details?: Record<string, unknown>
  ) {
    super(message, statusCode, 'CLIENT_ERROR');
    this.name = 'ClientError';
  }
}

/**
 * Authentication error (401)
 */
export class AuthenticationError extends ClientError {
  constructor(message = 'Authentication required') {
    super(message, 401, undefined);
    this.name = 'AuthenticationError';
    this.code = 'UNAUTHENTICATED';
  }
}

/**
 * Authorization error (403)
 */
export class AuthorizationError extends ClientError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403, undefined);
    this.name = 'AuthorizationError';
    this.code = 'FORBIDDEN';
  }
}

/**
 * Resource not found error (404)
 */
export class NotFoundError extends ClientError {
  constructor(message = 'Resource not found') {
    super(message, 404, undefined);
    this.name = 'NotFoundError';
    this.code = 'NOT_FOUND';
  }
}

/**
 * Validation error (422)
 */
export class ValidationError extends ClientError {
  constructor(
    message = 'Validation failed',
    public validationErrors?: Record<string, string[]>
  ) {
    super(message, 422, validationErrors);
    this.name = 'ValidationError';
    this.code = 'VALIDATION_ERROR';
  }
}

/**
 * Type guard to check if error is an APIError
 */
export function isAPIError(error: unknown): error is APIError {
  return error instanceof APIError;
}

/**
 * Type guard to check if error is a NetworkError
 */
export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

/**
 * Type guard to check if error is a ServerError
 */
export function isServerError(error: unknown): error is ServerError {
  return error instanceof ServerError;
}

/**
 * Helper to create appropriate error from HTTP response
 */
export async function createErrorFromResponse(
  response: Response
): Promise<APIError> {
  const statusCode = response.status;

  try {
    const data = await response.json();
    const message = data.error || data.message || response.statusText;

    // 4xx Client Errors
    if (statusCode >= 400 && statusCode < 500) {
      switch (statusCode) {
        case 401:
          return new AuthenticationError(message);
        case 403:
          return new AuthorizationError(message);
        case 404:
          return new NotFoundError(message);
        case 422:
          return new ValidationError(message, data.validationErrors);
        default:
          return new ClientError(message, statusCode, data);
      }
    }

    // 5xx Server Errors
    if (statusCode >= 500) {
      return new ServerError(message, statusCode, data);
    }

    return new APIError(message, statusCode);
  } catch {
    // Couldn't parse error response
    return new APIError(response.statusText, statusCode);
  }
}

/**
 * Get user-friendly error message
 */
export function getErrorMessage(error: unknown): string {
  if (isAPIError(error)) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred';
}

/**
 * Check if error is retryable
 * Network errors and specific 5xx errors should be retried
 */
export function isRetryableError(error: unknown): boolean {
  if (isNetworkError(error)) {
    return true;
  }

  if (error instanceof TimeoutError) {
    return true;
  }

  if (isServerError(error)) {
    // Retry on 500, 502, 503, 504
    return (
      error.statusCode === 500 ||
      error.statusCode === 502 ||
      error.statusCode === 503 ||
      error.statusCode === 504
    );
  }

  return false;
}
