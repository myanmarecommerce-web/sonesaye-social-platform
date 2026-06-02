import {
  pgTable,
  text,
  varchar,
  integer,
  timestamp,
  uuid,
  boolean,
  numeric,
  jsonb,
  index,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// REELS TABLE
// ============================================================================

export const reels = pgTable(
  'reels',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    title: varchar('title', { length: 255 }),
    description: text('description'),
    originalVideoUrl: text('original_video_url'),
    videoUrl: text('video_url').notNull(), // HLS master playlist URL
    thumbnailUrl: text('thumbnail_url'),
    duration: integer('duration').notNull(), // seconds
    width: integer('width'),
    height: integer('height'),
    fileSize: integer('file_size'), // bytes
    mimeType: varchar('mime_type', { length: 50 }),
    
    // Video metadata
    videoCodec: varchar('video_codec', { length: 50 }),
    audioCodec: varchar('audio_codec', { length: 50 }),
    bitrate: integer('bitrate'), // kbps
    fps: numeric('fps'),
    
    // Engagement metrics
    viewCount: integer('view_count').default(0),
    likeCount: integer('like_count').default(0),
    commentCount: integer('comment_count').default(0),
    shareCount: integer('share_count').default(0),
    saveCount: integer('save_count').default(0),
    
    // Status
    status: varchar('status', { length: 50 }).default('processing'), // processing, ready, failed
    processingProgress: integer('processing_progress').default(0), // 0-100
    errorMessage: text('error_message'),
    
    // Visibility
    isPublished: boolean('is_published').default(false),
    isDeleted: boolean('is_deleted').default(false),
    visibility: varchar('visibility', { length: 50 }).default('public'), // public, private, friends
    
    // Metadata
    tags: jsonb('tags'), // ['tag1', 'tag2']
    hashtags: jsonb('hashtags'), // ['#hashtag1', '#hashtag2']
    music: jsonb('music'), // { id, title, artist, url }
    effects: jsonb('effects'), // [{ name, params }]
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    publishedAt: timestamp('published_at'),
  },
  (table) => ({
    userIdIdx: index('idx_reels_user_id').on(table.userId),
    statusIdx: index('idx_reels_status').on(table.status),
    isPublishedIdx: index('idx_reels_is_published').on(table.isPublished),
    createdAtIdx: index('idx_reels_created_at').on(table.createdAt),
    viewCountIdx: index('idx_reels_view_count').on(table.viewCount),
    likeCountIdx: index('idx_reels_like_count').on(table.likeCount),
  }),
);

// ============================================================================
// REEL VARIANTS (HLS Adaptive Streaming)
// ============================================================================

export const reelVariants = pgTable(
  'reel_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reelId: uuid('reel_id').notNull(),
    quality: varchar('quality', { length: 50 }).notNull(), // 360p, 480p, 720p, 1080p
    bitrate: integer('bitrate').notNull(), // kbps
    resolution: varchar('resolution', { length: 50 }).notNull(), // 640x360, 854x480, etc
    playlistUrl: text('playlist_url').notNull(), // HLS playlist URL
    fileSize: integer('file_size'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    reelIdIdx: index('idx_reel_variants_reel_id').on(table.reelId),
    qualityIdx: index('idx_reel_variants_quality').on(table.quality),
  }),
);

// ============================================================================
// REEL COMMENTS
// ============================================================================

export const reelComments = pgTable(
  'reel_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reelId: uuid('reel_id').notNull(),
    userId: uuid('user_id').notNull(),
    parentCommentId: uuid('parent_comment_id'), // For nested comments
    content: text('content').notNull(),
    
    // Engagement
    likeCount: integer('like_count').default(0),
    replyCount: integer('reply_count').default(0),
    
    // Status
    isDeleted: boolean('is_deleted').default(false),
    isPinned: boolean('is_pinned').default(false),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    reelIdIdx: index('idx_reel_comments_reel_id').on(table.reelId),
    userIdIdx: index('idx_reel_comments_user_id').on(table.userId),
    parentCommentIdIdx: index('idx_reel_comments_parent_id').on(table.parentCommentId),
    createdAtIdx: index('idx_reel_comments_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// REEL COMMENT LIKES
// ============================================================================

export const reelCommentLikes = pgTable(
  'reel_comment_likes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    commentId: uuid('comment_id').notNull(),
    userId: uuid('user_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    commentIdIdx: index('idx_reel_comment_likes_comment_id').on(table.commentId),
    userIdIdx: index('idx_reel_comment_likes_user_id').on(table.userId),
    uniqueIdx: index('idx_reel_comment_likes_unique').on(table.commentId, table.userId),
  }),
);

// ============================================================================
// REEL LIKES
// ============================================================================

export const reelLikes = pgTable(
  'reel_likes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reelId: uuid('reel_id').notNull(),
    userId: uuid('user_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    reelIdIdx: index('idx_reel_likes_reel_id').on(table.reelId),
    userIdIdx: index('idx_reel_likes_user_id').on(table.userId),
    uniqueIdx: index('idx_reel_likes_unique').on(table.reelId, table.userId),
  }),
);

