import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  jsonb,
  varchar,
  index,
  unique,
  decimal,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

/**
 * Groups Infrastructure Schema
 * Designed for social communities, business communities, seller groups, and local commerce
 * Prepared for future: business communities, live selling groups, paid groups, creator subscriptions
 */

// ============================================================================
// GROUP CORE TABLES
// ============================================================================

/**
 * Groups - Main group table
 */
export const groups = pgTable(
  'groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    description: text('description'),
    about: text('about'),
    
    // Ownership
    createdBy: uuid('created_by').notNull(), // Original creator
    ownerId: uuid('owner_id').notNull(), // Current owner
    
    // Group Type
    type: varchar('type', { length: 50 }).default('public'), // public, private, secret
    category: varchar('category', { length: 100 }), // social, business, commerce, local, interest
    subCategory: varchar('sub_category', { length: 100 }),
    
    // Media
    coverImage: text('cover_image'),
    icon: text('icon'),
    
    // Visibility & Status
    isActive: boolean('is_active').default(true),
    isFeatured: boolean('is_featured').default(false),
    isVerified: boolean('is_verified').default(false),
    verificationBadge: varchar('verification_badge', { length: 50 }), // official, business, etc
    
    // Member Management
    memberCount: integer('member_count').default(0),
    postCount: integer('post_count').default(0),
    
    // Rules & Guidelines
    rules: jsonb('rules').default([]), // Array of rule objects
    guidelines: text('guidelines'),
    
    // Settings
    allowMemberPosts: boolean('allow_member_posts').default(true),
    allowMemberInvites: boolean('allow_member_invites').default(false),
    requireApproval: boolean('require_approval').default(false),
    moderationLevel: varchar('moderation_level', { length: 50 }).default('moderate'), // strict, moderate, light
    
    // Analytics
    viewCount: integer('view_count').default(0),
    engagementScore: decimal('engagement_score', { precision: 8, scale: 2 }).default('0'),
    
    // Future: Business & Monetization
    isBusiness: boolean('is_business').default(false),
    businessType: varchar('business_type', { length: 100 }), // seller_group, brand, etc
    isPaid: boolean('is_paid').default(false),
    subscriptionPrice: decimal('subscription_price', { precision: 10, scale: 2 }),
    
    // Metadata
    metadata: jsonb('metadata'), // Custom fields, settings
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    archivedAt: timestamp('archived_at'),
  },
  (table) => ({
    ownerIdx: index('group_owner_id_idx').on(table.ownerId),
    slugIdx: index('group_slug_idx').on(table.slug),
    typeIdx: index('group_type_idx').on(table.type),
    categoryIdx: index('group_category_idx').on(table.category),
    isActiveIdx: index('group_active_idx').on(table.isActive),
    isFeaturedIdx: index('group_featured_idx').on(table.isFeatured),
    isBusinessIdx: index('group_business_idx').on(table.isBusiness),
  })
);

/**
 * Group Members - Membership records
 */
export const groupMembers = pgTable(
  'group_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    userId: uuid('user_id').notNull(),
    
    // Role & Permissions
    role: varchar('role', { length: 50 }).default('member'), // owner, admin, moderator, member
    
    // Status
    status: varchar('status', { length: 50 }).default('active'), // active, banned, suspended, left
    joinedAt: timestamp('joined_at').defaultNow(),
    leftAt: timestamp('left_at'),
    
    // Permissions (denormalized for quick access)
    canPost: boolean('can_post').default(true),
    canComment: boolean('can_comment').default(true),
    canModerate: boolean('can_moderate').default(false),
    canManageMembers: boolean('can_manage_members').default(false),
    canEditGroup: boolean('can_edit_group').default(false),
    
    // Activity
    lastActiveAt: timestamp('last_active_at').defaultNow(),
    postCount: integer('post_count').default(0),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    groupIdx: index('member_group_id_idx').on(table.groupId),
    userIdx: index('member_user_id_idx').on(table.userId),
    roleIdx: index('member_role_idx').on(table.role),
    statusIdx: index('member_status_idx').on(table.status),
    unique_group_user: unique('unique_group_user').on(table.groupId, table.userId),
  })
);

