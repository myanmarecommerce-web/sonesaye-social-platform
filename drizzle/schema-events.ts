/**
 * Event Bus & Workflow Engine Schema
 * Core platform layer for event-driven architecture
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
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';

/**
 * Event Type Enum
 */
export const eventTypeEnum = pgEnum('event_type', [
  'auth_login',
  'auth_logout',
  'identity_created',
  'identity_verified',
  'user_created',
  'user_updated',
  'product_created',
  'product_updated',
  'product_deleted',
  'order_created',
  'order_confirmed',
  'order_shipped',
  'order_delivered',
  'order_cancelled',
  'payment_initiated',
  'payment_completed',
  'payment_failed',
  'payment_refunded',
  'inventory_reserved',
  'inventory_released',
  'shipment_created',
  'shipment_updated',
  'return_requested',
  'return_approved',
  'return_shipped',
  'return_received',
  'refund_initiated',
  'refund_completed',
  'loyalty_points_awarded',
  'loyalty_points_redeemed',
  'coupon_created',
  'coupon_redeemed',
  'live_started',
  'live_ended',
  'search_indexed',
  'workflow_started',
  'workflow_completed',
  'workflow_failed',
]);

/**
 * Event Status Enum
 */
export const eventStatusEnum = pgEnum('event_status', [
  'pending',
  'processing',
  'completed',
  'failed',
  'retrying',
  'dead_letter',
]);

/**
 * Workflow Status Enum
 */
export const workflowStatusEnum = pgEnum('workflow_status', [
  'pending',
  'running',
  'completed',
  'failed',
  'paused',
  'cancelled',
]);

/**
 * Priority Enum
 */
export const priorityEnum = pgEnum('priority', [
  'critical',
  'high',
  'normal',
  'low',
  'deferred',
]);

/**
 * Retry Policy Enum
 */
export const retryPolicyEnum = pgEnum('retry_policy', [
  'no_retry',
  'exponential',
  'linear',
  'fixed',
]);

/**
 * Platform Events Table
 */
export const platformEvents = pgTable(
  'platform_events',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    eventType: eventTypeEnum('event_type').notNull(),
    status: eventStatusEnum('status').default('pending'),
    priority: priorityEnum('priority').default('normal'),
    sourceModule: varchar('source_module', { length: 100 }).notNull(),
    targetModule: varchar('target_module', { length: 100 }),
    payload: jsonb('payload').default('{}'),
    metadata: jsonb('metadata').default('{}'),
    version: integer('version').default(1),
    retryCount: integer('retry_count').default(0),
    maxRetries: integer('max_retries').default(3),
    createdAt: timestamp('created_at').defaultNow(),
    processedAt: timestamp('processed_at'),
    failedAt: timestamp('failed_at'),
    expiresAt: timestamp('expires_at'),
  },
  (table) => ({
    eventTypeIdx: index('platform_events_event_type_idx').on(table.eventType),
    statusIdx: index('platform_events_status_idx').on(table.status),
    sourceModuleIdx: index('platform_events_source_module_idx').on(table.sourceModule),
    priorityIdx: index('platform_events_priority_idx').on(table.priority),
    createdAtIdx: index('platform_events_created_at_idx').on(table.createdAt),
  })
);

/**
 * Event Subscribers Table
 */
export const eventSubscribers = pgTable(
  'event_subscribers',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    eventType: eventTypeEnum('event_type').notNull(),
    subscriberModule: varchar('subscriber_module', { length: 100 }).notNull(),
    handlerName: varchar('handler_name', { length: 255 }).notNull(),
    isActive: boolean('is_active').default(true),
    priority: priorityEnum('priority').default('normal'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    eventTypeIdx: index('event_subscribers_event_type_idx').on(table.eventType),
    subscriberModuleIdx: index('event_subscribers_subscriber_module_idx').on(table.subscriberModule),
  })
);

/**
 * Workflow Definitions Table
 */
export const workflowDefinitions = pgTable(
  'workflow_definitions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    triggerEvent: eventTypeEnum('trigger_event').notNull(),
    steps: jsonb('steps').default('[]'),
    isActive: boolean('is_active').default(true),
    version: integer('version').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    nameIdx: index('workflow_definitions_name_idx').on(table.name),
    triggerEventIdx: index('workflow_definitions_trigger_event_idx').on(table.triggerEvent),
  })
);

/**
 * Workflow History Table
 */
export const workflowHistory = pgTable(
  'workflow_history',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    workflowDefinitionId: varchar('workflow_definition_id', { length: 36 }).notNull(),
    eventId: varchar('event_id', { length: 36 }).notNull(),
    status: workflowStatusEnum('status').default('pending'),
    currentStep: integer('current_step').default(0),
    totalSteps: integer('total_steps').default(0),
    result: jsonb('result').default('{}'),
    error: text('error'),
    startedAt: timestamp('started_at').defaultNow(),
    completedAt: timestamp('completed_at'),
  },
  (table) => ({
    workflowDefinitionIdIdx: index('workflow_history_workflow_definition_id_idx').on(table.workflowDefinitionId),
    eventIdIdx: index('workflow_history_event_id_idx').on(table.eventId),
    statusIdx: index('workflow_history_status_idx').on(table.status),
  })
);

/**
 * Event Failures Table
 */
export const eventFailures = pgTable(
  'event_failures',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    eventId: varchar('event_id', { length: 36 }).notNull(),
    subscriberModule: varchar('subscriber_module', { length: 100 }).notNull(),
    error: text('error').notNull(),
    stackTrace: text('stack_trace'),
    retryCount: integer('retry_count').default(0),
    nextRetryAt: timestamp('next_retry_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    eventIdIdx: index('event_failures_event_id_idx').on(table.eventId),
    subscriberModuleIdx: index('event_failures_subscriber_module_idx').on(table.subscriberModule),
  })
);

/**
 * Retry Queue Table
 */
export const retryQueue = pgTable(
  'retry_queue',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    eventId: varchar('event_id', { length: 36 }).notNull(),
    retryPolicy: retryPolicyEnum('retry_policy').default('exponential'),
    retryCount: integer('retry_count').default(0),
    maxRetries: integer('max_retries').default(3),
    nextRetryAt: timestamp('next_retry_at').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    eventIdIdx: index('retry_queue_event_id_idx').on(table.eventId),
    nextRetryAtIdx: index('retry_queue_next_retry_at_idx').on(table.nextRetryAt),
  })
);

/**
 * Dead Letter Queue Table
 */
export const deadLetterQueue = pgTable(
  'dead_letter_queue',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    eventId: varchar('event_id', { length: 36 }).notNull(),
    eventType: eventTypeEnum('event_type').notNull(),
    payload: jsonb('payload').default('{}'),
    error: text('error').notNull(),
    failureCount: integer('failure_count').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    eventIdIdx: index('dead_letter_queue_event_id_idx').on(table.eventId),
    eventTypeIdx: index('dead_letter_queue_event_type_idx').on(table.eventType),
  })
);

/**
 * Event Audit Logs Table
 */
export const eventAuditLogs = pgTable(
  'event_audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    eventId: varchar('event_id', { length: 36 }).notNull(),
    action: varchar('action', { length: 100 }).notNull(),
    details: text('details'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    eventIdIdx: index('event_audit_logs_event_id_idx').on(table.eventId),
    actionIdx: index('event_audit_logs_action_idx').on(table.action),
  })
);
