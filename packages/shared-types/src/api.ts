/**
 * API response types
 */

export interface APIResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface APIError {
  success: false;
  error: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

// HTTP Methods enum (uncomment when needed)
// export enum HTTPMethod {
//   GET = 'GET',
//   POST = 'POST',
//   PUT = 'PUT',
//   PATCH = 'PATCH',
//   DELETE = 'DELETE'
// }
