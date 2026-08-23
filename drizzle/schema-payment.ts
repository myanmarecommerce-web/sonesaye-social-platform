/**
 * Payment Gateway Schema
 * Provider-based architecture supporting multiple payment providers
 */

import {
  sqliteTable,
  text,
  integer,
  real,
  primaryKey,
  foreignKey,
  index,
  unique,
} from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

/**
 * Payment Provider Enum
 */
export const paymentProviderEnum = [
  'stripe',
  'paypal',
  '2c2p',
  'kbzpay',
  'wavepay',
  'ayapay',
  'cbpay',
  'uabpay',
  'mpu',
  'visa',
  'mastercard',
  'apple_pay',
  'google_pay',
  'wallet',
] as const;

/**
 * Payment Status Enum
 */
export const paymentStatusEnum = [
  'pending',
  'processing',
  'authorized',
  'captured',
  'failed',
  'cancelled',
  'refunded',
  'disputed',
] as const;

/**
 * Payment Method Type Enum
 */
export const paymentMethodTypeEnum = [
  'card',
  'bank_transfer',
  'wallet',
  'digital_wallet',
  'cash',
  'other',
] as const;

/**
 * Refund Status Enum
 */
export const refundStatusEnum = ['pending', 'processing', 'completed', 'failed', 'cancelled'] as const;

/**
 * Dispute Status Enum
 */
export const disputeStatusEnum = [
  'open',
  'under_review',
  'won',
  'lost',
  'resolved',
  'cancelled',
] as const;

/**
 * Payment Providers Table
 * Configuration for each supported payment provider
 */
export const paymentProviders = sqliteTable(
  'payment_providers',
  {
    id: text('id').primaryKey(),
    provider: text('provider', { enum: paymentProviderEnum }).notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    isProduction: integer('is_production', { mode: 'boolean' }).notNull().default(false),
    apiKeyPublic: text('api_key_public'),
    apiKeySecret: text('api_key_secret'),
    webhookSecret: text('webhook_secret'),
    webhookUrl: text('webhook_url'),
    supportedMethods: text('supported_methods'), // JSON array
    supportedCurrencies: text('supported_currencies'), // JSON array
    minAmount: integer('min_amount').default(100), // In cents
    maxAmount: integer('max_amount').default(10000000), // In cents
    feePercentage: real('fee_percentage').default(0),
    fixedFee: integer('fixed_fee').default(0), // In cents
    retryAttempts: integer('retry_attempts').default(3),
    retryDelaySeconds: integer('retry_delay_seconds').default(300),
    timeoutSeconds: integer('timeout_seconds').default(30),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    providerIdx: index('payment_providers_provider_idx').on(table.provider),
    activeIdx: index('payment_providers_active_idx').on(table.isActive),
  })
);

/**
 * Payment Transactions Table
 * Immutable record of all payment transactions
 */
export const paymentTransactions = sqliteTable(
  'payment_transactions',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    businessId: text('business_id'),
    providerId: text('provider_id').notNull(),
    provider: text('provider', { enum: paymentProviderEnum }).notNull(),
    paymentMethodType: text('payment_method_type', { enum: paymentMethodTypeEnum }).notNull(),
    amount: integer('amount').notNull(), // In cents
    currency: text('currency').notNull().default('MMK'),
    status: text('status', { enum: paymentStatusEnum }).notNull().default('pending'),
    externalTransactionId: text('external_transaction_id'),
    externalReference: text('external_reference'),
    description: text('description'),
    metadata: text('metadata'), // JSON object
    idempotencyKey: text('idempotency_key').unique(),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    orderIdIdx: index('payment_transactions_order_id_idx').on(table.orderId),
    userIdIdx: index('payment_transactions_user_id_idx').on(table.userId),
    providerIdx: index('payment_transactions_provider_idx').on(table.provider),
    statusIdx: index('payment_transactions_status_idx').on(table.status),
    externalIdIdx: index('payment_transactions_external_id_idx').on(table.externalTransactionId),
    idempotencyIdx: index('payment_transactions_idempotency_idx').on(table.idempotencyKey),
  })
);

/**
 * Payment Attempts Table
 * Track individual payment attempts and retries
 */
export const paymentAttempts = sqliteTable(
  'payment_attempts',
  {
    id: text('id').primaryKey(),
    transactionId: text('transaction_id').notNull(),
    attemptNumber: integer('attempt_number').notNull(),
    status: text('status', { enum: paymentStatusEnum }).notNull(),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),
    responseData: text('response_data'), // JSON object
    requestData: text('request_data'), // JSON object (sanitized)
    processingTimeMs: integer('processing_time_ms'),
    nextRetryAt: integer('next_retry_at', { mode: 'timestamp' }),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    transactionIdIdx: index('payment_attempts_transaction_id_idx').on(table.transactionId),
    statusIdx: index('payment_attempts_status_idx').on(table.status),
  })
);

/**
 * Payment Callbacks Table
 * Webhook callbacks from payment providers
 */
export const paymentCallbacks = sqliteTable(
  'payment_callbacks',
  {
    id: text('id').primaryKey(),
    transactionId: text('transaction_id'),
    providerId: text('provider_id').notNull(),
    provider: text('provider', { enum: paymentProviderEnum }).notNull(),
    callbackType: text('callback_type').notNull(), // payment_confirmed, payment_failed, etc.
    externalEventId: text('external_event_id').unique(),
    rawPayload: text('raw_payload').notNull(), // JSON object
    isVerified: integer('is_verified', { mode: 'boolean' }).notNull().default(false),
    verificationError: text('verification_error'),
    isProcessed: integer('is_processed', { mode: 'boolean' }).notNull().default(false),
    processedAt: integer('processed_at', { mode: 'timestamp' }),
    processError: text('process_error'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    transactionIdIdx: index('payment_callbacks_transaction_id_idx').on(table.transactionId),
    providerIdx: index('payment_callbacks_provider_idx').on(table.provider),
    externalEventIdx: index('payment_callbacks_external_event_idx').on(table.externalEventId),
    verifiedIdx: index('payment_callbacks_verified_idx').on(table.isVerified),
  })
);

