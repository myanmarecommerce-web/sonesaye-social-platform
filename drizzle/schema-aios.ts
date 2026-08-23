/**
 * Sonesaye AI Operating System (AIOS) Database Schema
 * EPIC 9 Phase A - AI Core Architecture
 */

import {
  pgTable,
  text,
  varchar,
  timestamp,
  integer,
  decimal,
  boolean,
  jsonb,
  uuid,
  index,
  foreignKey,
  pgEnum,
} from 'drizzle-orm/pg-core';

/**
 * AI Session Status Enum
 */
export const aiSessionStatusEnum = pgEnum('ai_session_status', [
  'active',
  'paused',
  'completed',
  'failed',
  'cancelled',
]);

/**
 * AI Tool Status Enum
 */
export const aiToolStatusEnum = pgEnum('ai_tool_status', [
  'available',
  'unavailable',
  'deprecated',
  'beta',
]);

/**
 * AI Workflow Status Enum
 */
export const aiWorkflowStatusEnum = pgEnum('ai_workflow_status', [
  'pending',
  'running',
  'completed',
  'failed',
  'paused',
]);

/**
 * AI Agent Type Enum
 */
export const aiAgentTypeEnum = pgEnum('ai_agent_type', [
  'ask_sonesaye',
  'shopping_assistant',
  'business_assistant',
  'creator_assistant',
  'live_assistant',
  'support_ai',
  'translation_ai',
  'search_ai',
  'erp_ai',
  'crm_ai',
  'government_ai',
  'healthcare_ai',
  'education_ai',
]);

/**
 * AI Policy Type Enum
 */
export const aiPolicyTypeEnum = pgEnum('ai_policy_type', [
  'permission',
  'privacy',
  'content',
  'trust',
  'business',
  'safety',
]);

/**
 * AI Sessions Table
 */
export const aiSessions = pgTable(
  'ai_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    agentType: aiAgentTypeEnum('agent_type').notNull(),
    status: aiSessionStatusEnum('status').notNull().default('active'),
    context: jsonb('context').notNull().default({}),
    metadata: jsonb('metadata'),
    startTime: timestamp('start_time').notNull().defaultNow(),
    endTime: timestamp('end_time'),
    duration: integer('duration'), // seconds
    tokenCount: integer('token_count').default(0),
    costUSD: decimal('cost_usd', { precision: 10, scale: 4 }).default('0'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_sessions_user_id').on(table.userId),
    index('idx_ai_sessions_agent_type').on(table.agentType),
    index('idx_ai_sessions_status').on(table.status),
    index('idx_ai_sessions_created_at').on(table.createdAt),
  ]
);

/**
 * AI Context Table
 */
export const aiContext = pgTable(
  'ai_context',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id').notNull(),
    contextType: varchar('context_type', { length: 50 }).notNull(),
    data: jsonb('data').notNull(),
    priority: integer('priority').default(0),
    ttl: integer('ttl'), // Time to live in seconds
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [aiSessions.id],
    }).onDelete('cascade'),
    index('idx_ai_context_session_id').on(table.sessionId),
    index('idx_ai_context_type').on(table.contextType),
  ]
);

/**
 * AI Tools Table
 */
export const aiTools = pgTable(
  'ai_tools',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    description: text('description'),
    category: varchar('category', { length: 50 }).notNull(),
    status: aiToolStatusEnum('status').notNull().default('available'),
    schema: jsonb('schema').notNull(), // Tool input/output schema
    permissions: jsonb('permissions').notNull().default({}),
    rateLimit: integer('rate_limit'), // requests per minute
    timeout: integer('timeout').default(30000), // milliseconds
    retryPolicy: jsonb('retry_policy'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_tools_name').on(table.name),
    index('idx_ai_tools_category').on(table.category),
    index('idx_ai_tools_status').on(table.status),
  ]
);

/**
 * AI Workflows Table
 */
export const aiWorkflows = pgTable(
  'ai_workflows',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id').notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    status: aiWorkflowStatusEnum('status').notNull().default('pending'),
    steps: jsonb('steps').notNull(), // Array of workflow steps
    currentStep: integer('current_step').default(0),
    result: jsonb('result'),
    error: text('error'),
    startTime: timestamp('start_time'),
    endTime: timestamp('end_time'),
    duration: integer('duration'), // seconds
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [aiSessions.id],
    }).onDelete('cascade'),
    index('idx_ai_workflows_session_id').on(table.sessionId),
    index('idx_ai_workflows_status').on(table.status),
  ]
);

