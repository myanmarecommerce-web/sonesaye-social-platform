/**
 * API Response Standardization Module
 * Provides unified response and error formats for all API endpoints
 */

import { v4 as uuidv4 } from 'crypto';

/**
 * Unified success response format
 */
export interface SuccessResponse<T> {
  success: true;
  data: T;
  status: number;
  timestamp: string;
  requestId: string;
}

/**
 * Unified error response format
 */
export interface ErrorResponse {
  success: false;
  error: string;
  code: string;
  status: number;
  timestamp: string;
  requestId: string;
  details?: Record<string, any>;
}

/**
 * API error codes
 */
export const ERROR_CODES = {
  // Authentication
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  
  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  
  // Resource
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  CONFLICT: 'CONFLICT',
  
  // Rate Limiting
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  
  // Server
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  DATABASE_ERROR: 'DATABASE_ERROR',
  
  // Business Logic
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  RESOURCE_LOCKED: 'RESOURCE_LOCKED',
  OPERATION_FAILED: 'OPERATION_FAILED',
};

/**
 * HTTP status codes
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

/**
 * Generate request ID
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create success response
 */
export function createSuccessResponse<T>(
  data: T,
  status: number = HTTP_STATUS.OK,
  requestId: string = generateRequestId()
): SuccessResponse<T> {
  return {
    success: true,
    data,
    status,
    timestamp: new Date().toISOString(),
    requestId,
  };
}

/**
 * Create error response
 */
export function createErrorResponse(
  error: string,
  code: string = ERROR_CODES.INTERNAL_SERVER_ERROR,
  status: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
  requestId: string = generateRequestId(),
  details?: Record<string, any>
): ErrorResponse {
  return {
    success: false,
    error,
    code,
    status,
    timestamp: new Date().toISOString(),
    requestId,
    ...(details && { details }),
  };
}

/**
 * Map error code to HTTP status
 */
export function getStatusForErrorCode(code: string): number {
  const statusMap: Record<string, number> = {
    [ERROR_CODES.UNAUTHORIZED]: HTTP_STATUS.UNAUTHORIZED,
    [ERROR_CODES.FORBIDDEN]: HTTP_STATUS.FORBIDDEN,
    [ERROR_CODES.TOKEN_EXPIRED]: HTTP_STATUS.UNAUTHORIZED,
    [ERROR_CODES.INVALID_CREDENTIALS]: HTTP_STATUS.UNAUTHORIZED,
    [ERROR_CODES.VALIDATION_ERROR]: HTTP_STATUS.BAD_REQUEST,
    [ERROR_CODES.INVALID_INPUT]: HTTP_STATUS.BAD_REQUEST,
    [ERROR_CODES.MISSING_REQUIRED_FIELD]: HTTP_STATUS.BAD_REQUEST,
    [ERROR_CODES.NOT_FOUND]: HTTP_STATUS.NOT_FOUND,
    [ERROR_CODES.ALREADY_EXISTS]: HTTP_STATUS.CONFLICT,
    [ERROR_CODES.CONFLICT]: HTTP_STATUS.CONFLICT,
    [ERROR_CODES.TOO_MANY_REQUESTS]: HTTP_STATUS.TOO_MANY_REQUESTS,
    [ERROR_CODES.RATE_LIMIT_EXCEEDED]: HTTP_STATUS.TOO_MANY_REQUESTS,
    [ERROR_CODES.INTERNAL_SERVER_ERROR]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    [ERROR_CODES.SERVICE_UNAVAILABLE]: HTTP_STATUS.SERVICE_UNAVAILABLE,
    [ERROR_CODES.DATABASE_ERROR]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    [ERROR_CODES.INSUFFICIENT_PERMISSIONS]: HTTP_STATUS.FORBIDDEN,
    [ERROR_CODES.RESOURCE_LOCKED]: HTTP_STATUS.CONFLICT,
    [ERROR_CODES.OPERATION_FAILED]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
  };
  
  return statusMap[code] || HTTP_STATUS.INTERNAL_SERVER_ERROR;
}

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  requestId: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  status: 'success' | 'failure';
  statusCode: number;
  duration: number; // milliseconds
  ipAddress?: string;
  userAgent?: string;
  changes?: Record<string, any>;
  error?: string;
  timestamp: string;
}

/**
 * Audit log store (in-memory; use database in production)
 */
const auditLogs: AuditLogEntry[] = [];

/**
 * Log audit entry
 */
export function logAuditEntry(entry: AuditLogEntry): void {
  auditLogs.push(entry);
  
  // Keep only last 10000 entries in memory
  if (auditLogs.length > 10000) {
    auditLogs.shift();
  }
}

/**
 * Get audit logs
 */
export function getAuditLogs(
  filter?: {
    userId?: string;
    action?: string;
    status?: 'success' | 'failure';
    limit?: number;
    offset?: number;
  }
): AuditLogEntry[] {
  let results = [...auditLogs];
  
  if (filter?.userId) {
    results = results.filter(log => log.userId === filter.userId);
  }
  
  if (filter?.action) {
    results = results.filter(log => log.action === filter.action);
  }
  
  if (filter?.status) {
    results = results.filter(log => log.status === filter.status);
  }
  
  // Sort by timestamp descending
  results.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  
  // Apply pagination
  const offset = filter?.offset || 0;
  const limit = filter?.limit || 100;
  
  return results.slice(offset, offset + limit);
}

/**
 * Get audit statistics
 */
export function getAuditStats() {
  const successCount = auditLogs.filter(log => log.status === 'success').length;
  const failureCount = auditLogs.filter(log => log.status === 'failure').length;
  
  const avgDuration = auditLogs.length > 0
    ? auditLogs.reduce((sum, log) => sum + log.duration, 0) / auditLogs.length
    : 0;
  
  return {
    totalEntries: auditLogs.length,
    successCount,
    failureCount,
    successRate: auditLogs.length > 0 ? (successCount / auditLogs.length) * 100 : 0,
    averageDuration: avgDuration,
  };
}

/**
 * Clear old audit logs (older than specified days)
 */
export function clearOldAuditLogs(daysOld: number = 30): number {
  const cutoffTime = new Date();
  cutoffTime.setDate(cutoffTime.getDate() - daysOld);
  
  const initialLength = auditLogs.length;
  
  for (let i = auditLogs.length - 1; i >= 0; i--) {
    if (new Date(auditLogs[i].timestamp) < cutoffTime) {
      auditLogs.splice(i, 1);
    }
  }
  
  return initialLength - auditLogs.length;
}
