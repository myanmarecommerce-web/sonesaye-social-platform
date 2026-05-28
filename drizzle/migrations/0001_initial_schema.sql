-- Create enums
CREATE TYPE "user_role" AS ENUM('user', 'admin', 'moderator');
CREATE TYPE "auth_provider" AS ENUM('email', 'phone', 'google', 'facebook');
CREATE TYPE "device_type" AS ENUM('web', 'mobile', 'tablet', 'desktop');
CREATE TYPE "login_status" AS ENUM('success', 'failed', 'blocked');

-- ============================================================================
-- USERS TABLE
-- ============================================================================

CREATE TABLE "users" (
  "id" text PRIMARY KEY,
  "email" varchar(255) UNIQUE,
  "phone" varchar(20) UNIQUE,
  "username" varchar(100) UNIQUE NOT NULL,
  "displayName" varchar(255),
  "avatar" text,
  "passwordHash" text,
  "passwordSalt" text,
  "passwordChangedAt" timestamp,
  "isEmailVerified" boolean DEFAULT false,
  "isPhoneVerified" boolean DEFAULT false,
  "isActive" boolean DEFAULT true,
  "isBanned" boolean DEFAULT false,
  "role" "user_role" DEFAULT 'user',
  "isVerified" boolean DEFAULT false,
  "twoFactorEnabled" boolean DEFAULT false,
  "twoFactorSecret" text,
  "language" varchar(10) DEFAULT 'en',
  "timezone" varchar(50) DEFAULT 'UTC',
  "notificationsEnabled" boolean DEFAULT true,
  "lastLoginAt" timestamp,
  "lastActivityAt" timestamp,
  "loginAttempts" integer DEFAULT 0,
  "loginBlockedUntil" timestamp,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "openId" varchar(255) UNIQUE
);

CREATE INDEX "users_email_idx" ON "users"("email");
CREATE INDEX "users_phone_idx" ON "users"("phone");
CREATE INDEX "users_username_idx" ON "users"("username");
CREATE INDEX "users_openId_idx" ON "users"("openId");

-- ============================================================================
-- AUTH PROVIDERS TABLE
-- ============================================================================

CREATE TABLE "auth_providers" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "provider" "auth_provider" NOT NULL,
  "providerUserId" varchar(255) NOT NULL,
  "accessToken" text,
  "refreshToken" text,
  "expiresAt" timestamp,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("provider", "providerUserId")
);

CREATE INDEX "auth_providers_userId_idx" ON "auth_providers"("userId");
CREATE INDEX "auth_providers_provider_idx" ON "auth_providers"("provider");

-- ============================================================================
-- OTP TABLE
-- ============================================================================

