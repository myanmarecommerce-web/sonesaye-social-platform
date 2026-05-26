import { eq, desc, and, or, gte, lte, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, posts, postReactions, stories, reels, liveStreams, groups, groupMembers, products, messages, savedItems, groupChats, groupChatMembers, groupPosts, postShares } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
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

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (user.isCreator !== undefined) {
      values.isCreator = user.isCreator;
      updateSet.isCreator = user.isCreator;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Posts queries
export async function createPost(userId: number, content: string, images?: string[], videos?: string[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(posts).values({
    userId,
    content,
    images: images ? JSON.stringify(images) : null,
    videos: videos ? JSON.stringify(videos) : null,
  });

  return result;
}

export async function getFeedPosts(userId: number, limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(posts)
    .orderBy(desc(posts.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

export async function getPostById(postId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Post Reactions
export async function addPostReaction(postId: number, userId: number, reactionType: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(postReactions).values({
    postId,
    userId,
    reactionType: reactionType as any,
  });
}

export async function removePostReaction(postId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(postReactions).where(
    and(eq(postReactions.postId, postId), eq(postReactions.userId, userId))
  );
}

export async function getPostReactions(postId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db.select().from(postReactions).where(eq(postReactions.postId, postId));
  return result;
}

// Stories
export async function createStory(userId: number, imageUrl: string, expiresAt: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(stories).values({
    userId,
    imageUrl,
    expiresAt,
  });

  return result;
}

export async function getActiveStories(limit = 50) {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();
  const result = await db
    .select()
    .from(stories)
    .where(gte(stories.expiresAt, now))
    .orderBy(desc(stories.createdAt))
    .limit(limit);

  return result;
}

export async function getUserStories(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();
  const result = await db
    .select()
    .from(stories)
    .where(and(eq(stories.userId, userId), gte(stories.expiresAt, now)))
    .orderBy(desc(stories.createdAt));

  return result;
}

// Reels
export async function createReel(userId: number, videoUrl: string, title: string, description?: string, thumbnailUrl?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(reels).values({
    userId,
    videoUrl,
    title,
    description,
    thumbnailUrl,
  });

  return result;
}

export async function getReelsFeed(limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(reels)
    .orderBy(desc(reels.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

// Live Streams
export async function createLiveStream(userId: number, title: string, description?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(liveStreams).values({
    userId,
    title,
    description,
    status: 'scheduled',
  });

  return result;
}

export async function getLiveStreams() {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(liveStreams)
    .where(eq(liveStreams.status, 'live'))
    .orderBy(desc(liveStreams.createdAt));

  return result;
}

// Groups
export async function createGroup(name: string, ownerId: number, privacy: 'public' | 'private', description?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(groups).values({
    name,
    ownerId,
    privacy,
    description,
  });

  return result;
}

export async function getGroupById(groupId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getPublicGroups(limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(groups)
    .where(eq(groups.privacy, 'public'))
    .orderBy(desc(groups.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

// Products
export async function createProduct(sellerId: number, title: string, price: number, category?: string, description?: string, images?: string[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(products).values({
    sellerId,
    title,
    price: String(price),
    category,
    description,
    images: images ? JSON.stringify(images) : null,
  });

  return result;
}

export async function getProductsByCategory(category: string, limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(products)
    .where(and(eq(products.category, category), eq(products.status, 'available')))
    .orderBy(desc(products.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

export async function searchProducts(query: string, limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  // Simple search - in production, use full-text search
  const result = await db
    .select()
    .from(products)
    .where(eq(products.status, 'available'))
    .orderBy(desc(products.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

// Saved Items
export async function saveItem(userId: number, itemType: 'post' | 'reel' | 'product', itemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(savedItems).values({
    userId,
    itemType,
    itemId,
  });

  return result;
}

export async function removeSavedItem(userId: number, itemType: 'post' | 'reel' | 'product', itemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(savedItems).where(
    and(
      eq(savedItems.userId, userId),
      eq(savedItems.itemType, itemType),
      eq(savedItems.itemId, itemId)
    )
  );
}

export async function getSavedItems(userId: number, itemType?: 'post' | 'reel' | 'product', limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [eq(savedItems.userId, userId)];
  if (itemType) {
    conditions.push(eq(savedItems.itemType, itemType));
  }

  const result = await (db.select().from(savedItems).where(and(...conditions)) as any)
    .orderBy(desc(savedItems.savedAt))
    .limit(limit)
    .offset(offset);

  return result;
}

// Messages
export async function createMessage(senderId: number, content: string, recipientId?: number, groupChatId?: number, mediaUrl?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(messages).values({
    senderId,
    content,
    recipientId,
    groupChatId,
    mediaUrl,
  });

  return result;
}

export async function getDirectMessages(userId1: number, userId2: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(messages)
    .where(
      or(
        and(eq(messages.senderId, userId1), eq(messages.recipientId, userId2)),
        and(eq(messages.senderId, userId2), eq(messages.recipientId, userId1))
      )
    )
    .orderBy(desc(messages.createdAt))
    .limit(limit);

  return result;
}

export async function getGroupChatMessages(groupChatId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(messages)
    .where(eq(messages.groupChatId, groupChatId))
    .orderBy(desc(messages.createdAt))
    .limit(limit);

  return result;
}