/**
 * AI Agents Table
 */
export const aiAgents = pgTable(
  'ai_agents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: aiAgentTypeEnum('type').notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    systemPrompt: text('system_prompt'),
    capabilities: jsonb('capabilities').notNull().default({}),
    tools: jsonb('tools').notNull().default([]), // Array of tool IDs
    models: jsonb('models').notNull().default([]), // Array of supported models
    config: jsonb('config'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_agents_type').on(table.type),
    index('idx_ai_agents_is_active').on(table.isActive),
  ]
);

/**
 * AI Provider Registry Table
 */
export const aiProviderRegistry = pgTable(
  'ai_provider_registry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    type: varchar('type', { length: 50 }).notNull(), // 'llm', 'embedding', 'vision', etc.
    endpoint: varchar('endpoint', { length: 500 }),
    apiKey: varchar('api_key', { length: 500 }), // encrypted
    config: jsonb('config'),
    models: jsonb('models').notNull().default([]), // Supported models
    rateLimit: integer('rate_limit'),
    costPerToken: decimal('cost_per_token', { precision: 10, scale: 6 }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_provider_name').on(table.name),
    index('idx_ai_provider_type').on(table.type),
    index('idx_ai_provider_is_active').on(table.isActive),
  ]
);

/**
 * AI Prompts Table
 */
export const aiPrompts = pgTable(
  'ai_prompts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    template: text('template').notNull(),
    variables: jsonb('variables').notNull().default({}),
    version: integer('version').notNull().default(1),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_prompts_name').on(table.name),
    index('idx_ai_prompts_category').on(table.category),
  ]
);

/**
 * AI Policy Rules Table
 */
export const aiPolicyRules = pgTable(
  'ai_policy_rules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: aiPolicyTypeEnum('type').notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    condition: jsonb('condition').notNull(),
    action: varchar('action', { length: 50 }).notNull(), // 'allow', 'deny', 'require_approval'
    priority: integer('priority').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_policy_type').on(table.type),
    index('idx_ai_policy_priority').on(table.priority),
  ]
);

/**
 * AI Usage Logs Table
 */
export const aiUsageLogs = pgTable(
  'ai_usage_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id').notNull(),
    userId: uuid('user_id').notNull(),
    agentType: aiAgentTypeEnum('agent_type').notNull(),
    toolUsed: varchar('tool_used', { length: 100 }),
    inputTokens: integer('input_tokens').default(0),
    outputTokens: integer('output_tokens').default(0),
    totalTokens: integer('total_tokens').default(0),
    costUSD: decimal('cost_usd', { precision: 10, scale: 4 }).default('0'),
    duration: integer('duration').default(0), // milliseconds
    status: varchar('status', { length: 20 }).notNull(), // 'success', 'error', 'timeout'
    error: text('error'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_usage_logs_session_id').on(table.sessionId),
    index('idx_ai_usage_logs_user_id').on(table.userId),
    index('idx_ai_usage_logs_agent_type').on(table.agentType),
    index('idx_ai_usage_logs_created_at').on(table.createdAt),
  ]
);

/**
 * AI Audit Logs Table
 */
export const aiAuditLogs = pgTable(
  'ai_audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id'),
    userId: uuid('user_id').notNull(),
    action: varchar('action', { length: 100 }).notNull(),
    resource: varchar('resource', { length: 100 }).notNull(),
    details: jsonb('details'),
    riskScore: integer('risk_score').default(0), // 0-100
    status: varchar('status', { length: 20 }).notNull(), // 'allowed', 'denied', 'flagged'
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_ai_audit_logs_user_id').on(table.userId),
    index('idx_ai_audit_logs_action').on(table.action),
    index('idx_ai_audit_logs_created_at').on(table.createdAt),
  ]
);

export type AISessions = typeof aiSessions.$inferSelect;
export type AIContext = typeof aiContext.$inferSelect;
export type AITools = typeof aiTools.$inferSelect;
export type AIWorkflows = typeof aiWorkflows.$inferSelect;
export type AIAgents = typeof aiAgents.$inferSelect;
export type AIProviderRegistry = typeof aiProviderRegistry.$inferSelect;
export type AIPrompts = typeof aiPrompts.$inferSelect;
export type AIPolicyRules = typeof aiPolicyRules.$inferSelect;
export type AIUsageLogs = typeof aiUsageLogs.$inferSelect;
export type AIAuditLogs = typeof aiAuditLogs.$inferSelect;
