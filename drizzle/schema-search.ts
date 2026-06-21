/**
 * Search Schema
 * 
 * Persistent storage for search indexes, history, and metadata
 * Part of Phase 4B Database Persistence Implementation
 */

import {
  pgTable,
  text,
  timestamp,
  integer,
  varchar,
  index,
  jsonb,
  pgEnum,
  decimal,
  boolean,
} from 'drizzle-orm/pg-core';
import { relations, InferSelectModel } from 'drizzle-orm';

// ============================================================================
// ENUMS
// ============================================================================

export const searchContentTypeEnum = pgEnum('search_content_type', [
  'post',
  'marketplace',
  'page',
  'group',
  'video',
  'news',
  'arts',
]);

export const searchVisibilityEnum = pgEnum('search_visibility', [
  'public',
  'private',
  'friends',
  'group',
]);

// ============================================================================
// SEARCH INDEX TABLE
// ============================================================================

/**
 * Stores indexed documents for full-text search
 * Mirrors the in-memory search index with persistent storage
 */
export const searchIndexes = pgTable(
  'search_indexes',
  {
    id: text('id').primaryKey(), // Format: {type}:{documentId}
    documentId: text('document_id').notNull(),
    contentType: searchContentTypeEnum('content_type').notNull(),
    
    // Content fields
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    content: text('content'),
    
    // Metadata
    authorId: text('author_id'),
    visibility: searchVisibilityEnum('visibility').default('public'),
    tags: jsonb('tags').default([]), // Array of strings
    
    // Engagement metrics
    views: integer('views').default(0),
    likes: integer('likes').default(0),
    comments: integer('comments').default(0),
    shares: integer('shares').default(0),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    indexedAt: timestamp('indexed_at').defaultNow().notNull(),
    
    // Soft delete
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    documentIdIdx: index('idx_search_indexes_document_id').on(table.documentId),
    contentTypeIdx: index('idx_search_indexes_content_type').on(table.contentType),
    authorIdIdx: index('idx_search_indexes_author_id').on(table.authorId),
    visibilityIdx: index('idx_search_indexes_visibility').on(table.visibility),
    createdAtIdx: index('idx_search_indexes_created_at').on(table.createdAt),
    updatedAtIdx: index('idx_search_indexes_updated_at').on(table.updatedAt),
    tagsIdx: index('idx_search_indexes_tags').on(table.tags),
  }),
);

export type SearchIndex = InferSelectModel<typeof searchIndexes>;

// ============================================================================
// SEARCH HISTORY TABLE
// ============================================================================

/**
 * Stores user search queries for analytics and suggestions
 */
export const searchHistory = pgTable(
  'search_history',
  {
    id: text('id').primaryKey(),
    
    // User and query
    userId: text('user_id'),
    query: varchar('query', { length: 500 }).notNull(),
    
    // Search context
    contentType: searchContentTypeEnum('content_type'),
    resultCount: integer('result_count').default(0),
    
    // Search metadata
    sortBy: varchar('sort_by', { length: 50 }).default('relevance'),
    executionTimeMs: integer('execution_time_ms').default(0),
    
    // Engagement
    resultClicked: boolean('result_clicked').default(false),
    clickedResultId: text('clicked_result_id'),
    clickPosition: integer('click_position'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_search_history_user_id').on(table.userId),
    queryIdx: index('idx_search_history_query').on(table.query),
    contentTypeIdx: index('idx_search_history_content_type').on(table.contentType),
    createdAtIdx: index('idx_search_history_created_at').on(table.createdAt),
  }),
);

export type SearchHistory = InferSelectModel<typeof searchHistory>;

// ============================================================================
// SEARCH RANKING METADATA TABLE
// ============================================================================

/**
 * Stores ranking factors and scores for search results
 * Used for ranking optimization and analytics
 */
export const searchRankingMetadata = pgTable(
  'search_ranking_metadata',
  {
    id: text('id').primaryKey(),
    
    // Reference to indexed document
    searchIndexId: text('search_index_id').notNull(),
    
    // Ranking factors (0-1 scale)
    relevanceScore: decimal('relevance_score', { precision: 5, scale: 4 }).default('0.0000'),
    recencyScore: decimal('recency_score', { precision: 5, scale: 4 }).default('0.0000'),
    popularityScore: decimal('popularity_score', { precision: 5, scale: 4 }).default('0.0000'),
    qualityScore: decimal('quality_score', { precision: 5, scale: 4 }).default('0.0000'),
    permissionScore: decimal('permission_score', { precision: 5, scale: 4 }).default('1.0000'),
    
    // Final score (0-100 scale)
    finalScore: decimal('final_score', { precision: 6, scale: 2 }).default('0.00'),
    
    // Ranking configuration used
    rankingConfig: jsonb('ranking_config').default({}),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    searchIndexIdIdx: index('idx_search_ranking_metadata_search_index_id').on(table.searchIndexId),
    finalScoreIdx: index('idx_search_ranking_metadata_final_score').on(table.finalScore),
    createdAtIdx: index('idx_search_ranking_metadata_created_at').on(table.createdAt),
  }),
);

export type SearchRankingMetadata = InferSelectModel<typeof searchRankingMetadata>;

// ============================================================================
// TRENDING SEARCHES TABLE
// ============================================================================

/**
 * Stores trending search queries aggregated by time window
 * Used for trending suggestions and analytics
 */
