import { Product, Category, GetProductsParams } from '@/types/product';
import { SignInData, SignUpData, AuthResponse } from '@/types/user';
import { ENV } from '@/lib/env';
import {
  NetworkError,
  TimeoutError,
  createErrorFromResponse,
  isRetryableError
} from '@/types/errors';

const API_URL = ENV.NEXT_PUBLIC_API_URL;

// Build-time verification: Log API URL configuration
// This helps debug environment variable issues in deployments
if (typeof window === 'undefined' && ENV.SERVER.IS_DEVELOPMENT) {
  console.log('🔧 [API Client] Configured with API_URL:', API_URL);
}

// Retry configuration
const DEFAULT_TIMEOUT_MS = 30000; // 30 seconds
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 1000; // 1 second

/**
 * Sleep utility for retry delays
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Calculate exponential backoff delay
 */
function getRetryDelay(attempt: number): number {
  return INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt);
}

/**
 * Fetch with timeout
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);

    if ((error as Error).name === 'AbortError') {
      throw new TimeoutError('Request timed out', timeoutMs);
    }

    // Network error (DNS, connection refused, etc.)
    throw new NetworkError(
      'Failed to connect to server. Please check your network connection.',
      error as Error
    );
  }
}

/**
 * Generic fetch wrapper with error handling and retry logic
 */
async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit,
  retryConfig?: { maxRetries?: number; timeoutMs?: number }
): Promise<T> {
  const url = `${API_URL}${endpoint}`;
  const maxRetries = retryConfig?.maxRetries ?? MAX_RETRIES;
  const timeoutMs = retryConfig?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      if (ENV.SERVER.IS_DEVELOPMENT && attempt > 0) {
        console.log(`Retry attempt ${attempt}/${maxRetries} for ${endpoint}`);
      }

      const response = await fetchWithTimeout(
        url,
        {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            ...options?.headers
          }
        },
        timeoutMs
      );

      if (!response.ok) {
        const error = await createErrorFromResponse(response);
        throw error;
      }

      return response.json();
    } catch (error) {
      lastError = error as Error;

      // Don't retry if:
      // 1. This is the last attempt
      // 2. Error is not retryable (4xx errors, validation errors, etc.)
      const shouldRetry = attempt < maxRetries && isRetryableError(error);

      if (!shouldRetry) {
        if (ENV.SERVER.IS_DEVELOPMENT) {
          console.error('API Error:', error);
        }
        throw error;
      }

      // Wait before retrying (exponential backoff)
      const delay = getRetryDelay(attempt);
      if (ENV.SERVER.IS_DEVELOPMENT) {
        console.log(`Retrying after ${delay}ms...`);
      }
      await sleep(delay);
    }
  }

  // Should never reach here, but TypeScript needs it
  throw lastError || new Error('Request failed');
}

// ===== AUTHENTICATION API =====

/**
 * Sign in user - called from NextAuth authorize function (server-side)
 * Calls AWS API directly since it runs on the server
 */
export async function signIn(data: SignInData): Promise<AuthResponse> {
  const response = await fetchAPI<{
    success: boolean;
    data: AuthResponse;
    message: string;
  }>('/auth/signin', {
    method: 'POST',
    body: JSON.stringify(data)
  });

  // Unwrap the nested response to maintain backward compatibility
  return response.data;
}

/**
 * Google sign-in — called server-side from NextAuth signIn callback
 */
export async function googleSignIn(data: {
  idToken: string;
}): Promise<AuthResponse> {
  const response = await fetchAPI<{
    success: boolean;
    data: AuthResponse;
    message: string;
  }>('/auth/google', {
    method: 'POST',
    body: JSON.stringify(data)
  });
  return response.data;
}

/**
 * Sign up user - uses Next.js API route to avoid CORS issues
 * The API route proxies the request to AWS API Gateway
 */
export async function signUp(data: SignUpData): Promise<AuthResponse> {
  // Call the Next.js API route instead of AWS directly
  const response = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      error: response.statusText
    }));
    throw new Error(error.error || 'Failed to sign up');
  }

  return response.json();
}

// ===== PRODUCTS API =====

