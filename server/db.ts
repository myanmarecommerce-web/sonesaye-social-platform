import { eq, desc, and, or, gte, lte, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
// @ts-ignore - pg types may not be installed
import { Pool } from "pg";
import * as crypto from "crypto";
import { users } from "../drizzle/schema";
import * as authSchema from "../drizzle/schema";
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

      _db = drizzle(_pool, { schema: authSchema });
      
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
export async function getFeedPosts(userId: string, limit: number, offset: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get feed posts: database not available");
    return [];
  }

  try {
    const result = await _pool?.query(
      `SELECT 
        p.id, 
        p.user_id as "userId",
        u.display_name as "authorName",
        u.avatar as "authorAvatar",
        p.content,
        p.images,
        p.videos,
        p.media_urls,
        COALESCE(p.like_count, p.likes_count, 0) as likes,
        COALESCE(p.comment_count, p.comments_count, 0) as comments,
        COALESCE(p.share_count, p.shares_count, 0) as shares,
        p.created_at as "createdAt",
        p.updated_at as "updatedAt",
        EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = $3) as "isLiked"
      FROM posts p
      LEFT JOIN users u ON u.id = p.user_id
      ORDER BY p.created_at DESC
      LIMIT $1 OFFSET $2`,
      [limit, offset, userId]
    );
    
    return (result?.rows || []).map((post: any) => ({
      id: post.id,
      authorId: post.userId,
      authorName: post.authorName || "User",
    authorAvatar: post.authorAvatar || null,
      content: post.content,
      image: (post.images && post.images[0]?.url) || (post.media_urls && post.media_urls[0]?.url) || null,
      createdAt: post.createdAt,
      likes: Number(post.likes) || 0,
      comments: Number(post.comments) || 0,
      shares: Number(post.shares) || 0,
      isLiked: Boolean(post.isLiked),
    }));
  } catch (error) {
    console.error("[Database] Failed to get feed posts:", error);
    return [];
  }
}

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
        mediaUrls: [
          ...(images || []).map((url) => ({ url, type: 'image' })),
          ...(videos || []).map((url) => ({ url, type: 'video' })),
        ],
      } as any)
      .returning();
    
    return result[0] || null;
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

export async function likePost(postId: string, userId: string) {
  const db = await getDb();
  if (!db) return { success: false, likeCount: 0 };
  try {
    const existing = await _pool?.query(
      `SELECT id FROM likes WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
      [postId, userId]
    );
    if (!existing?.rows || existing.rows.length === 0) {
      const likeId = "like_" + Math.random().toString(36).substring(2, 15);
      await _pool?.query(
        `INSERT INTO likes (id, post_id, user_id) VALUES ($1, $2, $3)`,
        [likeId, postId, userId]
      );
      await _pool?.query(
        `UPDATE posts SET like_count = COALESCE(like_count, 0) + 1 WHERE id = $1`,
        [postId]
      );
    }
    const updated = await _pool?.query(
      `SELECT like_count FROM posts WHERE id = $1 LIMIT 1`,
      [postId]
    );
    const likeCount = Number(updated?.rows[0]?.like_count) || 1;
    return { success: true, postId, likeCount };
  } catch (error) {
    console.error("[Database] Failed to like post:", error);
    throw error;
  }
}

export async function unlikePost(postId: string, userId: string) {
  const db = await getDb();
  if (!db) return { success: false, likeCount: 0 };
  try {
    const deleted = await _pool?.query(
      `DELETE FROM likes WHERE post_id = $1 AND user_id = $2 RETURNING id`,
      [postId, userId]
    );
    if (deleted?.rows && deleted.rows.length > 0) {
      await _pool?.query(
        `UPDATE posts SET like_count = GREATEST(0, COALESCE(like_count, 1) - 1) WHERE id = $1`,
        [postId]
      );
    }
    const updated = await _pool?.query(
      `SELECT like_count FROM posts WHERE id = $1 LIMIT 1`,
      [postId]
    );
    const likeCount = Number(updated?.rows[0]?.like_count) || 0;
    return { success: true, postId, likeCount };
  } catch (error) {
    console.error("[Database] Failed to unlike post:", error);
    throw error;
  }
}

export async function createComment(data: { postId: string; userId: string; content: string; parentCommentId?: string }) {
  const db = await getDb();
  if (!db || !_pool) throw new Error('Database not available');

  const client = await _pool.connect();
  const commentId = 'comment_' + Math.random().toString(36).substring(2, 15);
  try {
    await client.query('BEGIN');
    const post = await client.query('SELECT id FROM posts WHERE id = $1 LIMIT 1', [data.postId]);
    if (post.rows.length === 0) throw new Error('Post not found');
    const user = await client.query('SELECT id FROM users WHERE id = $1 LIMIT 1', [data.userId]);
    if (user.rows.length === 0) throw new Error('User not found');

    const inserted = await client.query(
      `INSERT INTO comments (id, post_id, user_id, content, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW()) RETURNING id, post_id AS "postId", user_id AS "userId", content, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [commentId, data.postId, data.userId, data.content]
    );
    await client.query(
      `UPDATE posts SET comment_count = COALESCE(comment_count, 0) + 1 WHERE id = $1`,
      [data.postId]
    );
    await client.query('COMMIT');
    return inserted.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[Database] Failed to create comment:', error);
    throw error;
  } finally {
    client.release();
  }
}

