/**
 * Enterprise Data Platform Schema
 * EPIC 8 - Data Architecture, Event Ingestion & Governance Foundation
 */

import {
  pgTable,
  text,
  integer,
  timestamp,
  jsonb,
  boolean,
  decimal,
  varchar,
  pgEnum,
} from 'drizzle-orm/pg-core';

/**
 * Data Source Type Enum
 */
export const dataSourceTypeEnum = pgEnum('data_source_type', [
  'identity',
  'authentication',
  'language',
  'communication',
  'search',
  'event_bus',
  'api_gateway',
  'feed',
  'groups',
  'pages',
  'stories',
  'reels',
  'live_platform',
  'marketplace',
  'products',
  'inventory',
  'orders',
  'shopping_cart',
  'checkout',
  'wallet',
  'payments',
  'shipping',
  'returns',
  'loyalty',
  'mini_programs',
  'developer_platform',
  'notifications',
  'security_audit',
]);

/**
 * Ingestion Mode Enum
 */
export const ingestionModeEnum = pgEnum('ingestion_mode', [
  'real_time',
  'batch',
  'stream',
  'event_driven',
  'polling',
]);

/**
 * Data Classification Enum
 */
export const dataClassificationEnum = pgEnum('data_classification', [
  'public',
  'internal',
  'confidential',
  'restricted',
  'financial',
  'identity',
  'communication_content',
  'location',
  'health',
  'government',
]);

/**
 * Data Quality Status Enum
 */
export const dataQualityStatusEnum = pgEnum('data_quality_status', [
  'unknown',
  'excellent',
  'good',
  'fair',
  'poor',
  'quarantined',
]);

/**
 * Ingestion Status Enum
 */
export const ingestionStatusEnum = pgEnum('ingestion_status', [
  'pending',
  'running',
  'success',
  'failed',
  'partial',
  'retry',
]);

/**
 * Retention Action Enum
 */
export const retentionActionEnum = pgEnum('retention_action', [
  'keep',
  'archive',
  'anonymize',
  'delete',
]);

/**
 * Access Decision Enum
 */
export const accessDecisionEnum = pgEnum('access_decision', [
  'allow',
  'deny',
  'require_approval',
]);

/**
 * Consent Status Enum
 */
export const consentStatusEnum = pgEnum('consent_status', [
  'unknown',
  'granted',
  'denied',
  'withdrawn',
  'expired',
]);

/**
 * Storage Zone Enum
 */
export const storageZoneEnum = pgEnum('storage_zone', [
  'raw',
  'validated',
  'curated',
  'archive',
]);

/**
 * Data Sources Table
 */
