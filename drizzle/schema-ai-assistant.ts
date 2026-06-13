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
  foreignKey,
  uniqueIndex
} from 'drizzle-orm/pg-core';

// Enums
export const aiMessageTypeEnum = pgEnum('ai_message_type', [
  'text',
  'recommendation',
  'product_suggestion',
  'content_discovery',
  'platform_guidance'
]);

export const aiRecommendationTypeEnum = pgEnum('ai_recommendation_type', [
  'product',
  'group',
  'page',
  'post',
  'video',
  'creator',
  'content'
]);

export const aiSearchTypeEnum = pgEnum('ai_search_type', [
  'search',
  'summarize',
  'recommend',
  'compare',
  'explain'
]);

export const aiContentTypeEnum = pgEnum('ai_content_type', [
  'post',
  'product',
  'group',
  'page',
  'video',
  'news',
  'creator_content',
  'arts_culture'
]);

// AI Assistant Account
export const aiAssistantAccounts = pgTable(
  'ai_assistant_accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().unique(),
    name: varchar('name', { length: 255 }).notNull(),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    systemPrompt: text('system_prompt'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_ai_assistant_user').on(table.userId),
  })
);

// AI Assistant Conversations
export const aiAssistantConversations = pgTable(
  'ai_assistant_conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    assistantId: uuid('assistant_id').notNull(),
    title: varchar('title', { length: 255 }),
    context: jsonb('context'),
    lastMessageAt: timestamp('last_message_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_ai_conversations_user').on(table.userId),
    assistantIdIdx: index('idx_ai_conversations_assistant').on(table.assistantId),
    userAssistantIdx: uniqueIndex('idx_ai_conversations_user_assistant').on(table.userId, table.assistantId),
  })
);

// AI Assistant Messages
export const aiAssistantMessages = pgTable(
  'ai_assistant_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id').notNull(),
    senderId: uuid('sender_id').notNull(),
    messageType: aiMessageTypeEnum('message_type').default('text'),
    content: text('content').notNull(),
    metadata: jsonb('metadata'),
    tokens: integer('tokens'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    conversationIdIdx: index('idx_ai_messages_conversation').on(table.conversationId),
    senderIdIdx: index('idx_ai_messages_sender').on(table.senderId),
  })
);

// AI Assistant Knowledge Base
export const aiAssistantKnowledgeBase = pgTable(
  'ai_assistant_knowledge_base',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    category: varchar('category', { length: 100 }).notNull(),
    topic: varchar('topic', { length: 255 }).notNull(),
    content: text('content').notNull(),
    embedding: text('embedding'), // Store as JSON string for PostgreSQL
    embeddingModel: varchar('embedding_model', { length: 50 }).default('text-embedding-3-small'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    categoryIdx: index('idx_ai_knowledge_category').on(table.category),
    topicIdx: index('idx_ai_knowledge_topic').on(table.topic),
  })
);

// AI Assistant Recommendations
export const aiAssistantRecommendations = pgTable(
  'ai_assistant_recommendations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id').notNull(),
    messageId: uuid('message_id'),
    recommendationType: aiRecommendationTypeEnum('recommendation_type').notNull(),
    targetId: uuid('target_id').notNull(),
    targetData: jsonb('target_data'),
    relevanceScore: decimal('relevance_score', { precision: 3, scale: 2 }),
    clicked: boolean('clicked').default(false),
    clickedAt: timestamp('clicked_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    conversationIdIdx: index('idx_ai_recommendations_conversation').on(table.conversationId),
    messageIdIdx: index('idx_ai_recommendations_message').on(table.messageId),
    targetIdIdx: index('idx_ai_recommendations_target').on(table.targetId),
  })
);

// Search Index
export const aiSearchIndex = pgTable(
  'ai_search_index',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentType: aiContentTypeEnum('content_type').notNull(),
    contentId: uuid('content_id').notNull(),
    title: varchar('title', { length: 255 }),
    description: text('description'),
    content: text('content'),
    embedding: text('embedding'), // Store as JSON string
    embeddingModel: varchar('embedding_model', { length: 50 }).default('text-embedding-3-small'),
    metadata: jsonb('metadata'),
    indexedAt: timestamp('indexed_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    contentTypeIdx: index('idx_search_content_type').on(table.contentType),
    contentIdIdx: index('idx_search_content_id').on(table.contentId),
    titleIdx: index('idx_search_title').on(table.title),
  })
);

