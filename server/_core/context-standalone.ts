/**
 * Standalone authentication context
 * Uses JWT session tokens instead of Manus OAuth
 */

import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { COOKIE_NAME } from "@shared/const";
import { getUserFromSession } from "./auth-service";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

/**
 * Context type alias for services that import { Context }
 * Extends TrpcContext with additional fields used by services
 */
export type Context = TrpcContext & {
  ipAddress?: string;
  userAgent?: string;
};

export async function createContextStandalone(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    // Get session token from cookies
    const cookies = parseCookies(opts.req.headers.cookie);
    const sessionToken = cookies.get(COOKIE_NAME);

    if (sessionToken) {
      // Verify session token and get user
      user = await getUserFromSession(sessionToken);
    }
  } catch (error) {
    // Authentication is optional for public procedures
    console.warn("[Auth] Context creation error:", error);
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}

/**
 * Parse cookies from header
 */
function parseCookies(
  cookieHeader: string | undefined
): Map<string, string> {
  if (!cookieHeader) {
    return new Map();
  }

  const cookies = new Map<string, string>();
  cookieHeader.split(";").forEach((cookie) => {
    const [name, value] = cookie.trim().split("=");
    if (name && value) {
      cookies.set(name, decodeURIComponent(value));
    }
  });

  return cookies;
}
