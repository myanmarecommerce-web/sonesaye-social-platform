import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  varchar,
  uniqueIndex,
  index,
  jsonb,
  pgEnum,
  decimal,
  serial,
  foreignKey,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// ENUMS
// ============================================================================

export const postTypeEnum = pgEnum('post_type', [
  'text',
  'image',
  'video',
  'carousel',
  'link',
  'poll',
  'story',
]);

export const engagementTypeEnum = pgEnum('engagement_type', [
  'like',
  'comment',
  'share',
  'save',
  'view',
  'click',
]);

export const feedTypeEnum = pgEnum('feed_type', [
  'following',
  'for_you',
  'trending',
  'explore',
]);

// ============================================================================
// POSTS TABLE
// ============================================================================

export const posts = pgTable(
  'posts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    content: text('content'),
    postType: postTypeEnum('post_type').default('text').notNull(),
    
    // Media
    mediaUrls: jsonb('media_urls'), // Array of {url, type, duration}
    thumbnail: text('thumbnail'),
    
    // Metadata
    title: varchar('title', { length: 255 }),
    description: text('description'),
    hashtags: jsonb('hashtags'), // Array of strings
    mentions: jsonb('mentions'), // Array of user IDs
    location: jsonb('location'), // {lat, lng, name}
    
    // Engagement Counts
    likeCount: integer('like_count').default(0),
    commentCount: integer('comment_count').default(0),
    shareCount: integer('share_count').default(0),
    saveCount: integer('save_count').default(0),
    viewCount: integer('view_count').default(0),
    
    // Scoring
    engagementScore: decimal('engagement_score', { precision: 10, scale: 4 }).default('0'),
    trendingScore: decimal('trending_score', { precision: 10, scale: 4 }).default('0'),
    relevanceScore: decimal('relevance_score', { precision: 10, scale: 4 }).default('0'),
    
    // Status
    isPublished: boolean('is_published').default(true),
    isDeleted: boolean('is_deleted').default(false),
    isDraft: boolean('is_draft').default(false),
    isPinned: boolean('is_pinned').default(false),
    
    // Visibility
    visibility: varchar('visibility', { length: 20 }).default('public'), // public, friends, private
    allowComments: boolean('allow_comments').default(true),
    allowShares: boolean('allow_shares').default(true),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    publishedAt: timestamp('published_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    userIdIdx: index('idx_posts_user_id').on(table.userId),
    createdAtIdx: index('idx_posts_created_at').on(table.createdAt),
    engagementScoreIdx: index('idx_posts_engagement_score').on(table.engagementScore),
    trendingScoreIdx: index('idx_posts_trending_score').on(table.trendingScore),
    isPublishedIdx: index('idx_posts_is_published').on(table.isPublished),
    isDeletedIdx: index('idx_posts_is_deleted').on(table.isDeleted),
    postTypeIdx: index('idx_posts_post_type').on(table.postType),
  }),
);

// ============================================================================
// ENGAGEMENT TABLE (Likes, Comments, Shares, Saves)
// ============================================================================

export const engagements = pgTable(
  'engagements',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    postId: text('post_id').notNull(),
    engagementType: engagementTypeEnum('engagement_type').notNull(),
    
    // For comments
    commentText: text('comment_text'),
    parentCommentId: text('parent_comment_id'), // For nested comments
    
    // Metadata
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    userIdIdx: index('idx_engagements_user_id').on(table.userId),
    postIdIdx: index('idx_engagements_post_id').on(table.postId),
    engagementTypeIdx: index('idx_engagements_engagement_type').on(table.engagementType),
    createdAtIdx: index('idx_engagements_created_at').on(table.createdAt),
    userPostIdx: index('idx_engagements_user_post').on(table.userId, table.postId),
    uniqueEngagement: uniqueIndex('idx_engagements_unique').on(
      table.userId,
      table.postId,
      table.engagementType,
    ),
  }),
);

// ============================================================================
// FEED TABLE (User Feed Cache)
// ============================================================================

export const feeds = pgTable(
  'feeds',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    postId: text('post_id').notNull(),
    feedType: feedTypeEnum('feed_type').notNull(),
    
    // Ranking
    rank: integer('rank'),
    score: decimal('score', { precision: 10, scale: 4 }),
    
    // Metadata
    reason: varchar('reason', { length: 255 }), // why post is in feed
    isViewed: boolean('is_viewed').default(false),
    viewedAt: timestamp('viewed_at'),
    
    // Timestamps
    addedAt: timestamp('added_at').defaultNow().notNull(),
    expiresAt: timestamp('expires_at'), // For cache expiration
  },
  (table) => ({
    userIdIdx: index('idx_feeds_user_id').on(table.userId),
    postIdIdx: index('idx_feeds_post_id').on(table.postId),
    feedTypeIdx: index('idx_feeds_feed_type').on(table.feedType),
    userFeedTypeIdx: index('idx_feeds_user_feed_type').on(table.userId, table.feedType),
    scoreIdx: index('idx_feeds_score').on(table.score),
    isViewedIdx: index('idx_feeds_is_viewed').on(table.isViewed),
  }),
);

// ============================================================================
// USER PREFERENCES TABLE
// ============================================================================

