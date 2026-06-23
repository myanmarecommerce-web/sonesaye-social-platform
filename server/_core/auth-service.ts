/**
 * Production-ready authentication service
 * Email/Password + JWT-based authentication
 * No Manus OAuth dependency
 */

import * as crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./env";
import type { User } from "../../drizzle/schema";
import * as db from "../db";

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  sessionToken: string;
}

/**
 * Hash password with salt
 */
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(password, salt, 100000, 64, "sha512")
    .toString("hex");
  return { hash, salt };
}

/**
 * Verify password against hash
 */
export function verifyPassword(
  password: string,
  hash: string,
  salt: string
): boolean {
  const computed = crypto
    .pbkdf2Sync(password, salt, 100000, 64, "sha512")
    .toString("hex");
  return computed === hash;
}

/**
 * Generate unique user ID
 */
export function generateUserId(): string {
  return `user_${crypto.randomBytes(12).toString("hex")}`;
}

/**
 * Generate unique username from email
 */
export function generateUsername(email: string): string {
  const base = email.split("@")[0].replace(/[^a-z0-9_]/gi, "_").toLowerCase();
  const suffix = crypto.randomBytes(4).toString("hex");
  return `${base}_${suffix}`;
}

/**
 * Create JWT session token
 */
export async function createSessionToken(
  userId: string,
  expiresInMs: number = 7 * 24 * 60 * 60 * 1000 // 7 days
): Promise<string> {
  const secret = new TextEncoder().encode(ENV.cookieSecret);
  const issuedAt = Date.now();
  const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);

  return new SignJWT({
    userId,
    iat: Math.floor(issuedAt / 1000),
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(expirationSeconds)
    .sign(secret);
}

/**
 * Verify JWT session token
 */
export async function verifySessionToken(
  token: string
): Promise<{ userId: string } | null> {
  try {
    const secret = new TextEncoder().encode(ENV.cookieSecret);
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if (typeof payload.userId === "string") {
      return { userId: payload.userId };
    }
    return null;
  } catch (error) {
    console.warn("[Auth] Session verification failed:", String(error));
    return null;
  }
}

/**
 * Register new user with email and password
 */
export async function registerUser(
  credentials: AuthCredentials
): Promise<AuthResponse> {
  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(credentials.email)) {
    throw new Error("Invalid email format");
  }

  // Validate password strength
  if (credentials.password.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }

  // Check if user already exists
  const existing = await db.getUserByEmail(credentials.email);
  if (existing) {
    throw new Error("User with this email already exists");
  }

  // Hash password
  const { hash, salt } = hashPassword(credentials.password);

  // Create user
  const userId = generateUserId();
  const username = generateUsername(credentials.email);

  const user = await db.createUser({
    id: userId,
    email: credentials.email,
    username,
    displayName: credentials.email.split("@")[0],
    passwordHash: hash,
    passwordSalt: salt,
    isEmailVerified: false,
    isActive: true,
    isBanned: false,
    role: "user",
  });

  if (!user) {
    throw new Error("Failed to create user");
  }

  // Create session
  const sessionToken = await createSessionToken(userId);

  return { user, sessionToken };
}

/**
 * Login user with email and password
 */
export async function loginUser(
  credentials: AuthCredentials
): Promise<AuthResponse> {
  // Find user by email
  const user = await db.getUserByEmail(credentials.email);
  if (!user) {
    throw new Error("Invalid email or password");
  }

  // Check if user is active
  if (!user.isActive || user.isBanned) {
    throw new Error("Account is not active");
  }

  // Verify password
  if (!user.passwordHash || !user.passwordSalt) {
    throw new Error("Invalid email or password");
  }

  const isValid = verifyPassword(
    credentials.password,
    user.passwordHash,
    user.passwordSalt
  );
  if (!isValid) {
    throw new Error("Invalid email or password");
  }

  // Update last login
  await db.updateUser(user.id, {
    lastLoginAt: new Date(),
    loginAttempts: 0,
  });

  // Create session
  const sessionToken = await createSessionToken(user.id);

  return { user, sessionToken };
}

/**
 * Get user from session token
 */
export async function getUserFromSession(
  token: string
): Promise<User | null> {
  const session = await verifySessionToken(token);
  if (!session) {
    return null;
  }

  const user = await db.getUserById(session.userId);
  if (!user || !user.isActive || user.isBanned) {
    return null;
  }

  return user;
}