// Search Queries
export const aiSearchQueries = pgTable(
  'ai_search_queries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id'),
    query: text('query').notNull(),
    queryType: aiSearchTypeEnum('query_type').default('search'),
    resultsCount: integer('results_count'),
    clickedResultId: uuid('clicked_result_id'),
    responseTime: integer('response_time'), // in milliseconds
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_search_queries_user').on(table.userId),
    queryIdx: index('idx_search_queries_query').on(table.query),
  })
);

// Search Rankings
export const aiSearchRankings = pgTable(
  'ai_search_rankings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    queryId: uuid('query_id').notNull(),
    resultId: uuid('result_id').notNull(),
    rank: integer('rank').notNull(),
    relevanceScore: decimal('relevance_score', { precision: 3, scale: 2 }),
    clicked: boolean('clicked').default(false),
    clickedAt: timestamp('clicked_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    queryIdIdx: index('idx_search_rankings_query').on(table.queryId),
    resultIdIdx: index('idx_search_rankings_result').on(table.resultId),
  })
);

// AI Search Results Cache
export const aiSearchResultsCache = pgTable(
  'ai_search_results_cache',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    queryHash: varchar('query_hash', { length: 255 }).notNull().unique(),
    query: text('query').notNull(),
    results: jsonb('results').notNull(),
    summary: text('summary'),
    recommendations: jsonb('recommendations'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    queryHashIdx: index('idx_search_cache_hash').on(table.queryHash),
    expiresAtIdx: index('idx_search_cache_expires').on(table.expiresAt),
  })
);

// AI Marketplace Recommendations
export const aiMarketplaceRecommendations = pgTable(
  'ai_marketplace_recommendations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    productId: uuid('product_id').notNull(),
    recommendationType: varchar('recommendation_type', { length: 50 }).notNull(), // 'similar', 'trending', 'personalized'
    relevanceScore: decimal('relevance_score', { precision: 3, scale: 2 }),
    clicked: boolean('clicked').default(false),
    purchased: boolean('purchased').default(false),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_marketplace_rec_user').on(table.userId),
    productIdIdx: index('idx_marketplace_rec_product').on(table.productId),
  })
);

// AI Admin Monitoring
export const aiAdminMonitoring = pgTable(
  'ai_admin_monitoring',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventType: varchar('event_type', { length: 100 }).notNull(),
    eventData: jsonb('event_data'),
    severity: varchar('severity', { length: 20 }).default('info'), // 'info', 'warning', 'error'
    resolved: boolean('resolved').default(false),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    eventTypeIdx: index('idx_admin_monitoring_event').on(table.eventType),
    severityIdx: index('idx_admin_monitoring_severity').on(table.severity),
  })
);

// AI Usage Analytics
export const aiUsageAnalytics = pgTable(
  'ai_usage_analytics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id'),
    featureType: varchar('feature_type', { length: 100 }).notNull(), // 'assistant', 'search', 'recommendation'
    actionType: varchar('action_type', { length: 100 }).notNull(), // 'message', 'search', 'click'
    tokensUsed: integer('tokens_used'),
    responseTime: integer('response_time'), // in milliseconds
    success: boolean('success').default(true),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_usage_analytics_user').on(table.userId),
    featureTypeIdx: index('idx_usage_analytics_feature').on(table.featureType),
    actionTypeIdx: index('idx_usage_analytics_action').on(table.actionType),
  })
);

// AI Prompt Management
export const aiPromptManagement = pgTable(
  'ai_prompt_management',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull().unique(),
    category: varchar('category', { length: 100 }).notNull(),
    prompt: text('prompt').notNull(),
    version: integer('version').default(1),
    active: boolean('active').default(true),
    parameters: jsonb('parameters'),
    createdBy: uuid('created_by'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    nameIdx: uniqueIndex('idx_prompt_name').on(table.name),
    categoryIdx: index('idx_prompt_category').on(table.category),
    activeIdx: index('idx_prompt_active').on(table.active),
  })
);

export type AIAssistantAccount = typeof aiAssistantAccounts.$inferSelect;
export type AIAssistantConversation = typeof aiAssistantConversations.$inferSelect;
export type AIAssistantMessage = typeof aiAssistantMessages.$inferSelect;
export type AISearchQuery = typeof aiSearchQueries.$inferSelect;
export type AIMarketplaceRecommendation = typeof aiMarketplaceRecommendations.$inferSelect;