export const userPreferences = pgTable(
  'user_preferences',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().unique(),
    
    // Feed preferences
    preferredPostTypes: jsonb('preferred_post_types'), // Array of post types
    blockedUsers: jsonb('blocked_users'), // Array of user IDs
    mutedUsers: jsonb('muted_users'), // Array of user IDs
    blockedHashtags: jsonb('blocked_hashtags'), // Array of hashtags
    
    // Algorithm preferences
    prioritizeFollowing: boolean('prioritize_following').default(true),
    enableForYou: boolean('enable_for_you').default(true),
    enableTrending: boolean('enable_trending').default(true),
    
    // Content preferences
    showAdultContent: boolean('show_adult_content').default(false),
    showViolentContent: boolean('show_violent_content').default(false),
    language: varchar('language', { length: 10 }).default('en'),
    
    // Engagement tracking
    trackEngagement: boolean('track_engagement').default(true),
    allowRecommendations: boolean('allow_recommendations').default(true),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: uniqueIndex('idx_user_preferences_user_id').on(table.userId),
  }),
);

// ============================================================================
// TRENDING POSTS TABLE
// ============================================================================

export const trendingPosts = pgTable(
  'trending_posts',
  {
    id: text('id').primaryKey(),
    postId: text('post_id').notNull(),
    
    // Trending metrics
    trendingScore: decimal('trending_score', { precision: 10, scale: 4 }).notNull(),
    velocityScore: decimal('velocity_score', { precision: 10, scale: 4 }), // Rate of engagement
    burstScore: decimal('burst_score', { precision: 10, scale: 4 }), // Sudden spike
    
    // Category
    category: varchar('category', { length: 100 }),
    region: varchar('region', { length: 100 }),
    
    // Rankings
    globalRank: integer('global_rank'),
    categoryRank: integer('category_rank'),
    regionRank: integer('region_rank'),
    
    // Timestamps
    trendingStartedAt: timestamp('trending_started_at').defaultNow(),
    trendingEndedAt: timestamp('trending_ended_at'),
    calculatedAt: timestamp('calculated_at').defaultNow(),
  },
  (table) => ({
    postIdIdx: index('idx_trending_posts_post_id').on(table.postId),
    trendingScoreIdx: index('idx_trending_posts_trending_score').on(table.trendingScore),
    globalRankIdx: index('idx_trending_posts_global_rank').on(table.globalRank),
    categoryIdx: index('idx_trending_posts_category').on(table.category),
    regionIdx: index('idx_trending_posts_region').on(table.region),
  }),
);

// ============================================================================
// FEED ANALYTICS TABLE
// ============================================================================

export const feedAnalytics = pgTable(
  'feed_analytics',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    postId: text('post_id').notNull(),
    
    // Interaction metrics
    impressions: integer('impressions').default(0),
    clicks: integer('clicks').default(0),
    engagements: integer('engagements').default(0),
    shares: integer('shares').default(0),
    saves: integer('saves').default(0),
    
    // Time metrics
    timeSpent: integer('time_spent').default(0), // milliseconds
    scrollDepth: decimal('scroll_depth', { precision: 5, scale: 2 }), // percentage
    
    // Conversion
    conversions: integer('conversions').default(0),
    
    // Timestamps
    date: timestamp('date').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_feed_analytics_user_id').on(table.userId),
    postIdIdx: index('idx_feed_analytics_post_id').on(table.postId),
    dateIdx: index('idx_feed_analytics_date').on(table.date),
  }),
);

// ============================================================================
// HASHTAG TABLE
// ============================================================================

export const hashtags = pgTable(
  'hashtags',
  {
    id: text('id').primaryKey(),
    name: varchar('name', { length: 255 }).unique().notNull(),
    
    // Metrics
    postCount: integer('post_count').default(0),
    trendingScore: decimal('trending_score', { precision: 10, scale: 4 }).default('0'),
    
    // Metadata
    description: text('description'),
    category: varchar('category', { length: 100 }),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    nameIdx: uniqueIndex('idx_hashtags_name').on(table.name),
    trendingScoreIdx: index('idx_hashtags_trending_score').on(table.trendingScore),
    postCountIdx: index('idx_hashtags_post_count').on(table.postCount),
  }),
);

// ============================================================================
// POST-HASHTAG JUNCTION TABLE
// ============================================================================

export const postHashtags = pgTable(
  'post_hashtags',
  {
    postId: text('post_id').notNull(),
    hashtagId: text('hashtag_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    postIdIdx: index('idx_post_hashtags_post_id').on(table.postId),
    hashtagIdIdx: index('idx_post_hashtags_hashtag_id').on(table.hashtagId),
    pk: primaryKey({ columns: [table.postId, table.hashtagId] }),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const postsRelations = relations(posts, ({ many }) => ({
  engagements: many(engagements),
  feeds: many(feeds),
  analytics: many(feedAnalytics),
  trendingPosts: many(trendingPosts),
  postHashtags: many(postHashtags),
}));

export const engagementsRelations = relations(engagements, ({ one }) => ({
  post: one(posts, {
    fields: [engagements.postId],
    references: [posts.id],
  }),
}));

export const feedsRelations = relations(feeds, ({ one }) => ({
  post: one(posts, {
    fields: [feeds.postId],
    references: [posts.id],
  }),
}));

export const trendingPostsRelations = relations(trendingPosts, ({ one }) => ({
  post: one(posts, {
    fields: [trendingPosts.postId],
    references: [posts.id],
  }),
}));

export const feedAnalyticsRelations = relations(feedAnalytics, ({ one }) => ({
  post: one(posts, {
    fields: [feedAnalytics.postId],
    references: [posts.id],
  }),
}));

export const postHashtagsRelations = relations(postHashtags, ({ one }) => ({
  post: one(posts, {
    fields: [postHashtags.postId],
    references: [posts.id],
  }),
  hashtag: one(hashtags, {
    fields: [postHashtags.hashtagId],
    references: [hashtags.id],
  }),
}));

export const hashtagsRelations = relations(hashtags, ({ many }) => ({
  postHashtags: many(postHashtags),
}));
