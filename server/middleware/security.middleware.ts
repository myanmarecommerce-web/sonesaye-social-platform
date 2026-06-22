/**
 * Security Middleware
 * Production security headers, rate limiting, CSRF protection
 */

import { Express, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import { logger } from '../_core/logger';
import { redisService } from '../services/redis.service';

// Augment Express Request type
declare global {
  namespace Express {
    interface Request {
      id?: string;
      session?: Record<string, any>;
      rateLimit?: {
        limit: number;
        current: number;
        remaining: number;
      };
    }
  }
}

/**
 * Apply security headers
 */
export function applySecurityHeaders(app: Express): void {
  // Helmet middleware for security headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", 'https://api.manus.im'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        },
      },
      hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true,
      },
      frameguard: {
        action: 'deny',
      },
      noSniff: true,
      xssFilter: true,
      referrerPolicy: {
        policy: 'strict-origin-when-cross-origin',
      },
    })
  );

  // Disable X-Powered-By header
  app.disable('x-powered-by');

  logger.info('Security headers applied');
}

/**
 * Global rate limiter
 */
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req: Request) => {
    // Skip rate limiting for health checks
    return req.path === '/health' || req.path === '/api/health';
  },
  handler: (req: Request, res: Response) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      method: req.method,
    });
    res.status(429).json({
      error: 'Too many requests',
      retryAfter: (req as any).rateLimit?.resetTime,
    });
  },
});

/**
 * API rate limiter (stricter)
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: 'Too many API requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Authentication rate limiter (very strict)
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});

/**
 * Input sanitization middleware
 */
export function sanitizeInputs(req: Request, res: Response, next: NextFunction): void {
  // Sanitize data against NoSQL injection
  mongoSanitize();

  // Trim and validate string inputs
  if (req.body && typeof req.body === 'object') {
    Object.keys(req.body).forEach((key) => {
      const value = req.body[key];
      if (typeof value === 'string') {
        req.body[key] = value.trim();
      }
    });
  }

  next();
}

/**
 * CORS middleware
 */
export function setupCORS(app: Express): void {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',');

  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin as string;

    if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      res.header('Access-Control-Allow-Origin', origin || '*');
      res.header('Access-Control-Allow-Credentials', 'true');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
      res.header('Access-Control-Max-Age', '86400');
    }

    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }

    next();
  });
}

/**
 * CSRF token middleware
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  // Skip CSRF check for GET, HEAD, OPTIONS
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Skip CSRF check for API routes (they use JWT)
  if (req.path.startsWith('/api/trpc')) {
    return next();
  }

  const csrfToken = req.headers['x-csrf-token'] as string;
  const sessionCsrfToken = (req.session as any)?.csrfToken;

  if (!csrfToken || csrfToken !== sessionCsrfToken) {
    logger.warn('CSRF token validation failed', {
      ip: req.ip,
      path: req.path,
      method: req.method,
    });
    res.status(403).json({ error: 'CSRF token validation failed' });
    return;
  }

  next();
}

/**
 * Request logging middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const isError = res.statusCode >= 400;

    if (isError || duration > 1000) {
      logger.warn('HTTP Request', {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip,
      });
    }
  });

  next();
}

/**
 * Error handling middleware
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  logger.error('Unhandled error', err, {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });

  // Don't leak error details in production
  const message = process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message;

  res.status(500).json({
    error: message,
    requestId: req.id,
  });
}

/**
 * Request ID middleware
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  req.id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  res.setHeader('X-Request-ID', req.id);
  next();
}

/**
 * Apply all security middleware
 */
export function applySecurityMiddleware(app: Express): void {
  // Request ID
  app.use(requestIdMiddleware);

  // Security headers
  applySecurityHeaders(app);

  // CORS
  setupCORS(app);

  // Rate limiting
  app.use(globalRateLimiter);
  app.use('/api/', apiRateLimiter);
  app.use('/auth/login', authRateLimiter);
  app.use('/auth/register', authRateLimiter);

  // Input sanitization
  app.use(sanitizeInputs);

  // Request logging
  app.use(requestLogger);

  logger.info('Security middleware applied');
}