// ============================================================================
// REEL SAVES
// ============================================================================

export const reelSaves = pgTable(
  'reel_saves',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reelId: uuid('reel_id').notNull(),
    userId: uuid('user_id').notNull(),
    collectionId: uuid('collection_id'), // Save to collection
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    reelIdIdx: index('idx_reel_saves_reel_id').on(table.reelId),
    userIdIdx: index('idx_reel_saves_user_id').on(table.userId),
    uniqueIdx: index('idx_reel_saves_unique').on(table.reelId, table.userId),
  }),
);

// ============================================================================
// REEL SHARES
// ============================================================================

export const reelShares = pgTable(
  'reel_shares',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reelId: uuid('reel_id').notNull(),
    userId: uuid('user_id').notNull(),
    shareType: varchar('share_type', { length: 50 }).notNull(), // direct_message, story, external
    targetUserId: uuid('target_user_id'), // For direct messages
    externalUrl: text('external_url'), // For external shares
    message: text('message'), // Share message
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    reelIdIdx: index('idx_reel_shares_reel_id').on(table.reelId),
    userIdIdx: index('idx_reel_shares_user_id').on(table.userId),
    createdAtIdx: index('idx_reel_shares_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// REEL VIEWS
// ============================================================================

export const reelViews = pgTable(
  'reel_views',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reelId: uuid('reel_id').notNull(),
    userId: uuid('user_id'), // null for anonymous
    watchDuration: integer('watch_duration').notNull(), // seconds
    completionRate: numeric('completion_rate'), // 0-100%
    quality: varchar('quality', { length: 50 }), // 360p, 480p, etc
    deviceType: varchar('device_type', { length: 50 }), // mobile, tablet, desktop
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    reelIdIdx: index('idx_reel_views_reel_id').on(table.reelId),
    userIdIdx: index('idx_reel_views_user_id').on(table.userId),
    createdAtIdx: index('idx_reel_views_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// VIDEO PROCESSING JOBS
// ============================================================================

export const videoProcessingJobs = pgTable(
  'video_processing_jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reelId: uuid('reel_id').notNull(),
    jobType: varchar('job_type', { length: 50 }).notNull(), // transcode, thumbnail, compress
    status: varchar('status', { length: 50 }).default('pending'), // pending, processing, completed, failed
    priority: integer('priority').default(0),
    progress: integer('progress').default(0), // 0-100
    
    // Job details
    inputPath: text('input_path'),
    outputPath: text('output_path'),
    parameters: jsonb('parameters'), // { quality, bitrate, etc }
    
    // Error handling
    errorMessage: text('error_message'),
    retryCount: integer('retry_count').default(0),
    maxRetries: integer('max_retries').default(3),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
  },
  (table) => ({
    reelIdIdx: index('idx_video_jobs_reel_id').on(table.reelId),
    statusIdx: index('idx_video_jobs_status').on(table.status),
    priorityIdx: index('idx_video_jobs_priority').on(table.priority),
    createdAtIdx: index('idx_video_jobs_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// REEL COLLECTIONS (Save collections)
// ============================================================================

export const reelCollections = pgTable(
  'reel_collections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    isPublic: boolean('is_public').default(false),
    reelCount: integer('reel_count').default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_reel_collections_user_id').on(table.userId),
  }),
);

// ============================================================================
// REEL HASHTAGS
// ============================================================================

export const reelHashtags = pgTable(
  'reel_hashtags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    hashtag: varchar('hashtag', { length: 255 }).notNull().unique(),
    usageCount: integer('usage_count').default(0),
    trendingScore: numeric('trending_score').default('0'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    hashtagIdx: index('idx_reel_hashtags_hashtag').on(table.hashtag),
    usageCountIdx: index('idx_reel_hashtags_usage_count').on(table.usageCount),
    trendingScoreIdx: index('idx_reel_hashtags_trending_score').on(table.trendingScore),
  }),
);

// ============================================================================
// REEL HASHTAG MAPPING
// ============================================================================

export const reelHashtagMappings = pgTable(
  'reel_hashtag_mappings',
  {
    reelId: uuid('reel_id').notNull(),
    hashtagId: uuid('hashtag_id').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.reelId, table.hashtagId] }),
    reelIdIdx: index('idx_reel_hashtag_mappings_reel_id').on(table.reelId),
    hashtagIdIdx: index('idx_reel_hashtag_mappings_hashtag_id').on(table.hashtagId),
  }),
);