export const dataSources = pgTable('data_sources', {
  id: text('id').primaryKey(),
  sourceType: dataSourceTypeEnum('source_type').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  ownerDomain: text('owner_domain').notNull(),
  dataClassification: dataClassificationEnum('data_classification').notNull(),
  schemaVersion: integer('schema_version').default(1),
  region: text('region'),
  retentionDays: integer('retention_days'),
  ingestionMode: ingestionModeEnum('ingestion_mode').notNull(),
  healthStatus: text('health_status').default('unknown'),
  allowedConsumers: jsonb('allowed_consumers'),
  metadata: jsonb('metadata'),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

/**
 * Data Source Schemas Table
 */
export const dataSourceSchemas = pgTable('data_source_schemas', {
  id: text('id').primaryKey(),
  sourceId: text('source_id')
    .references(() => dataSources.id)
    .notNull(),
  version: integer('version').notNull(),
  schema: jsonb('schema').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Analytics Events Table
 */
export const analyticsEvents = pgTable('analytics_events', {
  id: text('id').primaryKey(),
  eventName: text('event_name').notNull(),
  eventCategory: text('event_category').notNull(),
  eventVersion: integer('event_version').default(1),
  occurredAt: timestamp('occurred_at').notNull(),
  receivedAt: timestamp('received_at').defaultNow(),
  actorId: text('actor_id'),
  sessionId: text('session_id'),
  deviceId: text('device_id'),
  correlationId: text('correlation_id'),
  causationId: text('causation_id'),
  sourceService: text('source_service').notNull(),
  tenantId: text('tenant_id'),
  country: text('country'),
  region: text('region'),
  language: text('language'),
  timezone: text('timezone'),
  currency: text('currency'),
  entityType: text('entity_type'),
  entityId: text('entity_id'),
  privacyClassification: dataClassificationEnum('privacy_classification'),
  consentContext: jsonb('consent_context'),
  payload: jsonb('payload').notNull(),
  metadata: jsonb('metadata'),
  storageZone: storageZoneEnum('storage_zone').default('raw'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Analytics Event Batches Table
 */
export const analyticsEventBatches = pgTable('analytics_event_batches', {
  id: text('id').primaryKey(),
  batchSize: integer('batch_size').notNull(),
  eventCount: integer('event_count').notNull(),
  sourceService: text('source_service').notNull(),
  status: ingestionStatusEnum('status').default('pending'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow(),
  completedAt: timestamp('completed_at'),
});

/**
 * Data Ingestion Jobs Table
 */
export const dataIngestionJobs = pgTable('data_ingestion_jobs', {
  id: text('id').primaryKey(),
  sourceId: text('source_id')
    .references(() => dataSources.id)
    .notNull(),
  status: ingestionStatusEnum('status').default('pending'),
  recordsProcessed: integer('records_processed').default(0),
  recordsFailed: integer('records_failed').default(0),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  errorMessage: text('error_message'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Ingestion Failures Table
 */
export const dataIngestionFailures = pgTable('data_ingestion_failures', {
  id: text('id').primaryKey(),
  jobId: text('job_id')
    .references(() => dataIngestionJobs.id)
    .notNull(),
  eventId: text('event_id'),
  errorCode: text('error_code').notNull(),
  errorMessage: text('error_message').notNull(),
  failedData: jsonb('failed_data'),
  retryCount: integer('retry_count').default(0),
  nextRetryAt: timestamp('next_retry_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Catalog Entries Table
 */
export const dataCatalogEntries = pgTable('data_catalog_entries', {
  id: text('id').primaryKey(),
  sourceId: text('source_id')
    .references(() => dataSources.id)
    .notNull(),
  assetName: text('asset_name').notNull(),
  assetType: text('asset_type').notNull(),
  description: text('description'),
  owner: text('owner').notNull(),
  classification: dataClassificationEnum('classification').notNull(),
  sensitivity: text('sensitivity'),
  tags: jsonb('tags'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

/**
 * Data Lineage Edges Table
 */
export const dataLineageEdges = pgTable('data_lineage_edges', {
  id: text('id').primaryKey(),
  upstreamAssetId: text('upstream_asset_id')
    .references(() => dataCatalogEntries.id)
    .notNull(),
  downstreamAssetId: text('downstream_asset_id')
    .references(() => dataCatalogEntries.id)
    .notNull(),
  relationshipType: text('relationship_type').notNull(),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Quality Rules Table
 */
export const dataQualityRules = pgTable('data_quality_rules', {
  id: text('id').primaryKey(),
  sourceId: text('source_id')
    .references(() => dataSources.id)
    .notNull(),
  ruleName: text('rule_name').notNull(),
  ruleType: text('rule_type').notNull(),
  ruleDefinition: jsonb('rule_definition').notNull(),
  severity: text('severity').notNull(),
  isBlocking: boolean('is_blocking').default(false),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Quality Results Table
 */
export const dataQualityResults = pgTable('data_quality_results', {
  id: text('id').primaryKey(),
  ruleId: text('rule_id')
    .references(() => dataQualityRules.id)
    .notNull(),
  eventId: text('event_id'),
  passed: boolean('passed').notNull(),
  qualityScore: decimal('quality_score', { precision: 5, scale: 2 }),
  issues: jsonb('issues'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Retention Policies Table
 */
export const dataRetentionPolicies = pgTable('data_retention_policies', {
  id: text('id').primaryKey(),
  sourceId: text('source_id')
    .references(() => dataSources.id)
    .notNull(),
  retentionDays: integer('retention_days').notNull(),
  action: retentionActionEnum('action').notNull(),
  archiveLocation: text('archive_location'),
  anonymizationRules: jsonb('anonymization_rules'),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Access Policies Table
 */
export const dataAccessPolicies = pgTable('data_access_policies', {
  id: text('id').primaryKey(),
  assetId: text('asset_id')
    .references(() => dataCatalogEntries.id)
    .notNull(),
  principalType: text('principal_type').notNull(),
  principalId: text('principal_id').notNull(),
  decision: accessDecisionEnum('decision').notNull(),
  conditions: jsonb('conditions'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Consent Records Table
 */
export const dataConsentRecords = pgTable('data_consent_records', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  consentType: text('consent_type').notNull(),
  status: consentStatusEnum('status').notNull(),
  purpose: text('purpose'),
  grantedAt: timestamp('granted_at'),
  withdrawnAt: timestamp('withdrawn_at'),
  expiresAt: timestamp('expires_at'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Data Audit Logs Table
 */
export const dataAuditLogs = pgTable('data_audit_logs', {
  id: text('id').primaryKey(),
  action: text('action').notNull(),
  actorId: text('actor_id'),
  assetId: text('asset_id'),
  resourceType: text('resource_type'),
  resourceId: text('resource_id'),
  changes: jsonb('changes'),
  reason: text('reason'),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Metrics Registry Table
 */
export const metricsRegistry = pgTable('metrics_registry', {
  id: text('id').primaryKey(),
  metricName: text('metric_name').notNull(),
  description: text('description'),
  owner: text('owner').notNull(),
  formula: text('formula'),
  dimensions: jsonb('dimensions'),
  dataSource: text('data_source'),
  version: integer('version').default(1),
  accessClassification: dataClassificationEnum('access_classification'),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export type DataSource = typeof dataSources.$inferSelect;
export type DataSourceSchema = typeof dataSourceSchemas.$inferSelect;
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type DataCatalogEntry = typeof dataCatalogEntries.$inferSelect;
export type DataLineageEdge = typeof dataLineageEdges.$inferSelect;
export type DataQualityRule = typeof dataQualityRules.$inferSelect;
export type MetricDefinition = typeof metricsRegistry.$inferSelect;
