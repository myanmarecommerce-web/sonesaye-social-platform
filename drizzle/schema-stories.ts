import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  uuid,
  primaryKey,
  foreignKey,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './schema';

// Stories table - main story records
export const stories = pgTable(
  'stories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorId: uuid('author_id').notNull(),
    content: text('content'), // Text content if applicable
    mediaUrl: text('media_url'), // S3 URL to image/video
    mediaType: text('media_type').notNull(), // 'image' | 'video'
    mediaDuration: integer('media_duration'), // Duration in seconds for videos
    mediaSize: integer('media_size'), // File size in bytes
    mediaThumbnail: text('media_thumbnail'), // Thumbnail URL
    mediaMetadata: jsonb('media_metadata'), // { width, height, duration, format, etc }
    
    // Story grouping
    storyGroupId: uuid('story_group_id').notNull(), // Groups stories from same user
    orderIndex: integer('order_index').notNull().default(0), // Order within group
    
    // Expiry and lifecycle
    expiresAt: timestamp('expires_at').notNull(), // 24 hours from creation
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'), // Soft delete
    
    // Visibility and sharing
    isPublic: boolean('is_public').notNull().default(true),
    allowSharing: boolean('allow_sharing').notNull().default(true),
    
    // Analytics preparation
    viewCount: integer('view_count').notNull().default(0),
    uniqueViewerCount: integer('unique_viewer_count').notNull().default(0),
    shareCount: integer('share_count').notNull().default(0),
    
    // Location and context
    location: text('location'), // Geographic location if shared
    caption: text('caption'), // Story caption/description
    
    // Metadata
    tags: text('tags').array(), // Array of hashtags
    mentions: uuid('mentions').array(), // Array of mentioned user IDs
  },
  (table) => ({
    authorIdIdx: index('stories_author_id_idx').on(table.authorId),
    storyGroupIdIdx: index('stories_story_group_id_idx').on(table.storyGroupId),
    expiresAtIdx: index('stories_expires_at_idx').on(table.expiresAt),
    createdAtIdx: index('stories_created_at_idx').on(table.createdAt),
    authorFk: foreignKey({
      columns: [table.authorId],
      foreignColumns: [users.id],
    }).onDelete('cascade'),
  })
);

// Story groups - groups stories from same user for carousel
export const storyGroups = pgTable(
  'story_groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    
    // Group metadata
    lastStoryAt: timestamp('last_story_at').notNull().defaultNow(),
    storyCount: integer('story_count').notNull().default(1),
    
    // Viewer tracking
    totalViewers: integer('total_viewers').notNull().default(0),
    
    // Cache
    cachedThumbnail: text('cached_thumbnail'), // Thumbnail of latest story
    
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index('story_groups_user_id_idx').on(table.userId),
    lastStoryAtIdx: index('story_groups_last_story_at_idx').on(table.lastStoryAt),
    userFk: foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
    }).onDelete('cascade'),
  })
);

// Story viewers - track who viewed which stories
export const storyViewers = pgTable(
  'story_viewers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storyId: uuid('story_id').notNull(),
    viewerId: uuid('viewer_id').notNull(),
    
    // Viewing details
    viewedAt: timestamp('viewed_at').notNull().defaultNow(),
    watchDuration: integer('watch_duration'), // Duration watched in seconds
    isCompleteView: boolean('is_complete_view').notNull().default(false),
    
    // Device info
    deviceType: text('device_type'), // 'mobile' | 'tablet' | 'desktop'
    
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    storyIdIdx: index('story_viewers_story_id_idx').on(table.storyId),
    viewerIdIdx: index('story_viewers_viewer_id_idx').on(table.viewerId),
    storyViewerIdx: index('story_viewers_story_viewer_idx').on(table.storyId, table.viewerId),
    storyFk: foreignKey({
      columns: [table.storyId],
      foreignColumns: [stories.id],
    }).onDelete('cascade'),
    viewerFk: foreignKey({
      columns: [table.viewerId],
      foreignColumns: [users.id],
    }).onDelete('cascade'),
  })
);

// Story shares - track story shares
export const storyShares = pgTable(
  'story_shares',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storyId: uuid('story_id').notNull(),
    sharedBy: uuid('shared_by').notNull(),
    
    // Share details
    sharedWith: uuid('shared_with'), // User ID if shared with specific user
    shareType: text('share_type').notNull(), // 'dm' | 'group' | 'public'
    message: text('message'), // Optional message with share
    
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    storyIdIdx: index('story_shares_story_id_idx').on(table.storyId),
    sharedByIdx: index('story_shares_shared_by_idx').on(table.sharedBy),
    storyFk: foreignKey({
      columns: [table.storyId],
      foreignColumns: [stories.id],
    }).onDelete('cascade'),
    sharedByFk: foreignKey({
      columns: [table.sharedBy],
      foreignColumns: [users.id],
    }).onDelete('cascade'),
  })
);