/**
 * Group Join Requests - For private groups
 */
export const groupJoinRequests = pgTable(
  'group_join_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    userId: uuid('user_id').notNull(),
    
    // Request details
    status: varchar('status', { length: 50 }).default('pending'), // pending, approved, rejected, cancelled
    message: text('message'),
    
    // Response
    respondedBy: uuid('responded_by'),
    responseMessage: text('response_message'),
    respondedAt: timestamp('responded_at'),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    groupIdx: index('request_group_id_idx').on(table.groupId),
    userIdx: index('request_user_id_idx').on(table.userId),
    statusIdx: index('request_status_idx').on(table.status),
    unique_group_user_request: unique('unique_group_user_request').on(table.groupId, table.userId),
  })
);

/**
 * Group Invites - For member invitations
 */
export const groupInvites = pgTable(
  'group_invites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    invitedBy: uuid('invited_by').notNull(),
    invitedUser: uuid('invited_user'),
    invitedEmail: varchar('invited_email', { length: 255 }),
    
    // Status
    status: varchar('status', { length: 50 }).default('pending'), // pending, accepted, declined, expired
    expiresAt: timestamp('expires_at'),
    acceptedAt: timestamp('accepted_at'),
    
    // Invite token for email invites
    token: varchar('token', { length: 255 }).unique(),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    groupIdx: index('invite_group_id_idx').on(table.groupId),
    userIdx: index('invite_user_id_idx').on(table.invitedUser),
    statusIdx: index('invite_status_idx').on(table.status),
    tokenIdx: index('invite_token_idx').on(table.token),
  })
);

// ============================================================================
// GROUP FEED TABLES
// ============================================================================

/**
 * Group Posts - Posts within groups
 */
export const groupPosts = pgTable(
  'group_posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    authorId: uuid('author_id').notNull(),
    
    // Content
    content: text('content').notNull(),
    images: jsonb('images').default([]),
    videos: jsonb('videos').default([]),
    
    // Post Type
    type: varchar('type', { length: 50 }).default('post'), // post, announcement, poll, event
    
    // Engagement
    likeCount: integer('like_count').default(0),
    commentCount: integer('comment_count').default(0),
    shareCount: integer('share_count').default(0),
    
    // Moderation
    status: varchar('status', { length: 50 }).default('approved'), // draft, pending, approved, rejected, removed
    isPinned: boolean('is_pinned').default(false),
    pinnedAt: timestamp('pinned_at'),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    groupIdx: index('post_group_id_idx').on(table.groupId),
    authorIdx: index('post_author_id_idx').on(table.authorId),
    statusIdx: index('post_status_idx').on(table.status),
    pinnedIdx: index('post_pinned_idx').on(table.isPinned),
    createdAtIdx: index('post_created_at_idx').on(table.createdAt),
  })
);

/**
 * Group Post Comments
 */
export const groupPostComments = pgTable(
  'group_post_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    postId: uuid('post_id').notNull(),
    authorId: uuid('author_id').notNull(),
    parentCommentId: uuid('parent_comment_id'), // For nested comments
    
    // Content
    content: text('content').notNull(),
    images: jsonb('images').default([]),
    
    // Engagement
    likeCount: integer('like_count').default(0),
    replyCount: integer('reply_count').default(0),
    
    // Moderation
    status: varchar('status', { length: 50 }).default('approved'),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    postIdx: index('comment_post_id_idx').on(table.postId),
    authorIdx: index('comment_author_id_idx').on(table.authorId),
    parentIdx: index('comment_parent_id_idx').on(table.parentCommentId),
  })
);

/**
 * Group Post Engagement - Likes and reactions
 */
export const groupPostEngagement = pgTable(
  'group_post_engagement',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    postId: uuid('post_id').notNull(),
    userId: uuid('user_id').notNull(),
    
    // Reaction type
    type: varchar('type', { length: 50 }).default('like'), // like, love, haha, wow, sad, angry
    
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    postIdx: index('engagement_post_id_idx').on(table.postId),
    userIdx: index('engagement_user_id_idx').on(table.userId),
    unique_post_user: unique('unique_post_user').on(table.postId, table.userId),
  })
);

