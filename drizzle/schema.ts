import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, decimal, longtext, index } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  bio: text("bio"),
  profilePicture: varchar("profilePicture", { length: 512 }),
  coverPhoto: varchar("coverPhoto", { length: 512 }),
  isCreator: boolean("isCreator").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
}, (table) => ({
  emailIdx: index("email_idx").on(table.email),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Posts table
export const posts = mysqlTable("posts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  content: longtext("content"),
  images: text("images"), // JSON array of image URLs
  videos: text("videos"), // JSON array of video URLs
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("userId_idx").on(table.userId),
  createdAtIdx: index("createdAt_idx").on(table.createdAt),
}));

export type Post = typeof posts.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;

// Post Reactions table
export const postReactions = mysqlTable("postReactions", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("postId").notNull(),
  userId: int("userId").notNull(),
  reactionType: mysqlEnum("reactionType", ["like", "love", "haha", "wow", "sad", "angry"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  postIdIdx: index("postId_idx").on(table.postId),
  userIdIdx: index("userId_idx").on(table.userId),
}));

export type PostReaction = typeof postReactions.$inferSelect;
export type InsertPostReaction = typeof postReactions.$inferInsert;

// Post Shares table
export const postShares = mysqlTable("postShares", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("postId").notNull(),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  postIdIdx: index("postId_idx").on(table.postId),
  userIdIdx: index("userId_idx").on(table.userId),
}));

export type PostShare = typeof postShares.$inferSelect;
export type InsertPostShare = typeof postShares.$inferInsert;

// Stories table
export const stories = mysqlTable("stories", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  imageUrl: varchar("imageUrl", { length: 512 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
}, (table) => ({
  userIdIdx: index("userId_idx").on(table.userId),
  expiresAtIdx: index("expiresAt_idx").on(table.expiresAt),
}));

export type Story = typeof stories.$inferSelect;
export type InsertStory = typeof stories.$inferInsert;

// Story Views table
export const storyViews = mysqlTable("storyViews", {
  id: int("id").autoincrement().primaryKey(),
  storyId: int("storyId").notNull(),
  userId: int("userId").notNull(),
  viewedAt: timestamp("viewedAt").defaultNow().notNull(),
}, (table) => ({
  storyIdIdx: index("storyId_idx").on(table.storyId),
  userIdIdx: index("userId_idx").on(table.userId),
}));

export type StoryView = typeof storyViews.$inferSelect;
export type InsertStoryView = typeof storyViews.$inferInsert;

// Reels table
export const reels = mysqlTable("reels", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  videoUrl: varchar("videoUrl", { length: 512 }).notNull(),
  thumbnailUrl: varchar("thumbnailUrl", { length: 512 }),
  title: varchar("title", { length: 255 }),
  description: text("description"),
  viewCount: int("viewCount").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("userId_idx").on(table.userId),
  createdAtIdx: index("createdAt_idx").on(table.createdAt),
}));

export type Reel = typeof reels.$inferSelect;
export type InsertReel = typeof reels.$inferInsert;

// Live Streams table
export const liveStreams = mysqlTable("liveStreams", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  status: mysqlEnum("status", ["live", "ended", "scheduled"]).default("scheduled"),
  viewerCount: int("viewerCount").default(0),
  streamUrl: varchar("streamUrl", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  endedAt: timestamp("endedAt"),
}, (table) => ({
  userIdIdx: index("userId_idx").on(table.userId),
  statusIdx: index("status_idx").on(table.status),
}));

export type LiveStream = typeof liveStreams.$inferSelect;
export type InsertLiveStream = typeof liveStreams.$inferInsert;

// Groups table
export const groups = mysqlTable("groups", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  ownerId: int("ownerId").notNull(),
  privacy: mysqlEnum("privacy", ["public", "private"]).default("public"),
  coverPhoto: varchar("coverPhoto", { length: 512 }),
  memberCount: int("memberCount").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  ownerIdIdx: index("ownerId_idx").on(table.ownerId),
  privacyIdx: index("privacy_idx").on(table.privacy),
}));

export type Group = typeof groups.$inferSelect;
export type InsertGroup = typeof groups.$inferInsert;