export const trendingSearches = pgTable(
  'trending_searches',
  {
    id: text('id').primaryKey(),
    
    // Query and metrics
    query: varchar('query', { length: 500 }).notNull(),
    searchCount: integer('search_count').default(1),
    uniqueUsers: integer('unique_users').default(1),
    
    // Time window
    timeWindow: varchar('time_window', { length: 20 }).notNull(), // '1h', '24h', '7d', '30d'
    
    // Trending score (higher = more trending)
    trendingScore: decimal('trending_score', { precision: 10, scale: 2 }).default('0.00'),
    
    // Trend direction
    trendDirection: varchar('trend_direction', { length: 20 }).default('stable'), // 'rising', 'stable', 'falling'
    previousScore: decimal('previous_score', { precision: 10, scale: 2 }).default('0.00'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    windowStartAt: timestamp('window_start_at').notNull(),
    windowEndAt: timestamp('window_end_at').notNull(),
  },
  (table) => ({
    queryIdx: index('idx_trending_searches_query').on(table.query),
    timeWindowIdx: index('idx_trending_searches_time_window').on(table.timeWindow),
    trendingScoreIdx: index('idx_trending_searches_trending_score').on(table.trendingScore),
    createdAtIdx: index('idx_trending_searches_created_at').on(table.createdAt),
    windowStartAtIdx: index('idx_trending_searches_window_start_at').on(table.windowStartAt),
  }),
);

export type TrendingSearch = InferSelectModel<typeof trendingSearches>;

// ============================================================================
// SEARCH SUGGESTIONS TABLE
// ============================================================================

/**
 * Stores pre-computed search suggestions
 * Used for autocomplete and query suggestions
 */
export const searchSuggestions = pgTable(
  'search_suggestions',
  {
    id: text('id').primaryKey(),
    
    // Suggestion data
    prefix: varchar('prefix', { length: 100 }).notNull(),
    suggestion: varchar('suggestion', { length: 500 }).notNull(),
    
    // Metrics
    frequency: integer('frequency').default(1),
    confidence: decimal('confidence', { precision: 5, scale: 4 }).default('0.0000'),
    
    // Type
    suggestionType: varchar('suggestion_type', { length: 50 }).default('query'), // 'query', 'tag', 'user', 'content'
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    prefixIdx: index('idx_search_suggestions_prefix').on(table.prefix),
    suggestionIdx: index('idx_search_suggestions_suggestion').on(table.suggestion),
    frequencyIdx: index('idx_search_suggestions_frequency').on(table.frequency),
    createdAtIdx: index('idx_search_suggestions_created_at').on(table.createdAt),
  }),
);

export type SearchSuggestion = InferSelectModel<typeof searchSuggestions>;

// ============================================================================
// SEARCH CACHE TABLE
// ============================================================================

/**
 * Stores cached search results for frequently used queries
 * Reduces database load and improves response times
 */
export const searchCache = pgTable(
  'search_cache',
  {
    id: text('id').primaryKey(),
    
    // Cache key (hash of query + filters)
    cacheKey: varchar('cache_key', { length: 255 }).notNull().unique(),
    
    // Cached data
    query: varchar('query', { length: 500 }).notNull(),
    contentType: searchContentTypeEnum('content_type'),
    results: jsonb('results').notNull(), // Cached search results
    
    // Cache metadata
    hitCount: integer('hit_count').default(0),
    size: integer('size').default(0), // Size in bytes
    
    // TTL
    expiresAt: timestamp('expires_at').notNull(),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    cacheKeyIdx: index('idx_search_cache_cache_key').on(table.cacheKey),
    expiresAtIdx: index('idx_search_cache_expires_at').on(table.expiresAt),
    createdAtIdx: index('idx_search_cache_created_at').on(table.createdAt),
  }),
);

export type SearchCache = InferSelectModel<typeof searchCache>;

// ============================================================================
// SEARCH ANALYTICS TABLE
// ============================================================================

/**
 * Stores aggregated search analytics for monitoring and optimization
 */
export const searchAnalytics = pgTable(
  'search_analytics',
  {
    id: text('id').primaryKey(),
    
    // Time period
    date: timestamp('date').notNull(),
    
    // Metrics
    totalSearches: integer('total_searches').default(0),
    uniqueUsers: integer('unique_users').default(0),
    averageResultCount: decimal('average_result_count', { precision: 10, scale: 2 }).default('0.00'),
    averageResponseTimeMs: decimal('average_response_time_ms', { precision: 10, scale: 2 }).default('0.00'),
    
    // Content distribution
    postSearches: integer('post_searches').default(0),
    marketplaceSearches: integer('marketplace_searches').default(0),
    pageSearches: integer('page_searches').default(0),
    groupSearches: integer('group_searches').default(0),
    videoSearches: integer('video_searches').default(0),
    newsSearches: integer('news_searches').default(0),
    artsSearches: integer('arts_searches').default(0),
    
    // Performance
    cacheHitRate: decimal('cache_hit_rate', { precision: 5, scale: 4 }).default('0.0000'),
    indexHitRate: decimal('index_hit_rate', { precision: 5, scale: 4 }).default('0.0000'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    dateIdx: index('idx_search_analytics_date').on(table.date),
    createdAtIdx: index('idx_search_analytics_created_at').on(table.createdAt),
  }),
);

export type SearchAnalytics = InferSelectModel<typeof searchAnalytics>;

// ============================================================================
// RELATIONS
// ============================================================================

export const searchIndexesRelations = relations(searchIndexes, ({ one, many }) => ({
  rankingMetadata: many(searchRankingMetadata),
  history: many(searchHistory),
}));

export const searchRankingMetadataRelations = relations(searchRankingMetadata, ({ one }) => ({
  searchIndex: one(searchIndexes, {
    fields: [searchRankingMetadata.searchIndexId],
    references: [searchIndexes.id],
  }),
}));

export const searchHistoryRelations = relations(searchHistory, ({ one }) => ({
  searchIndex: one(searchIndexes, {
    fields: [searchHistory.clickedResultId],
    references: [searchIndexes.documentId],
  }),
}));
