import {
  pgTable,
  uuid,
  text,
  timestamp,
  varchar,
  jsonb,
  integer,
  boolean,
  decimal,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// Enums
export const searchContentTypeEnum = pgEnum('search_content_type', [
  'post',
  'product',
  'group',
  'page',
  'video',
  'live_shopping',
  'creator_content',
  'arts_culture',
]);

export const searchQueryTypeEnum = pgEnum('search_query_type', [
  'keyword',
  'semantic',
  'hybrid',
  'suggestion',
]);

// Search Index - Main search documents
export const searchIndex = pgTable(
  'search_index',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentType: searchContentTypeEnum('content_type').notNull(),
    contentId: uuid('content_id').notNull(),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    content: text('content'),
    keywords: text('keywords'), // Comma-separated keywords
    embedding: text('embedding'), // Vector embedding as JSON string
    embeddingModel: varchar('embedding_model', { length: 50 }).default('text-embedding-3-small'),
    metadata: jsonb('metadata'),
    popularity: integer('popularity').default(0),
    engagement: integer('engagement').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    indexedAt: timestamp('indexed_at').defaultNow(),
  },
  (table) => ({
    contentTypeIdx: index('idx_search_index_content_type').on(table.contentType),
    contentIdIdx: index('idx_search_index_content_id').on(table.contentId),
    titleIdx: index('idx_search_index_title').on(table.title),
    popularityIdx: index('idx_search_index_popularity').on(table.popularity),
    engagementIdx: index('idx_search_index_engagement').on(table.engagement),
    contentTypeIdIdx: uniqueIndex('idx_search_index_content_type_id').on(table.contentType, table.contentId),
  })
);

// Search Categories - Organize search results
export const searchCategories = pgTable(
  'search_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    slug: varchar('slug', { length: 100 }).notNull().unique(),
    description: text('description'),
    icon: text('icon'),
    order: integer('order').default(0),
    active: boolean('active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    nameIdx: index('idx_search_category_name').on(table.name),
    slugIdx: index('idx_search_category_slug').on(table.slug),
  })
);

// Search Queries - Track user searches
export const searchQueries = pgTable(
  'search_queries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id'),
    query: text('query').notNull(),
    queryType: searchQueryTypeEnum('query_type').default('keyword'),
    resultsCount: integer('results_count').default(0),
    responseTime: integer('response_time'), // milliseconds
    clickedResultId: uuid('clicked_result_id'),
    clickedPosition: integer('clicked_position'),
    successful: boolean('successful').default(true),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_search_queries_user_id').on(table.userId),
    queryIdx: index('idx_search_queries_text').on(table.query),
    createdAtIdx: index('idx_search_queries_created_at').on(table.createdAt),
  })
);

// Search Rankings - Store ranking scores for results
export const searchRankings = pgTable(
  'search_rankings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    queryId: uuid('query_id').notNull(),
    indexId: uuid('index_id').notNull(),
    rank: integer('rank').notNull(),
    relevanceScore: decimal('relevance_score', { precision: 5, scale: 3 }),
    engagementScore: decimal('engagement_score', { precision: 5, scale: 3 }),
    recencyScore: decimal('recency_score', { precision: 5, scale: 3 }),
    popularityScore: decimal('popularity_score', { precision: 5, scale: 3 }),
    personalizationScore: decimal('personalization_score', { precision: 5, scale: 3 }),
    totalScore: decimal('total_score', { precision: 5, scale: 3 }),
    clicked: boolean('clicked').default(false),
    clickedAt: timestamp('clicked_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    queryIdIdx: index('idx_search_rankings_query_id').on(table.queryId),
    indexIdIdx: index('idx_search_rankings_index_id').on(table.indexId),
    rankIdx: index('idx_search_rankings_rank_pos').on(table.rank),
    totalScoreIdx: index('idx_search_rankings_total_score').on(table.totalScore),
  })
);

// Search History - User search history
export const searchHistory = pgTable(
  'search_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    query: text('query').notNull(),
    resultsCount: integer('results_count').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_search_history_user_id').on(table.userId),
    queryIdx: index('idx_search_history_text').on(table.query),
    createdAtIdx: index('idx_search_history_created_at').on(table.createdAt),
  })
);

