import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { parseApiError, ApiError } from '../utils/errorHandler';

/**
 * Create Axios instance with default configuration
 */
export const createApiClient = (): AxiosInstance => {
  const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor
  api.interceptors.request.use(
    (config) => {
      // Add authorization token
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // Add request ID for tracking
      config.headers['X-Request-ID'] = generateRequestId();

      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor
  api.interceptors.response.use(
    (response) => {
      return response;
    },
    (error: AxiosError) => {
      // Handle 401 - Unauthorized
      if (error.response?.status === 401) {
        // Clear auth and redirect to login
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
      }

      // Parse and return error
      const apiError = parseApiError(error);
      return Promise.reject(apiError);
    }
  );

  return api;
};

/**
 * Generate unique request ID
 */
function generateRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * API client instance
 */
export const api = createApiClient();

/**
 * Generic API request wrapper
 */
export async function apiRequest<T>(
  config: AxiosRequestConfig
): Promise<T> {
  try {
    const response = await api(config);
    return response.data;
  } catch (error) {
    throw error as ApiError;
  }
}

/**
 * GET request
 */
export async function apiGet<T>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  return apiRequest<T>({
    ...config,
    method: 'GET',
    url,
  });
}

/**
 * POST request
 */
export async function apiPost<T>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  return apiRequest<T>({
    ...config,
    method: 'POST',
    url,
    data,
  });
}

/**
 * PUT request
 */
export async function apiPut<T>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  return apiRequest<T>({
    ...config,
    method: 'PUT',
    url,
    data,
  });
}

/**
 * PATCH request
 */
export async function apiPatch<T>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  return apiRequest<T>({
    ...config,
    method: 'PATCH',
    url,
    data,
  });
}

/**
 * DELETE request
 */
export async function apiDelete<T>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  return apiRequest<T>({
    ...config,
    method: 'DELETE',
    url,
  });
}

export default api;