export async function getCommentsByPost(postId: string, limit = 20, offset = 0) {
  const db = await getDb();
  if (!db || !_pool) throw new Error('Database not available');
  try {
    const result = await _pool.query(
      `SELECT c.id,
              c.post_id AS "postId",
              c.user_id AS "userId",
              c.content,
              c.created_at AS "createdAt",
              c.updated_at AS "updatedAt",
              COALESCE(NULLIF(u.display_name, ''), NULLIF(u.name, ''), 'User') AS "authorName",
              u.avatar AS "authorAvatar"
       FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC
       LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );
    return result.rows;
  } catch (error) {
    console.error('[Database] Failed to fetch comments:', error);
    throw error;
  }
}



/**
 * Update an existing post with ownership verification
 */
export async function updatePost(postId: string, userId: string, content: string) {
  const db = await getDb();
  if (!db || !_pool) throw new Error('Database not available');

  const client = await _pool.connect();
  try {
    await client.query('BEGIN');
    const checkRes = await client.query('SELECT user_id FROM posts WHERE id = $1', [postId]);
    if (checkRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return { success: false, error: 'Post not found' };
    }
    if (checkRes.rows[0].user_id !== userId) {
      await client.query('ROLLBACK');
      return { success: false, error: 'Forbidden: You do not own this post' };
    }

    const updateRes = await client.query(
      'UPDATE posts SET content = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, content, updated_at',
      [content, postId]
    );
    await client.query('COMMIT');
    return { success: true, post: updateRes.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[Database] Failed to update post:', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Delete a post with ownership verification and cascade/cleanup
 */
export async function deletePost(postId: string, userId: string) {
  const db = await getDb();
  if (!db || !_pool) throw new Error('Database not available');

  const client = await _pool.connect();
  try {
    await client.query('BEGIN');
    const checkRes = await client.query('SELECT user_id FROM posts WHERE id = $1', [postId]);
    if (checkRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return { success: false, error: 'Post not found' };
    }
    if (checkRes.rows[0].user_id !== userId) {
      await client.query('ROLLBACK');
      return { success: false, error: 'Forbidden: You do not own this post' };
    }

    // Delete associated comments and likes first to maintain referential integrity
    await client.query('DELETE FROM comments WHERE post_id = $1', [postId]);
    await client.query('DELETE FROM likes WHERE post_id = $1', [postId]);
    await client.query('DELETE FROM posts WHERE id = $1', [postId]);

    await client.query('COMMIT');
    return { success: true, postId };
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[Database] Failed to delete post:', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Follow a user
 */
export async function followUser(followerId: string, followingId: string) {
  if (followerId === followingId) {
    throw new Error("Cannot follow yourself");
  }

  const database = await getDb();
  if (!database) throw new Error("Database unavailable");

  const { relationships } = await import("../drizzle/schema-social");
  const { and, eq } = await import("drizzle-orm");

  const existing = await database
    .select()
    .from(relationships)
    .where(
      and(
        eq(relationships.followerId, followerId),
        eq(relationships.followingId, followingId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return { success: true, following: true };
  }

  await database.insert(relationships).values({
    followerId,
    followingId,
  } as any);

  return { success: true, following: true };
}

/**
 * Unfollow a user
 */
export async function unfollowUser(followerId: string, followingId: string) {
  const database = await getDb();
  if (!database) throw new Error("Database unavailable");

  const { relationships } = await import("../drizzle/schema-social");
  const { and, eq } = await import("drizzle-orm");

  await database
    .delete(relationships)
    .where(
      and(
        eq(relationships.followerId, followerId),
        eq(relationships.followingId, followingId)
      )
    );

  return { success: true, following: false };
}


/**
 * Get followers for a user.
 */
export async function getFollowers(userId: string, limit = 20, offset = 0) {
  const database = await getDb();
  if (!database) throw new Error("Database unavailable");

  const { relationships } = await import("../drizzle/schema-social");
  const { users } = await import("../drizzle/schema");
  const { eq, desc } = await import("drizzle-orm");

  return await database
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      avatar: users.avatar,
    })
    .from(relationships)
    .innerJoin(users, eq(relationships.followerId, users.id))
    .where(eq(relationships.followingId, userId))
    .orderBy(desc(relationships.createdAt))
    .limit(limit)
    .offset(offset);
}

/**
 * Get users followed by a user.
 */
export async function getFollowing(userId: string, limit = 20, offset = 0) {
  const database = await getDb();
  if (!database) throw new Error("Database unavailable");

  const { relationships } = await import("../drizzle/schema-social");
  const { users } = await import("../drizzle/schema");
  const { eq, desc } = await import("drizzle-orm");

  return await database
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      avatar: users.avatar,
    })
    .from(relationships)
    .innerJoin(users, eq(relationships.followingId, users.id))
    .where(eq(relationships.followerId, userId))
    .orderBy(desc(relationships.createdAt))
    .limit(limit)
    .offset(offset);
}

/**
 * Count followers for a user.
 */
export async function getFollowerCount(userId: string) {
  const database = await getDb();
  if (!database) throw new Error("Database unavailable");

  const { relationships } = await import("../drizzle/schema-social");
  const { eq, count } = await import("drizzle-orm");

  const result = await database
    .select({ count: count() })
    .from(relationships)
    .where(eq(relationships.followingId, userId));

  return Number(result[0]?.count ?? 0);
}

/**
 * Count users followed by a user.
 */
export async function getFollowingCount(userId: string) {
  const database = await getDb();
  if (!database) throw new Error("Database unavailable");

  const { relationships } = await import("../drizzle/schema-social");
  const { eq, count } = await import("drizzle-orm");

  const result = await database
    .select({ count: count() })
    .from(relationships)
    .where(eq(relationships.followerId, userId));

  return Number(result[0]?.count ?? 0);
}

/**
 * Check whether one user is actively following another user.
 */
export async function isFollowing(followerId: string, followingId: string) {
  const database = await getDb();
  if (!database) throw new Error("Database unavailable");

  const { relationships } = await import("../drizzle/schema-social");
  const { and, eq } = await import("drizzle-orm");

  const result = await database
    .select({ id: relationships.id })
    .from(relationships)
    .where(
      and(
        eq(relationships.followerId, followerId),
        eq(relationships.followingId, followingId),
        eq(relationships.isActive, true)
      )
    )
    .limit(1);

  return result.length > 0;
}
