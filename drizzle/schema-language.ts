/**
 * Universal Language Layer Schema
 * Core platform layer for multilingual support
 */

import {
  pgTable,
  text,
  varchar,
  integer,
  timestamp,
  boolean,
  decimal,
  index,
  foreignKey,
  unique,
  pgEnum,
} from 'drizzle-orm/pg-core';

/**
 * Language Status Enum
 */
export const languageStatusEnum = pgEnum('language_status', [
  'active',
  'inactive',
  'deprecated',
  'beta',
]);

/**
 * Translation Status Enum
 */
export const translationStatusEnum = pgEnum('translation_status', [
  'pending',
  'in_progress',
  'completed',
  'failed',
  'cached',
  'expired',
]);

/**
 * Translation Provider Enum
 */
export const translationProviderEnum = pgEnum('translation_provider', [
  'google_translate',
  'aws_translate',
  'azure_translator',
  'deepl',
  'openai',
  'local_model',
  'custom',
]);

/**
 * Content Type Enum
 */
export const contentTypeEnum = pgEnum('content_type', [
  'text',
  'html',
  'markdown',
  'json',
  'rich_text',
  'code',
]);

/**
 * Supported Languages Table
 */
export const supportedLanguages = pgTable(
  'supported_languages',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    code: varchar('code', { length: 10 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    nativeName: varchar('native_name', { length: 100 }).notNull(),
    region: varchar('region', { length: 50 }),
    status: languageStatusEnum('status').default('active'),
    isRTL: boolean('is_rtl').default(false),
    priority: integer('priority').default(0),
    supportedSince: timestamp('supported_since').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    codeIdx: index('supported_languages_code_idx').on(table.code),
    regionIdx: index('supported_languages_region_idx').on(table.region),
    statusIdx: index('supported_languages_status_idx').on(table.status),
  })
);

/**
 * Language Preferences Table
 */
export const languagePreferences = pgTable(
  'language_preferences',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    preferredLanguage: varchar('preferred_language', { length: 10 }).notNull(),
    secondaryLanguages: text('secondary_languages').default('[]'), // JSON array
    autoDetect: boolean('auto_detect').default(true),
    showOriginalContent: boolean('show_original_content').default(true),
    translationQuality: varchar('translation_quality', { length: 20 }).default('high'), // low, medium, high
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('language_preferences_user_id_idx').on(table.userId),
    preferredLanguageIdx: index('language_preferences_preferred_language_idx').on(
      table.preferredLanguage
    ),
  })
);

/**
 * Translation Jobs Table
 */
export const translationJobs = pgTable(
  'translation_jobs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    sourceLanguage: varchar('source_language', { length: 10 }).notNull(),
    targetLanguage: varchar('target_language', { length: 10 }).notNull(),
    contentType: contentTypeEnum('content_type').default('text'),
    sourceContent: text('source_content').notNull(),
    translatedContent: text('translated_content'),
    status: translationStatusEnum('status').default('pending'),
    provider: translationProviderEnum('provider').default('google_translate'),
    confidence: decimal('confidence', { precision: 3, scale: 2 }).default('0'),
    errorMessage: text('error_message'),
    retryCount: integer('retry_count').default(0),
    maxRetries: integer('max_retries').default(3),
    priority: integer('priority').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    completedAt: timestamp('completed_at'),
  },
  (table) => ({
    sourceTargetIdx: index('translation_jobs_source_target_idx').on(
      table.sourceLanguage,
      table.targetLanguage
    ),
    statusIdx: index('translation_jobs_status_idx').on(table.status),
    createdAtIdx: index('translation_jobs_created_at_idx').on(table.createdAt),
    priorityIdx: index('translation_jobs_priority_idx').on(table.priority),
  })
);

/**
 * Translation Cache Table
 */