// Group Members table
export const groupMembers = mysqlTable("groupMembers", {
  id: int("id").autoincrement().primaryKey(),
  groupId: int("groupId").notNull(),
  userId: int("userId").notNull(),
  role: mysqlEnum("role", ["admin", "moderator", "member"]).default("member"),
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
}, (table) => ({
  groupIdIdx: index("groupId_idx").on(table.groupId),
  userIdIdx: index("userId_idx").on(table.userId),
}));

export type GroupMember = typeof groupMembers.$inferSelect;
export type InsertGroupMember = typeof groupMembers.$inferInsert;

// Group Posts table
export const groupPosts = mysqlTable("groupPosts", {
  id: int("id").autoincrement().primaryKey(),
  groupId: int("groupId").notNull(),
  userId: int("userId").notNull(),
  content: longtext("content"),
  images: text("images"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  groupIdIdx: index("groupId_idx").on(table.groupId),
  userIdIdx: index("userId_idx").on(table.userId),
}));

export type GroupPost = typeof groupPosts.$inferSelect;
export type InsertGroupPost = typeof groupPosts.$inferInsert;

// Marketplace Products table
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  sellerId: int("sellerId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 100 }),
  images: text("images"), // JSON array of image URLs
  status: mysqlEnum("status", ["available", "sold", "removed"]).default("available"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  sellerIdIdx: index("sellerId_idx").on(table.sellerId),
  categoryIdx: index("category_idx").on(table.category),
  statusIdx: index("status_idx").on(table.status),
}));

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

// Ads Campaigns table
export const adsCampaigns = mysqlTable("adsCampaigns", {
  id: int("id").autoincrement().primaryKey(),
  creatorId: int("creatorId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  budget: decimal("budget", { precision: 10, scale: 2 }).notNull(),
  status: mysqlEnum("status", ["active", "paused", "ended"]).default("active"),
  impressions: int("impressions").default(0),
  clicks: int("clicks").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  endedAt: timestamp("endedAt"),
}, (table) => ({
  creatorIdIdx: index("creatorId_idx").on(table.creatorId),
  statusIdx: index("status_idx").on(table.status),
}));

export type AdsCampaign = typeof adsCampaigns.$inferSelect;
export type InsertAdsCampaign = typeof adsCampaigns.$inferInsert;

// Messages table
export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  senderId: int("senderId").notNull(),
  recipientId: int("recipientId"),
  groupChatId: int("groupChatId"),
  content: longtext("content"),
  mediaUrl: varchar("mediaUrl", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  senderIdIdx: index("senderId_idx").on(table.senderId),
  recipientIdIdx: index("recipientId_idx").on(table.recipientId),
  groupChatIdIdx: index("groupChatId_idx").on(table.groupChatId),
}));

export type Message = typeof messages.$inferSelect;
export type InsertMessage = typeof messages.$inferInsert;

// Group Chats table
export const groupChats = mysqlTable("groupChats", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  createdByIdx: index("createdBy_idx").on(table.createdBy),
}));

export type GroupChat = typeof groupChats.$inferSelect;
export type InsertGroupChat = typeof groupChats.$inferInsert;

// Group Chat Members table
export const groupChatMembers = mysqlTable("groupChatMembers", {
  id: int("id").autoincrement().primaryKey(),
  groupChatId: int("groupChatId").notNull(),
  userId: int("userId").notNull(),
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
}, (table) => ({
  groupChatIdIdx: index("groupChatId_idx").on(table.groupChatId),
  userIdIdx: index("userId_idx").on(table.userId),
}));

export type GroupChatMember = typeof groupChatMembers.$inferSelect;
export type InsertGroupChatMember = typeof groupChatMembers.$inferInsert;

// Saved Items table
export const savedItems = mysqlTable("savedItems", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  itemType: mysqlEnum("itemType", ["post", "reel", "product"]),
  itemId: int("itemId").notNull(),
  savedAt: timestamp("savedAt").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("userId_idx").on(table.userId),
  itemTypeIdx: index("itemType_idx").on(table.itemType),
}));

export type SavedItem = typeof savedItems.$inferSelect;
export type InsertSavedItem = typeof savedItems.$inferInsert;