// Story analytics - aggregated analytics for stories
export const storyAnalytics = pgTable(
  'story_analytics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storyGroupId: uuid('story_group_id').notNull(),
    
    // Daily metrics
    date: timestamp('date').notNull(),
    viewCount: integer('view_count').notNull().default(0),
    uniqueViewers: integer('unique_viewers').notNull().default(0),
    shareCount: integer('share_count').notNull().default(0),
    
    // Device breakdown
    mobileViews: integer('mobile_views').notNull().default(0),
    tabletViews: integer('tablet_views').notNull().default(0),
    desktopViews: integer('desktop_views').notNull().default(0),
    
    // Engagement
    avgWatchDuration: integer('avg_watch_duration'), // Seconds
    completeViewPercentage: integer('complete_view_percentage'), // 0-100
    
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    storyGroupIdIdx: index('story_analytics_story_group_id_idx').on(table.storyGroupId),
    dateIdx: index('story_analytics_date_idx').on(table.date),
    storyGroupFk: foreignKey({
      columns: [table.storyGroupId],
      foreignColumns: [storyGroups.id],
    }).onDelete('cascade'),
  })
);

// Story cleanup queue - tracks stories pending cleanup
export const storyCleanupQueue = pgTable(
  'story_cleanup_queue',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storyId: uuid('story_id').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    
    // Cleanup status
    status: text('status').notNull().default('pending'), // 'pending' | 'processing' | 'completed' | 'failed'
    retryCount: integer('retry_count').notNull().default(0),
    lastError: text('last_error'),
    
    // Storage cleanup
    mediaUrl: text('media_url'), // URL to delete
    thumbnailUrl: text('thumbnail_url'), // Thumbnail to delete
    
    createdAt: timestamp('created_at').notNull().defaultNow(),
    processedAt: timestamp('processed_at'),
  },
  (table) => ({
    expiresAtIdx: index('story_cleanup_queue_expires_at_idx').on(table.expiresAt),
    statusIdx: index('story_cleanup_queue_status_idx').on(table.status),
    storyFk: foreignKey({
      columns: [table.storyId],
      foreignColumns: [stories.id],
    }).onDelete('cascade'),
  })
);

// Relations
export const storiesRelations = relations(stories, ({ one, many }) => ({
  author: one(users, {
    fields: [stories.authorId],
    references: [users.id],
  }),
  storyGroup: one(storyGroups, {
    fields: [stories.storyGroupId],
    references: [storyGroups.id],
  }),
  viewers: many(storyViewers),
  shares: many(storyShares),
}));

export const storyGroupsRelations = relations(storyGroups, ({ one, many }) => ({
  user: one(users, {
    fields: [storyGroups.userId],
    references: [users.id],
  }),
  stories: many(stories),
  analytics: many(storyAnalytics),
}));

export const storyViewersRelations = relations(storyViewers, ({ one }) => ({
  story: one(stories, {
    fields: [storyViewers.storyId],
    references: [stories.id],
  }),
  viewer: one(users, {
    fields: [storyViewers.viewerId],
    references: [users.id],
  }),
}));

export const storySharesRelations = relations(storyShares, ({ one }) => ({
  story: one(stories, {
    fields: [storyShares.storyId],
    references: [stories.id],
  }),
  sharedByUser: one(users, {
    fields: [storyShares.sharedBy],
    references: [users.id],
  }),
}));

export const storyAnalyticsRelations = relations(storyAnalytics, ({ one }) => ({
  storyGroup: one(storyGroups, {
    fields: [storyAnalytics.storyGroupId],
    references: [storyGroups.id],
  }),
}));

export const storyCleanupQueueRelations = relations(storyCleanupQueue, ({ one }) => ({
  story: one(stories, {
    fields: [storyCleanupQueue.storyId],
    references: [stories.id],
  }),
}));

// Types
export type Story = typeof stories.$inferSelect;
export type StoryInsert = typeof stories.$inferInsert;
export type StoryGroup = typeof storyGroups.$inferSelect;
export type StoryGroupInsert = typeof storyGroups.$inferInsert;
export type StoryViewer = typeof storyViewers.$inferSelect;
export type StoryViewerInsert = typeof storyViewers.$inferInsert;
export type StoryShare = typeof storyShares.$inferSelect;
export type StoryShareInsert = typeof storyShares.$inferInsert;
export type StoryAnalytic = typeof storyAnalytics.$inferSelect;
export type StoryAnalyticInsert = typeof storyAnalytics.$inferInsert;
export type StoryCleanupQueueItem = typeof storyCleanupQueue.$inferSelect;
export type StoryCleanupQueueItemInsert = typeof storyCleanupQueue.$inferInsert;
