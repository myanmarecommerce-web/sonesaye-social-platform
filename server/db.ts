import { eq, desc, and, or, gte, lte, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { users } from "../drizzle/schema";
import { posts, postReactions } from "../drizzle/schema-feed";
import { stories } from "../drizzle/schema-stories";
import { reels } from "../drizzle/schema-reels";
import { groups, groupMembers, groupChats, groupChatMembers, groupPosts } from "../drizzle/schema-groups";
// Chat tables from schema-chat
// import { conversations, conversationMembers, messages } from "../drizzle/schema-chat";
import { products } from "../drizzle/schema-marketplace";
// TODO: Add proper type exports for InsertUser, messages, savedItems, liveStreams, postShares
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: Pool | null = null;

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
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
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
      console.log("[Database] No fields to update for user", user.openId);
      return;
    }

    console.log("[Database] Upserting user", user.openId, "with fields:", Object.keys(updateSet));
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}
