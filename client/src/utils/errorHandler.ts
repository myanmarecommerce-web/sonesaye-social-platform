/**
 * Centralized error handling utility
 */

export interface ApiError {
  message: string;
  code: string;
  status?: number;
  details?: Record<string, any>;
}

/**
 * Parse API error response
 */
export function parseApiError(error: any): ApiError {
  // Handle Axios errors
  if (error.response) {
    const { status, data } = error.response;

    return {
      message: data?.message || getStatusMessage(status),
      code: data?.code || `HTTP_${status}`,
      status,
      details: data?.details,
    };
  }

  // Handle network errors
  if (error.request) {
    return {
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR',
    };
  }

  // Handle other errors
  return {
    message: error.message || 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR',
  };
}

/**
 * Get user-friendly error message for HTTP status
 */
export function getStatusMessage(status: number): string {
  const messages: Record<number, string> = {
    400: 'Invalid request. Please check your input.',
    401: 'Unauthorized. Please log in again.',
    403: 'You do not have permission to perform this action.',
    404: 'The requested resource was not found.',
    409: 'Conflict. The resource may have been modified.',
    422: 'Validation error. Please check your input.',
    429: 'Too many requests. Please try again later.',
    500: 'Server error. Please try again later.',
    502: 'Bad gateway. Please try again later.',
    503: 'Service unavailable. Please try again later.',
    504: 'Gateway timeout. Please try again later.',
  };

  return messages[status] || 'An error occurred. Please try again.';
}

/**
 * Check if error is retriable
 */
export function isRetriableError(error: ApiError): boolean {
  const retriableCodes = ['NETWORK_ERROR', 'TIMEOUT', 'HTTP_429', 'HTTP_500', 'HTTP_502', 'HTTP_503', 'HTTP_504'];
  return retriableCodes.includes(error.code);
}

/**
 * Format validation errors
 */
export function formatValidationErrors(errors: Record<string, string[]>): Record<string, string> {
  const formatted: Record<string, string> = {};

  Object.entries(errors).forEach(([field, messages]) => {
    formatted[field] = messages[0] || 'Invalid value';
  });

  return formatted;
}

export default {
  parseApiError,
  getStatusMessage,
  isRetriableError,
  formatValidationErrors,
};
