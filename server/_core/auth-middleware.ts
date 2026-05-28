import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../auth.service';
import { findUserById } from '../auth.service';
import { TRPCError } from '@trpc/server';
import crypto from 'crypto';
import UAParser from 'ua-parser-js';

// ============================================================================
// TYPES
// ============================================================================

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email?: string;
    phone?: string;
    username: string;
    role: string;
  };
  sessionId?: string;
  deviceId?: string;
  deviceName?: string;
  deviceType?: string;
  browser?: string;
  os?: string;
  ipAddress?: string;
  userAgent?: string;
}

// ============================================================================
// MIDDLEWARE
// ============================================================================

export function extractDeviceInfo(userAgent: string | undefined) {
  if (!userAgent) {
    return {
      browser: undefined,
      os: undefined,
      deviceType: 'web',
    };
  }

  const parser = new UAParser(userAgent);
  const result = parser.getResult();

  return {
    browser: result.browser.name,
    browserVersion: result.browser.version,
    os: result.os.name,
    osVersion: result.os.version,
    deviceType: result.device.type || 'web',
  };
}

export function extractIpAddress(req: Request): string | null {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || null;
}

export function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    // Extract device info
    const userAgent = req.headers['user-agent'];
    const deviceInfo = extractDeviceInfo(userAgent);
    const ipAddress = extractIpAddress(req);
    const deviceId = req.cookies?.deviceId || crypto.randomUUID();

    // Attach to request
    req.userAgent = userAgent;
    req.ipAddress = ipAddress || undefined;
    req.deviceId = deviceId;
    req.deviceName = req.headers['x-device-name'] as string | undefined;
    req.deviceType = (req.headers['x-device-type'] as string) || deviceInfo.deviceType;
    req.browser = deviceInfo.browser;
    req.os = deviceInfo.os;

    // Extract and verify token
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    if (!payload) {
      return next();
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
      phone: payload.phone,
      username: payload.username,
      role: payload.role,
    };
    req.sessionId = payload.sessionId;
    req.deviceId = payload.deviceId;

    next();
  } catch (error) {
    next();
  }
}

export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  if (!req.user) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Insufficient permissions',
      });
    }

    next();
  };
}

// ============================================================================
// CSRF PROTECTION
// ============================================================================

export function generateCSRFToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function csrfProtection(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  // Skip CSRF check for GET requests
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const token = req.headers['x-csrf-token'] as string;
  const cookieToken = req.cookies?.csrfToken;

  if (!token || !cookieToken || token !== cookieToken) {
    return res.status(403).json({
      error: 'CSRF_TOKEN_INVALID',
      message: 'CSRF token is invalid',
    });
  }

  next();
}

// ============================================================================
// RATE LIMITING
// ============================================================================

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const rateLimitStore: RateLimitStore = {};

export function rateLimit(
  windowMs: number = 15 * 60 * 1000, // 15 minutes
  maxRequests: number = 100,
) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const key = req.ipAddress || req.user?.id || 'unknown';
    const now = Date.now();

    if (!rateLimitStore[key]) {
      rateLimitStore[key] = {
        count: 0,
        resetTime: now + windowMs,
      };
    }

    const record = rateLimitStore[key];

    if (now > record.resetTime) {
      record.count = 0;
      record.resetTime = now + windowMs;
    }

    record.count++;

    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - record.count));
    res.setHeader(
      'X-RateLimit-Reset',
      Math.ceil(record.resetTime / 1000),
    );

    if (record.count > maxRequests) {
      return res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests',
        retryAfter: Math.ceil((record.resetTime - now) / 1000),
      });
    }

    next();
  };
}

export function loginRateLimit(
  windowMs: number = 15 * 60 * 1000, // 15 minutes
  maxAttempts: number = 5,
) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const identifier = req.body?.email || req.body?.phone;
    if (!identifier) {
      return next();
    }

    const key = `login:${identifier}`;
    const now = Date.now();

    if (!rateLimitStore[key]) {
      rateLimitStore[key] = {
        count: 0,
        resetTime: now + windowMs,
      };
    }

    const record = rateLimitStore[key];

    if (now > record.resetTime) {
      record.count = 0;
      record.resetTime = now + windowMs;
    }

    if (record.count >= maxAttempts) {
      return res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many login attempts. Please try again later.',
        retryAfter: Math.ceil((record.resetTime - now) / 1000),
      });
    }

    // Store original send to increment on failure
    const originalSend = res.send;
    res.send = function (data: any) {
      // Check if response indicates failure
      if (res.statusCode >= 400) {
        record.count++;
      }
      return originalSend.call(this, data);
    };

    next();
  };
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

export function authErrorHandler(
  err: any,
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  if (err instanceof TRPCError) {
    return res.status(err.code === 'UNAUTHORIZED' ? 401 : 400).json({
      error: err.code,
      message: err.message,
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'INVALID_TOKEN',
      message: 'Invalid token',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'TOKEN_EXPIRED',
      message: 'Token has expired',
    });
  }

  next(err);
}

// ============================================================================
// CONTEXT BUILDER FOR TRPC
// ============================================================================

export async function createAuthContext(req: AuthRequest) {
  let user = null;

  if (req.user) {
    user = await findUserById(req.user.id);
  }

  return {
    user,
    sessionId: req.sessionId,
    deviceId: req.deviceId,
    deviceName: req.deviceName,
    deviceType: req.deviceType,
    browser: req.browser,
    os: req.os,
    ipAddress: req.ipAddress,
    userAgent: req.userAgent,
  };
}
