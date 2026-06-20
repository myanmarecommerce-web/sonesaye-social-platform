import { TRPCError } from '@trpc/server';
import DOMPurify from 'isomorphic-dompurify';

/**
 * Security utilities for ownership validation, input sanitization, and authorization
 */

// ============================================================================
// OWNERSHIP VALIDATION
// ============================================================================

/**
 * Verify that user owns a resource
 */
export function verifyOwnership(
  resourceOwnerId: string,
  userId: string,
  resourceType: string = 'resource'
): void {
  if (resourceOwnerId !== userId) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: `You can only modify your own ${resourceType}`,
    });
  }
}

/**
 * Verify that user is seller of a product
 */
export function verifySeller(
  productSellerId: string,
  userId: string
): void {
  if (productSellerId !== userId) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only the seller can perform this action',
    });
  }
}

/**
 * Verify that user is group admin/creator
 */
export function verifyGroupAdmin(
  groupCreatorId: string,
  userId: string
): void {
  if (groupCreatorId !== userId) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only group admin can perform this action',
    });
  }
}

/**
 * Verify that user is group member
 */
export function verifyGroupMembership(
  isMember: boolean
): void {
  if (!isMember) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You must be a member of this group to perform this action',
    });
  }
}

// ============================================================================
// PERMISSION CHECKS
// ============================================================================

/**
 * Verify user has seller role
 */
export function requireSellerRole(userRole: string): void {
  if (userRole !== 'seller' && userRole !== 'admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You must be a seller to perform this action',
    });
  }
}

/**
 * Verify user has admin role
 */
export function requireAdminRole(userRole: string): void {
  if (userRole !== 'admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You must be an admin to perform this action',
    });
  }
}

/**
 * Verify user has buyer role (or admin)
 */
export function requireBuyerRole(userRole: string): void {
  if (userRole !== 'buyer' && userRole !== 'admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You must be a buyer to perform this action',
    });
  }
}

// ============================================================================
// INPUT SANITIZATION (XSS PROTECTION)
// ============================================================================

/**
 * Sanitize user input to prevent XSS attacks
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';
  
  // Remove any HTML tags and scripts
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [], // No HTML tags allowed
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  });
}

/**
 * Sanitize HTML content while allowing safe tags
 */
export function sanitizeHTML(input: string): string {
  if (!input) return '';
  
  // Allow only safe HTML tags
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'br', 'p', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
}

/**
 * Sanitize URL to prevent javascript: and data: URLs
 */
export function sanitizeUrl(url: string): string {
  if (!url) return '';
  
  try {
    const parsed = new URL(url);
    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Invalid protocol');
    }
    return url;
  } catch {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid URL',
    });
  }
}

/**
 * Sanitize email address
 */
export function sanitizeEmail(email: string): string {
  const sanitized = email.toLowerCase().trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!emailRegex.test(sanitized)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid email address',
    });
  }
  
  return sanitized;
}

// ============================================================================
// RATE LIMITING HELPERS
// ============================================================================

/**
 * Rate limit configuration for different endpoint types
 */
export const RATE_LIMITS = {
  // Authentication endpoints - very strict
  AUTH: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5, // 5 requests per window
  },
  
  // Marketplace endpoints - moderate
  MARKETPLACE: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30, // 30 requests per window
  },
  
  // Chat endpoints - moderate
  CHAT: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 50, // 50 requests per window
  },
  
  // Search endpoints - moderate
  SEARCH: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30, // 30 requests per window
  },
  
  // Upload endpoints - strict
  UPLOAD: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10, // 10 requests per window
  },
  
  // General API - lenient
  GENERAL: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100, // 100 requests per window
  },
};

/**
 * Check if request exceeds rate limit
 */
export function checkRateLimit(
  requestCount: number,
  limit: number
): void {
  if (requestCount > limit) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests. Please try again later.',
    });
  }
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate product price
 */
export function validatePrice(price: number): void {
  if (price < 0) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Price must be non-negative',
    });
  }
  
  if (price > 999999.99) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Price exceeds maximum allowed value',
    });
  }
}

/**
 * Validate inventory quantity
 */
export function validateQuantity(quantity: number): void {
  if (quantity < 0) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Quantity must be non-negative',
    });
  }
  
  if (!Number.isInteger(quantity)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Quantity must be an integer',
    });
  }
  
  if (quantity > 1000000) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Quantity exceeds maximum allowed value',
    });
  }
}

/**
 * Validate rating
 */
export function validateRating(rating: number): void {
  if (rating < 1 || rating > 5) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Rating must be between 1 and 5',
    });
  }
  
  if (!Number.isInteger(rating)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Rating must be an integer',
    });
  }
}

/**
 * Validate file size
 */
export function validateFileSize(fileSize: number, maxSizeMB: number = 10): void {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  
  if (fileSize > maxSizeBytes) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `File size exceeds maximum allowed size of ${maxSizeMB}MB`,
    });
  }
}

/**
 * Validate MIME type
 */
export function validateMimeType(
  mimeType: string,
  allowedTypes: string[]
): void {
  if (!allowedTypes.includes(mimeType)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `File type ${mimeType} is not allowed`,
    });
  }
}

// ============================================================================
// ERROR RESPONSE STANDARDIZATION
// ============================================================================

/**
 * Standard error response format
 */
export interface StandardErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  timestamp: Date;
}

/**
 * Standard success response format
 */
export interface StandardSuccessResponse<T> {
  success: true;
  data: T;
  timestamp: Date;
}

/**
 * Standard list response format
 */
export interface StandardListResponse<T> {
  success: true;
  data: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
    nextCursor?: string;
  };
  timestamp: Date;
}

/**
 * Create standard success response
 */
export function createSuccessResponse<T>(data: T): StandardSuccessResponse<T> {
  return {
    success: true,
    data,
    timestamp: new Date(),
  };
}

/**
 * Create standard list response
 */
export function createListResponse<T>(
  items: T[],
  total: number,
  limit: number,
  offset: number,
  nextCursor?: string
): StandardListResponse<T> {
  return {
    success: true,
    data: items,
    pagination: {
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
      nextCursor,
    },
    timestamp: new Date(),
  };
}

/**
 * Create standard error response
 */
export function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, any>
): StandardErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
    timestamp: new Date(),
  };
}