// ============================================================================
// REEL MUSIC
// ============================================================================

export const reelMusic = pgTable(
  'reel_music',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: varchar('title', { length: 255 }).notNull(),
    artist: varchar('artist', { length: 255 }).notNull(),
    audioUrl: text('audio_url').notNull(),
    duration: integer('duration').notNull(), // seconds
    usageCount: integer('usage_count').default(0),
    isOriginal: boolean('is_original').default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    titleIdx: index('idx_reel_music_title').on(table.title),
    artistIdx: index('idx_reel_music_artist').on(table.artist),
    usageCountIdx: index('idx_reel_music_usage_count').on(table.usageCount),
  }),
);

// ============================================================================
// REEL EFFECTS
// ============================================================================

export const reelEffects = pgTable(
  'reel_effects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 50 }).notNull(), // filter, transition, animation
    previewUrl: text('preview_url'),
    usageCount: integer('usage_count').default(0),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    nameIdx: index('idx_reel_effects_name').on(table.name),
    categoryIdx: index('idx_reel_effects_category').on(table.category),
    usageCountIdx: index('idx_reel_effects_usage_count').on(table.usageCount),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const reelsRelations = relations(reels, ({ many }) => ({
  variants: many(reelVariants),
  comments: many(reelComments),
  likes: many(reelLikes),
  saves: many(reelSaves),
  shares: many(reelShares),
  views: many(reelViews),
  processingJobs: many(videoProcessingJobs),
  hashtagMappings: many(reelHashtagMappings),
}));

export const reelVariantsRelations = relations(reelVariants, ({ one }) => ({
  reel: one(reels, {
    fields: [reelVariants.reelId],
    references: [reels.id],
  }),
}));

export const reelCommentsRelations = relations(reelComments, ({ one, many }) => ({
  reel: one(reels, {
    fields: [reelComments.reelId],
    references: [reels.id],
  }),
  parentComment: one(reelComments, {
    fields: [reelComments.parentCommentId],
    references: [reelComments.id],
  }),
  likes: many(reelCommentLikes),
}));

export const reelLikesRelations = relations(reelLikes, ({ one }) => ({
  reel: one(reels, {
    fields: [reelLikes.reelId],
    references: [reels.id],
  }),
}));

export const reelSavesRelations = relations(reelSaves, ({ one }) => ({
  reel: one(reels, {
    fields: [reelSaves.reelId],
    references: [reels.id],
  }),
}));

export const reelSharesRelations = relations(reelShares, ({ one }) => ({
  reel: one(reels, {
    fields: [reelShares.reelId],
    references: [reels.id],
  }),
}));

export const reelViewsRelations = relations(reelViews, ({ one }) => ({
  reel: one(reels, {
    fields: [reelViews.reelId],
    references: [reels.id],
  }),
}));

export const videoProcessingJobsRelations = relations(videoProcessingJobs, ({ one }) => ({
  reel: one(reels, {
    fields: [videoProcessingJobs.reelId],
    references: [reels.id],
  }),
}));

export const reelHashtagMappingsRelations = relations(reelHashtagMappings, ({ one }) => ({
  reel: one(reels, {
    fields: [reelHashtagMappings.reelId],
    references: [reels.id],
  }),
  hashtag: one(reelHashtags, {
    fields: [reelHashtagMappings.hashtagId],
    references: [reelHashtags.id],
  }),
}));