/**
 * Group Announcements - Important group announcements
 */
export const groupAnnouncements = pgTable(
  'group_announcements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    createdBy: uuid('created_by').notNull(),
    
    // Content
    title: varchar('title', { length: 255 }).notNull(),
    content: text('content').notNull(),
    
    // Display
    priority: varchar('priority', { length: 50 }).default('normal'), // high, normal, low
    isPinned: boolean('is_pinned').default(true),
    
    // Status
    isActive: boolean('is_active').default(true),
    expiresAt: timestamp('expires_at'),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    groupIdx: index('announcement_group_id_idx').on(table.groupId),
    activeIdx: index('announcement_active_idx').on(table.isActive),
  })
);

// ============================================================================
// GROUP DISCOVERY & RECOMMENDATIONS
// ============================================================================

/**
 * Group Categories - For browsing and discovery
 */
export const groupCategories = pgTable(
  'group_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    slug: varchar('slug', { length: 100 }).notNull().unique(),
    description: text('description'),
    icon: text('icon'),
    displayOrder: integer('display_order').default(0),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    slugIdx: index('category_slug_idx').on(table.slug),
    activeIdx: index('category_active_idx').on(table.isActive),
  })
);

/**
 * Group Recommendations - For discovery algorithm
 */
export const groupRecommendations = pgTable(
  'group_recommendations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    groupId: uuid('group_id').notNull(),
    
    // Recommendation score
    score: decimal('score', { precision: 8, scale: 4 }).default('0'),
    reason: varchar('reason', { length: 100 }), // similar_interests, friends_joined, trending, etc
    
    // Tracking
    viewedAt: timestamp('viewed_at'),
    joinedAt: timestamp('joined_at'),
    
    createdAt: timestamp('created_at').defaultNow(),
    expiresAt: timestamp('expires_at'), // Recommendations expire after 30 days
  },
  (table) => ({
    userIdx: index('recommendation_user_id_idx').on(table.userId),
    groupIdx: index('recommendation_group_id_idx').on(table.groupId),
    scoreIdx: index('recommendation_score_idx').on(table.score),
  })
);

/**
 * Trending Groups - For trending section
 */
export const trendingGroups = pgTable(
  'trending_groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull().unique(),
    
    // Trending metrics
    score: decimal('score', { precision: 10, scale: 2 }).default('0'),
    newMembersToday: integer('new_members_today').default(0),
    postsToday: integer('posts_today').default(0),
    engagementToday: integer('engagement_today').default(0),
    
    // Ranking
    rank: integer('rank').default(0),
    
    // Timing
    calculatedAt: timestamp('calculated_at').defaultNow(),
    expiresAt: timestamp('expires_at'),
  },
  (table) => ({
    groupIdx: index('trending_group_id_idx').on(table.groupId),
    scoreIdx: index('trending_score_idx').on(table.score),
    rankIdx: index('trending_rank_idx').on(table.rank),
  })
);

// ============================================================================
// GROUP MODERATION & MANAGEMENT
// ============================================================================

/**
 * Group Moderation Logs - For audit trail
 */
export const groupModerationLogs = pgTable(
  'group_moderation_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    moderatorId: uuid('moderator_id').notNull(),
    
    // Action
    action: varchar('action', { length: 100 }).notNull(), // remove_post, ban_member, approve_request, etc
    targetType: varchar('target_type', { length: 50 }), // post, member, comment
    targetId: uuid('target_id'),
    
    // Details
    reason: text('reason'),
    notes: text('notes'),
    
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    groupIdx: index('moderation_group_id_idx').on(table.groupId),
    moderatorIdx: index('moderation_moderator_id_idx').on(table.moderatorId),
    actionIdx: index('moderation_action_idx').on(table.action),
  })
);

/**
 * Banned Members - Track banned users
 */