/**
 * Payment Refunds Table
 * Track refund requests and status
 */
export const paymentRefunds = sqliteTable(
  'payment_refunds',
  {
    id: text('id').primaryKey(),
    transactionId: text('transaction_id').notNull(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    amount: integer('amount').notNull(), // In cents
    currency: text('currency').notNull().default('MMK'),
    status: text('status', { enum: refundStatusEnum }).notNull().default('pending'),
    reason: text('reason').notNull(),
    externalRefundId: text('external_refund_id'),
    externalReference: text('external_reference'),
    metadata: text('metadata'), // JSON object
    requestedAt: integer('requested_at', { mode: 'timestamp' }).notNull(),
    processedAt: integer('processed_at', { mode: 'timestamp' }),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    transactionIdIdx: index('payment_refunds_transaction_id_idx').on(table.transactionId),
    orderIdIdx: index('payment_refunds_order_id_idx').on(table.orderId),
    userIdIdx: index('payment_refunds_user_id_idx').on(table.userId),
    statusIdx: index('payment_refunds_status_idx').on(table.status),
    externalIdIdx: index('payment_refunds_external_id_idx').on(table.externalRefundId),
  })
);

/**
 * Payment Disputes Table
 * Track payment disputes and chargebacks
 */
export const paymentDisputes = sqliteTable(
  'payment_disputes',
  {
    id: text('id').primaryKey(),
    transactionId: text('transaction_id').notNull(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    externalDisputeId: text('external_dispute_id').unique(),
    status: text('status', { enum: disputeStatusEnum }).notNull().default('open'),
    reason: text('reason').notNull(),
    amount: integer('amount').notNull(), // In cents
    currency: text('currency').notNull().default('MMK'),
    evidence: text('evidence'), // JSON array of evidence documents
    merchantResponse: text('merchant_response'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
    resolvedAt: integer('resolved_at', { mode: 'timestamp' }),
  },
  (table) => ({
    transactionIdIdx: index('payment_disputes_transaction_id_idx').on(table.transactionId),
    orderIdIdx: index('payment_disputes_order_id_idx').on(table.orderId),
    userIdIdx: index('payment_disputes_user_id_idx').on(table.userId),
    statusIdx: index('payment_disputes_status_idx').on(table.status),
    externalIdIdx: index('payment_disputes_external_id_idx').on(table.externalDisputeId),
  })
);

/**
 * Payment Webhooks Table
 * Configuration for webhook endpoints
 */
export const paymentWebhooks = sqliteTable(
  'payment_webhooks',
  {
    id: text('id').primaryKey(),
    providerId: text('provider_id').notNull(),
    provider: text('provider', { enum: paymentProviderEnum }).notNull(),
    webhookUrl: text('webhook_url').notNull(),
    events: text('events').notNull(), // JSON array
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    secret: text('secret').notNull(),
    lastEventAt: integer('last_event_at', { mode: 'timestamp' }),
    failureCount: integer('failure_count').default(0),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    providerIdx: index('payment_webhooks_provider_idx').on(table.provider),
    activeIdx: index('payment_webhooks_active_idx').on(table.isActive),
  })
);

/**
 * Payment Audit Logs Table
 * Comprehensive audit trail for compliance
 */
export const paymentAuditLogs = sqliteTable(
  'payment_audit_logs',
  {
    id: text('id').primaryKey(),
    transactionId: text('transaction_id'),
    refundId: text('refund_id'),
    disputeId: text('dispute_id'),
    action: text('action').notNull(), // payment_initiated, payment_verified, refund_requested, etc.
    actor: text('actor').notNull(), // system, user, admin, provider
    actorId: text('actor_id'),
    details: text('details'), // JSON object
    severity: text('severity').notNull().default('info'), // info, warning, error, critical
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    transactionIdIdx: index('payment_audit_logs_transaction_id_idx').on(table.transactionId),
    actionIdx: index('payment_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('payment_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Relations
 */
export const paymentTransactionsRelations = relations(paymentTransactions, ({ many }) => ({
  attempts: many(paymentAttempts),
  callbacks: many(paymentCallbacks),
  refunds: many(paymentRefunds),
  disputes: many(paymentDisputes),
  auditLogs: many(paymentAuditLogs),
}));

export const paymentAttemptsRelations = relations(paymentAttempts, ({ one }) => ({
  transaction: one(paymentTransactions, {
    fields: [paymentAttempts.transactionId],
    references: [paymentTransactions.id],
  }),
}));

export const paymentCallbacksRelations = relations(paymentCallbacks, ({ one }) => ({
  transaction: one(paymentTransactions, {
    fields: [paymentCallbacks.transactionId],
    references: [paymentTransactions.id],
  }),
}));

export const paymentRefundsRelations = relations(paymentRefunds, ({ one }) => ({
  transaction: one(paymentTransactions, {
    fields: [paymentRefunds.transactionId],
    references: [paymentTransactions.id],
  }),
}));

export const paymentDisputesRelations = relations(paymentDisputes, ({ one }) => ({
  transaction: one(paymentTransactions, {
    fields: [paymentDisputes.transactionId],
    references: [paymentTransactions.id],
  }),
}));

export const paymentAuditLogsRelations = relations(paymentAuditLogs, ({ one }) => ({
  transaction: one(paymentTransactions, {
    fields: [paymentAuditLogs.transactionId],
    references: [paymentTransactions.id],
  }),
}));
