import { authService } from './authService';

/**
 * Centralized API base URL derived from Vite environment variables (VITE_API_URL).
 * Defaults to '/api' in same-origin unified dev/production environments.
 */
export const API_BASE_URL: string = (
  (import.meta.env.VITE_API_URL as string | undefined) || '/api'
).replace(/\/$/, '');

/**
 * Normalizes an API path against the configured base URL.
 * Prevents double '/api/api' segments and supports both relative and absolute backend origins.
 */
export function buildApiUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  // If base URL already includes /api and endpoint starts with /api/, strip one /api
  if (API_BASE_URL.endsWith('/api') && cleanEndpoint.startsWith('/api/')) {
    return `${API_BASE_URL.slice(0, -4)}${cleanEndpoint}`;
  }

  // If base URL is a fully qualified URL (e.g. http://localhost:5000/api)
  if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
    if (cleanEndpoint.startsWith('/api/')) {
      return `${API_BASE_URL}${cleanEndpoint.slice(4)}`;
    }
    return `${API_BASE_URL}${cleanEndpoint}`;
  }

  return `${API_BASE_URL}${cleanEndpoint}`;
}

export interface ApiRequestOptions extends RequestInit {
  skipAuth?: boolean;
}

export interface StandardApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  [key: string]: any;
}

/**
 * Core centralized request dispatcher with automatic JWT auth header injection
 */
export async function apiRequest<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const url = buildApiUrl(endpoint);
  const token = !options.skipAuth ? authService.getToken() : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errorMsg = data?.message || `Request failed with status ${response.status}: ${response.statusText}`;
    const err = new Error(errorMsg) as Error & { status?: number; data?: any };
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data as T;
}

/**
 * Standard centralized apiClient object
 */
export const apiClient = {
  get: <T = any>(endpoint: string, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = any>(endpoint: string, body?: any, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  put: <T = any>(endpoint: string, body?: any, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: <T = any>(endpoint: string, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),

  buildUrl: buildApiUrl,
};
