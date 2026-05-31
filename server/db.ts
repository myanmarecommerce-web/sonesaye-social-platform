import { eq, desc, and, or, gte, lte, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { users } from "../drizzle/schema";
import { ENV } from './_core/env';

// Re-export commonly used types
export type { InferSelectModel, InferInsertModel } from 'drizzle-orm';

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

// Export db instance for use in services
export { getDb, closeDb, getUserByOpenId, upsertUser };

export async function getUserByOpenId(openId: string) {
  const database = await getDb();
  if (!database) return null;
  
  try {
    const user = await database?.query.users.findFirst({
      where: (users, { eq }) => eq(users.openId, openId),
    });
    return user || null;
  } catch (error) {
    console.error("[Database] Failed to get user by openId:", error);
    return null;
  }
}

export async function upsertUser(user: any): Promise<void> {
  if (!(user as any).openId) {
    throw new Error("User openId is required for upsert");
  }

  const database = await getDb();
  if (!database) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: any = {
      openId: (user as any).openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "bio", "profilePicture", "coverPhoto"];
    type TextField = typeof textFields[number];

    const assignNullable = (field: any) => {
      const value = (user as any)[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      (values as any)[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (Object.keys(updateSet).length === 0) {
      console.log("[Database] No fields to update for user", user.openId);
      return;
    }

    console.log("[Database] Upserting user", (user as any).openId, "with fields:", Object.keys(updateSet));
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}