export const bannedMembers = pgTable(
  'banned_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    userId: uuid('user_id').notNull(),
    
    // Ban details
    reason: text('reason'),
    bannedBy: uuid('banned_by').notNull(),
    
    // Timing
    bannedAt: timestamp('banned_at').defaultNow(),
    unbanAt: timestamp('unban_at'), // Temporary ban
    
    unique_group_user_ban: unique('unique_group_user_ban').on(table.groupId, table.userId),
  },
  (table) => ({
    groupIdx: index('ban_group_id_idx').on(table.groupId),
    userIdx: index('ban_user_id_idx').on(table.userId),
  })
);

// ============================================================================
// FUTURE: BUSINESS & MONETIZATION TABLES
// ============================================================================

/**
 * Business Group Settings - For seller/business groups
 */
export const businessGroupSettings = pgTable(
  'business_group_settings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull().unique(),
    
    // Business info
    businessName: varchar('business_name', { length: 255 }),
    businessType: varchar('business_type', { length: 100 }), // seller, brand, service, etc
    businessUrl: text('business_url'),
    
    // Monetization
    isPaid: boolean('is_paid').default(false),
    subscriptionPrice: decimal('subscription_price', { precision: 10, scale: 2 }),
    subscriptionBillingCycle: varchar('subscription_billing_cycle', { length: 50 }), // monthly, yearly
    
    // Features
    canLiveSell: boolean('can_live_sell').default(false),
    canSellProducts: boolean('can_sell_products').default(false),
    canCreateEvents: boolean('can_create_events').default(false),
    
    // Analytics
    totalRevenue: decimal('total_revenue', { precision: 12, scale: 2 }).default('0'),
    activeSubscribers: integer('active_subscribers').default(0),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    groupIdx: index('business_group_id_idx').on(table.groupId),
    paidIdx: index('business_paid_idx').on(table.isPaid),
  })
);

/**
 * Group Subscriptions - For paid group memberships
 */
export const groupSubscriptions = pgTable(
  'group_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    userId: uuid('user_id').notNull(),
    
    // Subscription details
    status: varchar('status', { length: 50 }).default('active'), // active, cancelled, expired
    tier: varchar('tier', { length: 50 }).default('basic'), // basic, premium, vip
    
    // Billing
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    billingCycle: varchar('billing_cycle', { length: 50 }), // monthly, yearly
    
    // Dates
    startDate: timestamp('start_date').defaultNow(),
    renewalDate: timestamp('renewal_date'),
    cancelledAt: timestamp('cancelled_at'),
    
    unique_group_user_sub: unique('unique_group_user_sub').on(table.groupId, table.userId),
  },
  (table) => ({
    groupIdx: index('subscription_group_id_idx').on(table.groupId),
    userIdx: index('subscription_user_id_idx').on(table.userId),
    statusIdx: index('subscription_status_idx').on(table.status),
  })
);

// ============================================================================
// RELATIONS
// ============================================================================

export const groupRelations = relations(groups, ({ many, one }) => ({
  members: many(groupMembers),
  joinRequests: many(groupJoinRequests),
  invites: many(groupInvites),
  posts: many(groupPosts),
  announcements: many(groupAnnouncements),
  recommendations: many(groupRecommendations),
  trending: many(trendingGroups),
  moderationLogs: many(groupModerationLogs),
  bannedMembers: many(bannedMembers),
  businessSettings: one(businessGroupSettings),
  subscriptions: many(groupSubscriptions),
}));

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  group: one(groups, {
    fields: [groupMembers.groupId],
    references: [groups.id],
  }),
}));

export const groupPostsRelations = relations(groupPosts, ({ many, one }) => ({
  group: one(groups, {
    fields: [groupPosts.groupId],
    references: [groups.id],
  }),
  comments: many(groupPostComments),
  engagement: many(groupPostEngagement),
}));

export const groupPostCommentsRelations = relations(groupPostComments, ({ one, many }) => ({
  post: one(groupPosts, {
    fields: [groupPostComments.postId],
    references: [groupPosts.id],
  }),
  replies: many(groupPostComments, {
    relationName: 'replies',
  }),
  parent: one(groupPostComments, {
    fields: [groupPostComments.parentCommentId],
    references: [groupPostComments.id],
    relationName: 'replies',
  }),
}));
