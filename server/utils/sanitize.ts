import DOMPurify from 'isomorphic-dompurify';

/**
 * Input sanitization utilities
 * Prevents XSS, SQL injection, and other input-based attacks
 */

/**
 * Sanitize HTML content
 * Removes potentially dangerous HTML tags and attributes
 */
export function sanitizeHTML(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: ['href', 'title', 'target'],
  });
}

/**
 * Sanitize plain text
 * Removes all HTML tags
 */
export function sanitizeText(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  }).trim();
}

/**
 * Sanitize email
 * Validates and normalizes email format
 */
export function sanitizeEmail(input: string): string {
  if (!input || typeof input !== 'string') return '';

  const email = input.trim().toLowerCase();

  // Basic email validation regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    throw new Error('Invalid email format');
  }

  return email;
}

/**
 * Sanitize phone number
 * Removes special characters except + and digits
 */
export function sanitizePhone(input: string): string {
  if (!input || typeof input !== 'string') return '';

  const phone = input.replace(/[^\d+]/g, '');

  // Basic phone validation (international format)
  if (!/^\+?[1-9]\d{1,14}$/.test(phone)) {
    throw new Error('Invalid phone number format');
  }

  return phone;
}

/**
 * Sanitize URL
 * Validates and normalizes URLs
 */
export function sanitizeURL(input: string): string {
  if (!input || typeof input !== 'string') return '';

  try {
    const url = new URL(input);

    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error('Invalid URL protocol');
    }

    return url.toString();
  } catch (error) {
    throw new Error('Invalid URL format');
  }
}

/**
 * Sanitize username
 * Allows alphanumeric, underscore, hyphen
 */
export function sanitizeUsername(input: string): string {
  if (!input || typeof input !== 'string') return '';

  const username = input.trim().toLowerCase();

  // Username must be 3-20 characters, alphanumeric, underscore, hyphen
  if (!/^[a-z0-9_-]{3,20}$/.test(username)) {
    throw new Error('Username must be 3-20 characters, alphanumeric, underscore, or hyphen');
  }

  return username;
}

/**
 * Sanitize search query
 * Removes special characters that could cause issues
 */
export function sanitizeSearchQuery(input: string): string {
  if (!input || typeof input !== 'string') return '';

  // Remove special characters except spaces and common punctuation
  const query = input
    .trim()
    .replace(/[<>{}[\]\\^`|]/g, '')
    .slice(0, 100); // Limit to 100 characters

  return query;
}

/**
 * Sanitize slug
 * Converts to URL-friendly format
 */
export function sanitizeSlug(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Sanitize JSON
 * Validates JSON structure
 */
export function sanitizeJSON(input: string): Record<string, any> {
  if (!input || typeof input !== 'string') return {};

  try {
    const parsed = JSON.parse(input);

    // Ensure it's an object
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('JSON must be an object');
    }

    return parsed;
  } catch (error) {
    throw new Error('Invalid JSON format');
  }
}

/**
 * Sanitize object recursively
 * Sanitizes all string values in an object
 */
export function sanitizeObject(
  obj: Record<string, any>,
  options: { sanitizeHTML?: boolean } = {}
): Record<string, any> {
  if (!obj || typeof obj !== 'object') return {};

  const sanitizer = options.sanitizeHTML ? sanitizeHTML : sanitizeText;
  const sanitized: Record<string, any> = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizer(value);
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      sanitized[key] = sanitizeObject(value, options);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) => {
        if (typeof item === 'string') {
          return sanitizer(item);
        } else if (typeof item === 'object' && item !== null) {
          return sanitizeObject(item, options);
        }
        return item;
      });
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Escape special characters for database queries
 */
export function escapeDatabaseString(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\0/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\x1a/g, '\\Z');
}

/**
 * Validate and sanitize file upload
 */
export function sanitizeFileUpload(file: {
  originalname: string;
  mimetype: string;
  size: number;
}): { filename: string; mimetype: string } {
  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  const ALLOWED_MIMETYPES = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/webm',
    'application/pdf',
  ];

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('File size exceeds maximum limit');
  }

  // Check MIME type
  if (!ALLOWED_MIMETYPES.includes(file.mimetype)) {
    throw new Error('File type not allowed');
  }

  // Sanitize filename
  const filename = sanitizeSlug(file.originalname.split('.')[0]) + 
    '.' + 
    file.originalname.split('.').pop();

  return {
    filename,
    mimetype: file.mimetype,
  };
}

export default {
  sanitizeHTML,
  sanitizeText,
  sanitizeEmail,
  sanitizePhone,
  sanitizeURL,
  sanitizeUsername,
  sanitizeSearchQuery,
  sanitizeSlug,
  sanitizeJSON,
  sanitizeObject,
  escapeDatabaseString,
  sanitizeFileUpload,
};