// Search Suggestions - Autocomplete suggestions
export const searchSuggestions = pgTable(
  'search_suggestions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    query: varchar('query', { length: 255 }).notNull().unique(),
    frequency: integer('frequency').default(1),
    category: varchar('category', { length: 50 }),
    trending: boolean('trending').default(false),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    queryIdx: uniqueIndex('idx_search_suggestions_query').on(table.query),
    frequencyIdx: index('idx_search_suggestions_frequency').on(table.frequency),
    trendingIdx: index('idx_search_suggestions_trending').on(table.trending),
  })
);

// Search Analytics - Aggregate analytics
export const searchAnalytics = pgTable(
  'search_analytics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    date: timestamp('date').notNull(),
    totalQueries: integer('total_queries').default(0),
    uniqueUsers: integer('unique_users').default(0),
    averageResultsPerQuery: decimal('average_results_per_query', { precision: 5, scale: 2 }),
    averageResponseTime: decimal('average_response_time', { precision: 8, scale: 2 }),
    clickThroughRate: decimal('click_through_rate', { precision: 5, scale: 2 }),
    topQueries: jsonb('top_queries'),
    topResults: jsonb('top_results'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    dateIdx: index('idx_search_analytics_date').on(table.date),
  })
);

// Search Cache - Cache search results
export const searchCache = pgTable(
  'search_cache',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    queryHash: varchar('query_hash', { length: 255 }).notNull().unique(),
    query: text('query').notNull(),
    results: jsonb('results').notNull(),
    summary: text('summary'),
    recommendations: jsonb('recommendations'),
    expiresAt: timestamp('expires_at').notNull(),
    hitCount: integer('hit_count').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    queryHashIdx: uniqueIndex('idx_search_cache_query_hash').on(table.queryHash),
    expiresAtIdx: index('idx_search_cache_expires_at').on(table.expiresAt),
    hitCountIdx: index('idx_search_cache_hit_count').on(table.hitCount),
  })
);

// Search Filters - Saved search filters
export const searchFilters = pgTable(
  'search_filters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    query: text('query').notNull(),
    filters: jsonb('filters'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_search_filters_user').on(table.userId),
  })
);

// Search Indexing Jobs - Track indexing operations
export const searchIndexingJobs = pgTable(
  'search_indexing_jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    jobType: varchar('job_type', { length: 50 }).notNull(), // 'full', 'incremental', 're-index'
    contentType: searchContentTypeEnum('content_type'),
    status: varchar('status', { length: 50 }).default('pending'), // 'pending', 'running', 'completed', 'failed'
    totalItems: integer('total_items').default(0),
    processedItems: integer('processed_items').default(0),
    failedItems: integer('failed_items').default(0),
    errorMessage: text('error_message'),
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    jobTypeIdx: index('idx_indexing_job_type').on(table.jobType),
    statusIdx: index('idx_indexing_job_status').on(table.status),
    contentTypeIdx: index('idx_indexing_job_content_type').on(table.contentType),
  })
);

// Search Ranking Models - Store ranking model versions
export const searchRankingModels = pgTable(
  'search_ranking_models',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    version: integer('version').notNull(),
    description: text('description'),
    weights: jsonb('weights'), // Ranking signal weights
    active: boolean('active').default(false),
    accuracy: decimal('accuracy', { precision: 5, scale: 2 }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    nameIdx: index('idx_ranking_model_name').on(table.name),
    activeIdx: index('idx_ranking_model_active').on(table.active),
  })
);

// Search Feedback - User feedback on search results
export const searchFeedback = pgTable(
  'search_feedback',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    queryId: uuid('query_id').notNull(),
    userId: uuid('user_id'),
    resultId: uuid('result_id').notNull(),
    rating: integer('rating'), // 1-5 stars
    relevant: boolean('relevant'),
    comment: text('comment'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    queryIdIdx: index('idx_search_feedback_query_id').on(table.queryId),
    userIdIdx: index('idx_search_feedback_user_id').on(table.userId),
    resultIdIdx: index('idx_search_feedback_result_id').on(table.resultId),
  })
);

export type SearchIndex = typeof searchIndex.$inferSelect;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type SearchRanking = typeof searchRankings.$inferSelect;
export type SearchAnalytics = typeof searchAnalytics.$inferSelect;
export type SearchFeedback = typeof searchFeedback.$inferSelect;