export async function getProducts(
  params?: GetProductsParams
): Promise<Product[]> {
  const searchParams = new URLSearchParams();
  if (params?.limit) searchParams.append('limit', params.limit.toString());
  if (params?.sortBy) searchParams.append('sortBy', params.sortBy);
  if (params?.category) searchParams.append('category', params.category);

  const query = searchParams.toString();
  const endpoint = `/products${query ? `?${query}` : ''}`;

  const response = await fetchAPI<{
    success: boolean;
    data: {
      products: Product[];
      total: number;
      limit: number;
      skip: number;
    };
  }>(endpoint);

  // Handle nested response format from AWS API
  return response.data?.products || [];
}

export async function getProduct(id: string): Promise<Product> {
  const response = await fetchAPI<{
    success: boolean;
    data: Product;
  }>(`/products/${id}`);
  return response.data;
}

export async function createProduct(
  data: FormData,
  token: string
): Promise<Product> {
  const response = await fetch(`${API_URL}/products`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: data // FormData for file upload
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      error: response.statusText
    }));
    throw new Error(error.error || 'Failed to create product');
  }

  return response.json();
}

// ===== CATEGORIES API =====

export async function getCategories(): Promise<Category[]> {
  const response = await fetchAPI<{
    success: boolean;
    data: Category[];
  }>('/categories');

  // Handle nested response format from AWS API
  return response.data || [];
}

export async function getCategory(id: string): Promise<Category> {
  const response = await fetchAPI<{
    success: boolean;
    data: Category;
  }>(`/categories/${id}`);
  return response.data;
}

export async function createCategory(
  name: string,
  token: string
): Promise<Category> {
  const response = await fetchAPI<{
    success: boolean;
    data: Category;
    message: string;
  }>('/categories', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ name })
  });
  return response.data;
}

export async function updateCategory(
  id: string,
  name: string,
  token: string
): Promise<Category> {
  const response = await fetchAPI<{
    success: boolean;
    data: Category;
    message: string;
  }>(`/categories/${id}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ name })
  });
  return response.data;
}

export async function deleteCategory(id: string, token: string): Promise<void> {
  await fetchAPI<{ success: boolean; message: string }>(`/categories/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

// ===== PRODUCTS CRUD API =====

export interface CreateProductData {
  name: string;
  description: string;
  price: number;
  category: string;
  quantity: number;
  shipping?: boolean;
  imageBase64?: string;
}

export async function createProductJSON(
  data: CreateProductData,
  token: string
): Promise<Product> {
  const response = await fetchAPI<{
    success: boolean;
    data: Product;
    message: string;
  }>('/products', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  return response.data;
}

export async function updateProduct(
  id: string,
  data: Partial<CreateProductData>,
  token: string
): Promise<Product> {
  const response = await fetchAPI<{
    success: boolean;
    data: Product;
    message: string;
  }>(`/products/${id}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  return response.data;
}

export async function deleteProduct(id: string, token: string): Promise<void> {
  await fetchAPI<{ success: boolean; message: string }>(`/products/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

// ===== USERS API (Placeholder) =====

// TODO: Implement when backend endpoint exists
export async function getUsers(): Promise<never[]> {
  console.warn('getUsers API not implemented yet');
  return [];
}

// ===== ORDERS API (Placeholder) =====

// TODO: Implement when backend endpoint exists
export async function getOrders(): Promise<never[]> {
  console.warn('getOrders API not implemented yet');
  return [];
}

// ===== UTILITY FUNCTIONS =====

export function getProductImageUrl(productId: string): string {
  return `${API_URL}/products/photo/${productId}`;
}

/**
 * Health check to verify API connectivity
 * Returns true if server is reachable, false otherwise
 */
export async function checkAPIHealth(): Promise<{
  healthy: boolean;
  latencyMs?: number;
  error?: string;
}> {
  const startTime = Date.now();

  try {
    // Try to fetch products with minimal data (limit=1)
    // Most APIs have a public endpoint we can ping
    await fetchAPI('/products?limit=1', undefined, {
      maxRetries: 0, // No retries for health check
      timeoutMs: 5000 // 5 second timeout
    });

    const latencyMs = Date.now() - startTime;

    return {
      healthy: true,
      latencyMs
    };
  } catch (error) {
    return {
      healthy: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

/**
 * Export API URL for external use (e.g., image sources, direct fetch)
 */
export { API_URL };