CREATE TABLE "otps" (
  "id" text PRIMARY KEY,
  "userId" text REFERENCES "users"("id") ON DELETE CASCADE,
  "email" varchar(255),
  "phone" varchar(20),
  "code" varchar(6) NOT NULL,
  "type" varchar(50) NOT NULL,
  "isVerified" boolean DEFAULT false,
  "expiresAt" timestamp NOT NULL,
  "attempts" integer DEFAULT 0,
  "maxAttempts" integer DEFAULT 5,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "otps_userId_idx" ON "otps"("userId");
CREATE INDEX "otps_email_idx" ON "otps"("email");
CREATE INDEX "otps_phone_idx" ON "otps"("phone");
CREATE INDEX "otps_expiresAt_idx" ON "otps"("expiresAt");

-- ============================================================================
-- SESSIONS TABLE
-- ============================================================================

CREATE TABLE "sessions" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "deviceId" text NOT NULL,
  "accessToken" text NOT NULL,
  "refreshToken" text NOT NULL,
  "accessTokenExpiresAt" timestamp NOT NULL,
  "refreshTokenExpiresAt" timestamp NOT NULL,
  "ipAddress" varchar(45),
  "userAgent" text,
  "isActive" boolean DEFAULT true,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");
CREATE INDEX "sessions_deviceId_idx" ON "sessions"("deviceId");
CREATE INDEX "sessions_isActive_idx" ON "sessions"("isActive");
CREATE INDEX "sessions_expiresAt_idx" ON "sessions"("expiresAt");

-- ============================================================================
-- DEVICES TABLE
-- ============================================================================

CREATE TABLE "devices" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "deviceId" varchar(255) UNIQUE NOT NULL,
  "deviceName" varchar(255),
  "deviceType" "device_type" DEFAULT 'web',
  "browser" varchar(100),
  "os" varchar(100),
  "ipAddress" varchar(45),
  "country" varchar(100),
  "city" varchar(100),
  "isTrusted" boolean DEFAULT false,
  "lastUsedAt" timestamp,
  "isActive" boolean DEFAULT true,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "devices_userId_idx" ON "devices"("userId");
CREATE INDEX "devices_deviceId_idx" ON "devices"("deviceId");
CREATE INDEX "devices_isActive_idx" ON "devices"("isActive");

-- ============================================================================
-- LOGIN HISTORY TABLE
-- ============================================================================

CREATE TABLE "login_history" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "deviceId" text REFERENCES "devices"("id") ON DELETE SET NULL,
  "status" "login_status" NOT NULL,
  "method" "auth_provider" NOT NULL,
  "ipAddress" varchar(45),
  "userAgent" text,
  "errorMessage" text,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "login_history_userId_idx" ON "login_history"("userId");
CREATE INDEX "login_history_deviceId_idx" ON "login_history"("deviceId");
CREATE INDEX "login_history_status_idx" ON "login_history"("status");
CREATE INDEX "login_history_createdAt_idx" ON "login_history"("createdAt");

-- ============================================================================
-- PASSWORD RESET TOKENS TABLE
-- ============================================================================

CREATE TABLE "password_reset_tokens" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token" varchar(255) UNIQUE NOT NULL,
  "tokenHash" varchar(255) UNIQUE NOT NULL,
  "isUsed" boolean DEFAULT false,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "password_reset_tokens_userId_idx" ON "password_reset_tokens"("userId");
CREATE INDEX "password_reset_tokens_token_idx" ON "password_reset_tokens"("token");
CREATE INDEX "password_reset_tokens_expiresAt_idx" ON "password_reset_tokens"("expiresAt");

-- ============================================================================
-- BLOCKED IPS TABLE
-- ============================================================================

CREATE TABLE "blocked_ips" (
  "id" text PRIMARY KEY,
  "ipAddress" varchar(45) UNIQUE NOT NULL,
  "reason" text,
  "blockedUntil" timestamp NOT NULL,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "blocked_ips_ipAddress_idx" ON "blocked_ips"("ipAddress");
CREATE INDEX "blocked_ips_blockedUntil_idx" ON "blocked_ips"("blockedUntil");

-- ============================================================================
-- AUDIT LOGS TABLE
-- ============================================================================

CREATE TABLE "audit_logs" (
  "id" text PRIMARY KEY,
  "userId" text REFERENCES "users"("id") ON DELETE SET NULL,
  "action" varchar(100) NOT NULL,
  "resourceType" varchar(100),
  "resourceId" text,
  "changes" jsonb,
  "metadata" jsonb,
  "ipAddress" varchar(45),
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "audit_logs_userId_idx" ON "audit_logs"("userId");
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- ============================================================================
-- EXISTING TABLES (from original schema)
-- ============================================================================

CREATE TABLE "posts" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "content" text NOT NULL,
  "imageUrl" text,
  "videoUrl" text,
  "likes" integer DEFAULT 0,
  "comments" integer DEFAULT 0,
  "shares" integer DEFAULT 0,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "posts_userId_idx" ON "posts"("userId");
CREATE INDEX "posts_createdAt_idx" ON "posts"("createdAt");

CREATE TABLE "post_reactions" (
  "id" text PRIMARY KEY,
  "postId" text NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "type" varchar(50) NOT NULL,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("postId", "userId")
);

CREATE INDEX "post_reactions_postId_idx" ON "post_reactions"("postId");
CREATE INDEX "post_reactions_userId_idx" ON "post_reactions"("userId");

CREATE TABLE "stories" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "imageUrl" text NOT NULL,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "stories_userId_idx" ON "stories"("userId");
CREATE INDEX "stories_expiresAt_idx" ON "stories"("expiresAt");

CREATE TABLE "reels" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "videoUrl" text NOT NULL,
  "caption" text,
  "likes" integer DEFAULT 0,
  "comments" integer DEFAULT 0,
  "shares" integer DEFAULT 0,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "reels_userId_idx" ON "reels"("userId");
CREATE INDEX "reels_createdAt_idx" ON "reels"("createdAt");

CREATE TABLE "live_streams" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" varchar(255) NOT NULL,
  "description" text,
  "streamUrl" text NOT NULL,
  "isActive" boolean DEFAULT true,
  "viewers" integer DEFAULT 0,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "live_streams_userId_idx" ON "live_streams"("userId");
CREATE INDEX "live_streams_isActive_idx" ON "live_streams"("isActive");

CREATE TABLE "groups" (
  "id" text PRIMARY KEY,
  "name" varchar(255) NOT NULL,
  "description" text,
  "imageUrl" text,
  "createdBy" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "members" integer DEFAULT 1,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "groups_createdBy_idx" ON "groups"("createdBy");
CREATE INDEX "groups_createdAt_idx" ON "groups"("createdAt");

CREATE TABLE "group_members" (
  "id" text PRIMARY KEY,
  "groupId" text NOT NULL REFERENCES "groups"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "role" varchar(50) DEFAULT 'member',
  "joinedAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("groupId", "userId")
);

CREATE INDEX "group_members_groupId_idx" ON "group_members"("groupId");
CREATE INDEX "group_members_userId_idx" ON "group_members"("userId");

CREATE TABLE "products" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "name" varchar(255) NOT NULL,
  "description" text,
  "price" numeric(10, 2) NOT NULL,
  "imageUrl" text,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "products_userId_idx" ON "products"("userId");
CREATE INDEX "products_createdAt_idx" ON "products"("createdAt");

CREATE TABLE "messages" (
  "id" text PRIMARY KEY,
  "senderId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "recipientId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "content" text NOT NULL,
  "isRead" boolean DEFAULT false,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "messages_senderId_idx" ON "messages"("senderId");
CREATE INDEX "messages_recipientId_idx" ON "messages"("recipientId");
CREATE INDEX "messages_createdAt_idx" ON "messages"("createdAt");

CREATE TABLE "saved_items" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "postId" text REFERENCES "posts"("id") ON DELETE CASCADE,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("userId", "postId")
);

CREATE INDEX "saved_items_userId_idx" ON "saved_items"("userId");
CREATE INDEX "saved_items_postId_idx" ON "saved_items"("postId");

CREATE TABLE "group_chats" (
  "id" text PRIMARY KEY,
  "groupId" text NOT NULL REFERENCES "groups"("id") ON DELETE CASCADE,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "group_chats_groupId_idx" ON "group_chats"("groupId");

CREATE TABLE "group_chat_members" (
  "id" text PRIMARY KEY,
  "chatId" text NOT NULL REFERENCES "group_chats"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "joinedAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("chatId", "userId")
);

CREATE INDEX "group_chat_members_chatId_idx" ON "group_chat_members"("chatId");
CREATE INDEX "group_chat_members_userId_idx" ON "group_chat_members"("userId");

CREATE TABLE "group_posts" (
  "id" text PRIMARY KEY,
  "groupId" text NOT NULL REFERENCES "groups"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "content" text NOT NULL,
  "imageUrl" text,
  "likes" integer DEFAULT 0,
  "comments" integer DEFAULT 0,
  "createdAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "group_posts_groupId_idx" ON "group_posts"("groupId");
CREATE INDEX "group_posts_userId_idx" ON "group_posts"("userId");
CREATE INDEX "group_posts_createdAt_idx" ON "group_posts"("createdAt");

CREATE TABLE "post_shares" (
  "id" text PRIMARY KEY,
  "postId" text NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "sharedAt" timestamp DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("postId", "userId")
);

CREATE INDEX "post_shares_postId_idx" ON "post_shares"("postId");
CREATE INDEX "post_shares_userId_idx" ON "post_shares"("userId");