export const translationCache = pgTable(
  'translation_cache',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    sourceLanguage: varchar('source_language', { length: 10 }).notNull(),
    targetLanguage: varchar('target_language', { length: 10 }).notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    sourceContent: text('source_content').notNull(),
    translatedContent: text('translated_content').notNull(),
    provider: translationProviderEnum('provider').default('google_translate'),
    confidence: decimal('confidence', { precision: 3, scale: 2 }).default('1'),
    hitCount: integer('hit_count').default(0),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    sourceHashIdx: index('translation_cache_source_hash_idx').on(table.sourceHash),
    sourceTargetIdx: index('translation_cache_source_target_idx').on(
      table.sourceLanguage,
      table.targetLanguage
    ),
    expiresAtIdx: index('translation_cache_expires_at_idx').on(table.expiresAt),
  })
);

/**
 * Translation Memory Table
 */
export const translationMemory = pgTable(
  'translation_memory',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    sourceLanguage: varchar('source_language', { length: 10 }).notNull(),
    targetLanguage: varchar('target_language', { length: 10 }).notNull(),
    sourceSegment: text('source_segment').notNull(),
    targetSegment: text('target_segment').notNull(),
    context: text('context'),
    domain: varchar('domain', { length: 50 }),
    quality: integer('quality').default(100),
    usageCount: integer('usage_count').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    sourceTargetIdx: index('translation_memory_source_target_idx').on(
      table.sourceLanguage,
      table.targetLanguage
    ),
    domainIdx: index('translation_memory_domain_idx').on(table.domain),
    usageCountIdx: index('translation_memory_usage_count_idx').on(table.usageCount),
  })
);

/**
 * Translation Providers Table
 */
export const translationProviders = pgTable(
  'translation_providers',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    provider: translationProviderEnum('provider').notNull().unique(),
    apiKey: varchar('api_key', { length: 255 }),
    apiSecret: varchar('api_secret', { length: 255 }),
    endpoint: varchar('endpoint', { length: 255 }),
    isActive: boolean('is_active').default(true),
    isPrimary: boolean('is_primary').default(false),
    priority: integer('priority').default(0),
    maxConcurrent: integer('max_concurrent').default(10),
    costPerCharacter: decimal('cost_per_character', { precision: 10, scale: 6 }).default('0'),
    supportedLanguages: text('supported_languages').default('[]'), // JSON array
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    providerIdx: index('translation_providers_provider_idx').on(table.provider),
    isActiveIdx: index('translation_providers_is_active_idx').on(table.isActive),
    isPrimaryIdx: index('translation_providers_is_primary_idx').on(table.isPrimary),
  })
);

/**
 * Translation Usage Table
 */
export const translationUsage = pgTable(
  'translation_usage',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }),
    businessId: varchar('business_id', { length: 36 }),
    sourceLanguage: varchar('source_language', { length: 10 }).notNull(),
    targetLanguage: varchar('target_language', { length: 10 }).notNull(),
    provider: translationProviderEnum('provider').notNull(),
    characterCount: integer('character_count').notNull(),
    cost: decimal('cost', { precision: 10, scale: 6 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('translation_usage_user_id_idx').on(table.userId),
    businessIdIdx: index('translation_usage_business_id_idx').on(table.businessId),
    createdAtIdx: index('translation_usage_created_at_idx').on(table.createdAt),
  })
);

/**
 * Translation Audit Logs Table
 */
export const translationAuditLogs = pgTable(
  'translation_audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }),
    action: varchar('action', { length: 100 }).notNull(),
    sourceLanguage: varchar('source_language', { length: 10 }),
    targetLanguage: varchar('target_language', { length: 10 }),
    contentType: contentTypeEnum('content_type'),
    provider: translationProviderEnum('provider'),
    details: text('details'), // JSON
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('translation_audit_logs_user_id_idx').on(table.userId),
    actionIdx: index('translation_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('translation_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Supported Languages Relations
 */
export const supportedLanguagesRelations = {
  translationJobs: {
    sourceLanguage: supportedLanguages.code,
    targetLanguage: supportedLanguages.code,
  },
  translationCache: {
    sourceLanguage: supportedLanguages.code,
    targetLanguage: supportedLanguages.code,
  },
  translationMemory: {
    sourceLanguage: supportedLanguages.code,
    targetLanguage: supportedLanguages.code,
  },
};
