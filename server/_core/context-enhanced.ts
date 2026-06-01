/**
 * Enhanced Context Layer
 * Extends base TrpcContext with request metadata for audit logging and security
 * Provides helpers for extracting ipAddress, userAgent, and other request properties
 */

import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";

/**
 * Request metadata extracted from Express request
 * Used for audit logging, security tracking, and compliance
 */
export interface RequestMetadata {
  ipAddress: string | undefined;
  userAgent: string | undefined;
  method: string;
  path: string;
  origin: string | undefined;
  referer: string | undefined;
  timestamp: Date;
}

/**
 * Enhanced context with request metadata
 * Backward compatible with TrpcContext
 * Adds metadata for audit logging and security
 */
export type EnhancedContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  metadata: RequestMetadata;
};

/**
 * Extract request metadata from Express request
 * Safe extraction with fallbacks for missing values
 */
export function extractMetadata(req: CreateExpressContextOptions["req"]): RequestMetadata {
  return {
    ipAddress: extractIpAddress(req),
    userAgent: req.get("user-agent"),
    method: req.method,
    path: req.path,
    origin: req.get("origin"),
    referer: req.get("referer"),
    timestamp: new Date(),
  };
}

/**
 * Extract client IP address from request
 * Handles X-Forwarded-For, X-Real-IP, and direct connection
 */
export function extractIpAddress(req: CreateExpressContextOptions["req"]): string | undefined {
  // Check X-Forwarded-For header (for proxies)
  const forwarded = req.get("x-forwarded-for");
  if (forwarded) {
    // Take first IP if multiple are present
    return forwarded.split(",")[0].trim();
  }

  // Check X-Real-IP header (alternative proxy header)
  const realIp = req.get("x-real-ip");
  if (realIp) {
    return realIp;
  }

  // Fall back to direct connection IP
  return req.ip;
}

/**
 * Create enhanced context with metadata
 * Wrapper around existing createContext that adds metadata
 * Used by RBAC and Verification systems for audit logging
 */
export async function createEnhancedContext(
  opts: CreateExpressContextOptions
): Promise<EnhancedContext> {
  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    metadata: extractMetadata(opts.req),
  };
}

/**
 * Helper to get EnhancedContext from TrpcContext
 * Useful for converting existing context to enhanced context
 */
export function enrichContext(
  baseContext: {
    req: CreateExpressContextOptions["req"];
    res: CreateExpressContextOptions["res"];
    user: User | null;
  }
): EnhancedContext {
  return {
    ...baseContext,
    metadata: extractMetadata(baseContext.req),
  };
}

/**
 * Type guard to check if context is enhanced
 */
export function isEnhancedContext(ctx: any): ctx is EnhancedContext {
  return ctx && "metadata" in ctx && "ipAddress" in ctx.metadata;
}
