import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  varchar,
  index,
  pgEnum,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './schema';

// ============================================================================
// ENUMS
// ============================================================================

export const friendshipStatusEnum = pgEnum('friendship_status', [
  'pending',
  'accepted',
  'blocked',
  'rejected',
]);

export const relationshipTypeEnum = pgEnum('relationship_type', [
  'friend',
  'following',
  'blocked',
]);

// ============================================================================
// FRIENDSHIPS TABLE (Friend Requests & Connections)
// ============================================================================

export const friendships = pgTable(
  'friendships',
  {
    id: text('id').primaryKey(),
    requesterId: text('requester_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recipientId: text('recipient_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    
    // Status
    status: friendshipStatusEnum('status').default('pending').notNull(),
    
    // Timestamps
    requestedAt: timestamp('requested_at').defaultNow().notNull(),
    respondedAt: timestamp('responded_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    requesterIdIdx: index('idx_friendships_requester_id').on(table.requesterId),
    recipientIdIdx: index('idx_friendships_recipient_id').on(table.recipientId),
    statusIdx: index('idx_friendships_status').on(table.status),
    uniqueFriendship: uniqueIndex('idx_friendships_unique').on(
      table.requesterId,
      table.recipientId,
    ),
  }),
);

// ============================================================================
// RELATIONSHIPS TABLE (Follow System)
// ============================================================================

export const relationships = pgTable(
  'relationships',
  {
    id: text('id').primaryKey(),
    followerId: text('follower_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    followingId: text('following_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    
    // Type
    type: relationshipTypeEnum('type').default('following').notNull(),
    
    // Status
    isActive: boolean('is_active').default(true),
    isMuted: boolean('is_muted').default(false),
    isNotificationsDisabled: boolean('is_notifications_disabled').default(false),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    followerIdIdx: index('idx_relationships_follower_id').on(table.followerId),
    followingIdIdx: index('idx_relationships_following_id').on(table.followingId),
    typeIdx: index('idx_relationships_type').on(table.type),
    isActiveIdx: index('idx_relationships_is_active').on(table.isActive),
    uniqueRelationship: uniqueIndex('idx_relationships_unique').on(
      table.followerId,
      table.followingId,
    ),
  }),
);

// ============================================================================
// USER PROFILES TABLE (Extended Profile Information)
// ============================================================================

export const userProfiles = pgTable(
  'user_profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    
    // Profile Info
    fullName: varchar('full_name', { length: 255 }),
    bio: text('bio'),
    website: varchar('website', { length: 255 }),
    location: varchar('location', { length: 255 }),
    birthDate: timestamp('birth_date'),
    
    // Images
    avatarUrl: text('avatar_url'),
    coverImageUrl: text('cover_image_url'),
    
    // Stats
    totalPosts: integer('total_posts').default(0),
    totalFollowers: integer('total_followers').default(0),
    totalFollowing: integer('total_following').default(0),
    totalFriends: integer('total_friends').default(0),
    
    // Status
    isPublic: boolean('is_public').default(true),
    isVerified: boolean('is_verified').default(false),
    isBusiness: boolean('is_business').default(false),
    
    // Metadata
    bio_metadata: text('bio_metadata'), // For hashtags, mentions in bio
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: uniqueIndex('idx_user_profiles_user_id').on(table.userId),
    isPublicIdx: index('idx_user_profiles_is_public').on(table.isPublic),
    isVerifiedIdx: index('idx_user_profiles_is_verified').on(table.isVerified),
    isBusinessIdx: index('idx_user_profiles_is_business').on(table.isBusiness),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  requester: one(users, {
    fields: [friendships.requesterId],
    references: [users.id],
    relationName: 'friendshipRequests',
  }),
  recipient: one(users, {
    fields: [friendships.recipientId],
    references: [users.id],
    relationName: 'friendshipResponses',
  }),
}));

export const relationshipsRelations = relations(relationships, ({ one }) => ({
  follower: one(users, {
    fields: [relationships.followerId],
    references: [users.id],
    relationName: 'followers',
  }),
  following: one(users, {
    fields: [relationships.followingId],
    references: [users.id],
    relationName: 'following',
  }),
}));

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}));
