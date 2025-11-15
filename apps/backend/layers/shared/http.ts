import { APIGatewayProxyResult } from 'aws-lambda';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export function ok<T>(data: T, message?: string): APIGatewayProxyResult {
  const response: ApiResponse<T> = {
    success: true,
    data,
    ...(message && { message })
  };

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}

export function created<T>(data: T, message?: string): APIGatewayProxyResult {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message: message || 'Resource created successfully'
  };

  return {
    statusCode: 201,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}

export function noContent(): APIGatewayProxyResult {
  return {
    statusCode: 204,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: ''
  };
}

export function badRequest(error: string): APIGatewayProxyResult {
  const response: ApiResponse = {
    success: false,
    error
  };

  return {
    statusCode: 400,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}

export function unauthorized(
  error: string = 'Unauthorized'
): APIGatewayProxyResult {
  const response: ApiResponse = {
    success: false,
    error
  };

  return {
    statusCode: 401,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}

export function forbidden(error: string = 'Forbidden'): APIGatewayProxyResult {
  const response: ApiResponse = {
    success: false,
    error
  };

  return {
    statusCode: 403,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}

export function notFound(
  error: string = 'Resource not found'
): APIGatewayProxyResult {
  const response: ApiResponse = {
    success: false,
    error
  };

  return {
    statusCode: 404,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}

export function conflict(error: string): APIGatewayProxyResult {
  const response: ApiResponse = {
    success: false,
    error
  };

  return {
    statusCode: 409,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}

export function serverError(
  error: string = 'Internal server error'
): APIGatewayProxyResult {
  const response: ApiResponse = {
    success: false,
    error
  };

  return {
    statusCode: 500,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block'
    },
    body: JSON.stringify(response)
  };
}
