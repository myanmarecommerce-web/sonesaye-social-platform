import { Request, Response, NextFunction } from 'express';

// Augment Express Request to include user property
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; [key: string]: any };
    }
  }
}

/**
 * Rate limit configuration
 */
interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  message?: string;
  statusCode?: number;
  keyGenerator?: (req: Request) => string;
}

/**
 * In-memory store for rate limiting
 * In production, use Redis for distributed rate limiting
 */
class RateLimitStore {
  private store = new Map<string, { count: number; resetTime: number }>();

  isLimited(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const entry = this.store.get(key);

    if (!entry || now > entry.resetTime) {
      // Create new entry
      this.store.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });
      return false;
    }

    // Increment count
    entry.count++;

    if (entry.count > maxRequests) {
      return true; // Limited
    }

    return false;
  }

  getRemaining(key: string, maxRequests: number): number {
    const entry = this.store.get(key);
    if (!entry) return maxRequests;
    return Math.max(0, maxRequests - entry.count);
  }

  getResetTime(key: string): number {
    const entry = this.store.get(key);
    if (!entry) return 0;
    return entry.resetTime;
  }

  // Cleanup old entries every 5 minutes
  cleanup() {
    const now = Date.now();
    for (const [key, entry] of Array.from(this.store.entries())) {
      if (now > entry.resetTime) {
        this.store.delete(key);
      }
    }
  }
}

const store = new RateLimitStore();

// Run cleanup every 5 minutes
setInterval(() => {
  store.cleanup();
}, 5 * 60 * 1000);

/**
 * Create rate limit middleware
 */
export function createRateLimiter(config: RateLimitConfig) {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests, please try again later',
    statusCode = 429,
    keyGenerator = (req: Request) => req.ip || 'unknown',
  } = config;

  return (req: Request, res: Response, next: NextFunction) => {
    const key = keyGenerator(req);
    const isLimited = store.isLimited(key, maxRequests, windowMs);

    // Set rate limit headers
    const remaining = store.getRemaining(key, maxRequests);
    const resetTime = store.getResetTime(key);

    res.setHeader('X-RateLimit-Limit', maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', remaining.toString());
    res.setHeader('X-RateLimit-Reset', resetTime.toString());

    if (isLimited) {
      return res.status(statusCode).json({
        error: message,
        retryAfter: Math.ceil((resetTime - Date.now()) / 1000),
      });
    }

    next();
  };
}

/**
 * Predefined rate limiters
 */

// Global rate limiter: 1000 requests per 15 minutes
export const globalRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 1000,
  message: 'Too many requests from this IP, please try again later',
});

// Auth rate limiter: 5 login attempts per 15 minutes
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many login attempts, please try again later',
  keyGenerator: (req: Request) => {
    // Rate limit by email or IP
    return (req.body?.email || req.ip || 'unknown').toLowerCase();
  },
});

// Sign-up rate limiter: 3 sign-ups per hour per IP
export const signUpRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  maxRequests: 3,
  message: 'Too many sign-up attempts, please try again later',
});

// OTP rate limiter: 3 OTP requests per 10 minutes
export const otpRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 3,
  message: 'Too many OTP requests, please try again later',
  keyGenerator: (req: Request) => {
    return (req.body?.phone || req.ip || 'unknown').toLowerCase();
  },
});

// API rate limiter: 100 requests per minute per user
export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 100,
  message: 'API rate limit exceeded',
  keyGenerator: (req: Request) => {
    // Rate limit by user ID if authenticated, otherwise by IP
    return (req.user?.id || req.ip || 'unknown').toString();
  },
});

// Search rate limiter: 30 searches per minute
export const searchRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: 'Search rate limit exceeded',
  keyGenerator: (req: Request) => {
    return (req.user?.id || req.ip || 'unknown').toString();
  },
});

// Upload rate limiter: 10 uploads per hour per user
export const uploadRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  maxRequests: 10,
  message: 'Upload rate limit exceeded',
  keyGenerator: (req: Request) => {
    return (req.user?.id || req.ip || 'unknown').toString();
  },
});

export default {
  createRateLimiter,
  globalRateLimiter,
  authRateLimiter,
  signUpRateLimiter,
  otpRateLimiter,
  apiRateLimiter,
  searchRateLimiter,
  uploadRateLimiter,
};
