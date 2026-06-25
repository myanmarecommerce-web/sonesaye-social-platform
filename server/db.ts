import { eq, desc, and, or, gte, lte, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
// @ts-ignore - pg types may not be installed
import { Pool } from "pg";
import * as crypto from "crypto";
import { users } from "../drizzle/schema";
import { posts } from "../drizzle/schema-feed";
import { stories } from "../drizzle/schema-stories";
import { reels } from "../drizzle/schema-reels";
import { groups, groupMembers, groupPosts } from "../drizzle/schema-groups";
// Chat tables from schema-chat
// import { conversations, conversationMembers, messages } from "../drizzle/schema-chat";
import { products } from "../drizzle/schema-marketplace";
import { ENV } from './_core/env';
import { COOKIE_NAME, ONE_YEAR_MS } from "../shared/const";
import { getSessionCookieOptions } from "./_core/cookies";

// Type for user insert/upsert operations
type InsertUser = {
  id?: string;
  openId?: string;
  email?: string | null;
  name?: string | null;
  loginMethod?: string | null;
  bio?: string | null;
  profilePicture?: string | null;
  coverPhoto?: string | null;
  [key: string]: any;
};

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: Pool | null = null;

/**
 * Synchronous db reference for services that import { db } from './db'
 * This is a lazy proxy that initializes on first property access.
 * Uses 'any' type to support db.query.* patterns used by services.
 */
export const db: any = new Proxy({} as any, {
  get(target, prop, receiver) {
    if (!_db) {
      throw new Error('Database not initialized. Call getDb() first or ensure server has started.');
    }
    return Reflect.get(_db, prop, receiver);
  }
});

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
      });

      _db = drizzle(_pool);
      
      // Test connection
      await _pool.query('SELECT 1');
      console.log("[Database] PostgreSQL connection established");
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
      _pool = null;
    }
  }
  return _db;
}

// Graceful shutdown
export async function closeDb() {
  if (_pool) {
    await _pool.end();
    _db = null;
    _pool = null;
    console.log("[Database] Connection pool closed");
  }
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.id && !user.openId) {
    throw new Error("User id or openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      id: user.id || user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "bio", "profilePicture", "coverPhoto"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (Object.keys(updateSet).length === 0) {
      console.log("[Database] No fields to update for user", user.id || user.openId);
      return;
    }

    console.log("[Database] Upserting user", user.id || user.openId, "with fields:", Object.keys(updateSet));
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

/**
 * Get feed posts
 */
export async function getFeedPosts(userId: number, limit: number, offset: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get feed posts: database not available");
    return [];
  }

  try {
    // Use raw SQL to match actual database schema (camelCase columns)
    const result = await _pool?.query(
      'SELECT id, "userId", content, "imageUrl", "videoUrl", likes, comments, shares, "createdAt", "updatedAt" FROM posts ORDER BY "createdAt" DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    
    return result?.rows || [];
  } catch (error) {
    console.error("[Database] Failed to get feed posts:", error);
    return [];
  }
}

/**
 * Get user by OpenID (uses id field as the identifier)
 */
export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return null;
  }

  try {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, openId))
      .limit(1);
    
    return user[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get user by openId:", error);
    throw error;
  }
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return null;
  }

  try {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    
    return user[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get user by id:", error);
    throw error;
  }
}

/**
 * Get user by email
 */
export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return null;
  }

  try {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    
    return user[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get user by email:", error);
    throw error;
  }
}

/**
 * Create a new user
 */
export async function createUser(userData: any) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create user: database not available");
    return null;
  }

  try {
    const result = await db
      .insert(users)
      .values({
        id: userData.id,
        email: userData.email,
        username: userData.username,
        displayName: userData.displayName,
        passwordHash: userData.passwordHash,
        passwordSalt: userData.passwordSalt,
        isEmailVerified: userData.isEmailVerified || false,
        isActive: userData.isActive !== false,
        isBanned: userData.isBanned || false,
        role: userData.role || 'user',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any)
      .returning();
    
    return result[0] || null;
  } catch (error) {
    console.error("[Database] Failed to create user:", error);
    throw error;
  }
}

/**
 * Update user
 */
export async function updateUser(userId: string, updates: any) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update user: database not available");
    return null;
  }

  try {
    const result = await db
      .update(users)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    
    return result[0] || null;
  } catch (error) {
    console.error("[Database] Failed to update user:", error);
    throw error;
  }
}

/**
 * Create a post
 */
export async function createPost(userId: string, content: string, images?: string[], videos?: string[]) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create post: database not available");
    return null;
  }

  try {
    const result = await db
      .insert(posts)
      .values({
        id: crypto.randomUUID(),
        userId,
        content,
        images: images || [],
        videos: videos || [],
      } as any);
    
    return result;
  } catch (error) {
    console.error("[Database] Failed to create post:", error);
    throw error;
  }
}

/**
 * Get post by ID
 */
export async function getPostById(postId: string) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get post:", error);
    throw error;
  }
}

/**
 * Add post reaction
 */
export async function addPostReaction(postId: string, userId: string, reactionType: string) {
  // Placeholder - reactions table implementation
  return { success: true };
}

/**
 * Remove post reaction
 */
export async function removePostReaction(postId: string, userId: string) {
  // Placeholder - reactions table implementation
  return { success: true };
}

/**
 * Get post reactions
 */
export async function getPostReactions(postId: string) {
  // Placeholder - reactions table implementation
  return [];
}

/**
 * Send direct message
 */
export async function sendDirectMessage(senderId: string, receiverId: string, message: string) {
  // Placeholder - messaging implementation
  return [{ insertId: crypto.randomUUID() }];
}

/**
 * Get direct messages
 */
export async function getDirectMessages(userId: string, otherUserId: string, limit: number) {
  // Placeholder - messaging implementation
  return [];
}

/**
 * Get group chat messages
 */
export async function getGroupChatMessages(groupChatId: string, limit: number) {
  // Placeholder - messaging implementation
  return [];
}
