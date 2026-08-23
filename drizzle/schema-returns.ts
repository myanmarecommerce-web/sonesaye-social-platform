/**
 * Returns & Refund Management Schema
 * Comprehensive returns, refunds, and exchanges management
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
 * Return Request Status Enum
 */
export const returnRequestStatusEnum = [
  'initiated',
  'pending_approval',
  'approved',
  'rejected',
  'in_transit',
  'received',
  'inspecting',
  'completed',
  'cancelled',
] as const;

/**
 * Return Reason Enum
 */
export const returnReasonEnum = [
  'defective',
  'damaged',
  'not_as_described',
  'wrong_item',
  'changed_mind',
  'size_issue',
  'color_mismatch',
  'quality_issue',
  'other',
] as const;

/**
 * Refund Status Enum
 */
export const refundStatusEnum = [
  'pending',
  'approved',
  'processing',
  'completed',
  'failed',
  'cancelled',
  'disputed',
] as const;

/**
 * Exchange Status Enum
 */
export const exchangeStatusEnum = [
  'pending',
  'approved',
  'shipped',
  'received',
  'completed',
  'cancelled',
  'rejected',
] as const;

/**
 * Return Events Enum
 */
export const returnEventTypeEnum = [
  'request_created',
  'request_approved',
  'request_rejected',
  'return_label_generated',
  'return_shipped',
  'return_received',
  'inspection_started',
  'inspection_completed',
  'refund_initiated',
  'refund_completed',
  'exchange_shipped',
  'return_cancelled',
] as const;

/**
 * Return Requests Table
 * Main return request records
 */
export const returnRequests = sqliteTable(
  'return_requests',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    businessId: text('business_id'),
    status: text('status', { enum: returnRequestStatusEnum }).notNull().default('initiated'),
    reason: text('reason', { enum: returnReasonEnum }).notNull(),
    description: text('description'),
    initiatedAt: integer('initiated_at', { mode: 'timestamp' }).notNull(),
    approvedAt: integer('approved_at', { mode: 'timestamp' }),
    rejectedAt: integer('rejected_at', { mode: 'timestamp' }),
    rejectionReason: text('rejection_reason'),
    approvedBy: text('approved_by'), // admin user id
    returnDeadline: integer('return_deadline', { mode: 'timestamp' }),
    refundAmount: integer('refund_amount'), // in cents
    refundMethod: text('refund_method'), // wallet, original_payment, bank_transfer
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    orderIdIdx: index('return_requests_order_id_idx').on(table.orderId),
    userIdIdx: index('return_requests_user_id_idx').on(table.userId),
    statusIdx: index('return_requests_status_idx').on(table.status),
    createdAtIdx: index('return_requests_created_at_idx').on(table.createdAt),
  })
);

/**
 * Return Items Table
 * Individual items in a return request
 */
export const returnItems = sqliteTable(
  'return_items',
  {
    id: text('id').primaryKey(),
    returnRequestId: text('return_request_id').notNull(),
    orderId: text('order_id').notNull(),
    productId: text('product_id').notNull(),
    variantId: text('variant_id'),
    quantity: integer('quantity').notNull(),
    unitPrice: integer('unit_price').notNull(), // in cents
    totalPrice: integer('total_price').notNull(), // in cents
    reason: text('reason', { enum: returnReasonEnum }).notNull(),
    condition: text('condition').notNull(), // unopened, opened, used, damaged
    photos: text('photos'), // JSON array of URLs
    notes: text('notes'),
    inspectionStatus: text('inspection_status'), // pending, approved, rejected
    inspectionNotes: text('inspection_notes'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    returnRequestIdIdx: index('return_items_return_request_id_idx').on(table.returnRequestId),
    orderIdIdx: index('return_items_order_id_idx').on(table.orderId),
  })
);

/**
 * Refund Requests Table
 * Refund request records
 */
export const refundRequests = sqliteTable(
  'refund_requests',
  {
    id: text('id').primaryKey(),
    returnRequestId: text('return_request_id').notNull(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    amount: integer('amount').notNull(), // in cents
    currency: text('currency').notNull().default('MMK'),
    status: text('status', { enum: refundStatusEnum }).notNull().default('pending'),
    refundMethod: text('refund_method').notNull(), // wallet, original_payment, bank_transfer
    reason: text('reason').notNull(),
    requestedAt: integer('requested_at', { mode: 'timestamp' }).notNull(),
    approvedAt: integer('approved_at', { mode: 'timestamp' }),
    processedAt: integer('processed_at', { mode: 'timestamp' }),
    completedAt: integer('completed_at', { mode: 'timestamp' }),
    failureReason: text('failure_reason'),
    externalRefundId: text('external_refund_id'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    returnRequestIdIdx: index('refund_requests_return_request_id_idx').on(table.returnRequestId),
    orderIdIdx: index('refund_requests_order_id_idx').on(table.orderId),
    userIdIdx: index('refund_requests_user_id_idx').on(table.userId),
    statusIdx: index('refund_requests_status_idx').on(table.status),
  })
);

/**
 * Refund Transactions Table
 * Actual refund transactions
 */
export const refundTransactions = sqliteTable(
  'refund_transactions',
  {
    id: text('id').primaryKey(),
    refundRequestId: text('refund_request_id').notNull(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    amount: integer('amount').notNull(), // in cents
    currency: text('currency').notNull().default('MMK'),
    method: text('method').notNull(), // wallet, original_payment, bank_transfer
    status: text('status').notNull(), // pending, completed, failed
    walletTransactionId: text('wallet_transaction_id'),
    paymentRefundId: text('payment_refund_id'),
    bankDetails: text('bank_details'), // JSON object
    processedAt: integer('processed_at', { mode: 'timestamp' }),
    completedAt: integer('completed_at', { mode: 'timestamp' }),
    failureReason: text('failure_reason'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    refundRequestIdIdx: index('refund_transactions_refund_request_id_idx').on(table.refundRequestId),
    orderIdIdx: index('refund_transactions_order_id_idx').on(table.orderId),
    userIdIdx: index('refund_transactions_user_id_idx').on(table.userId),
    statusIdx: index('refund_transactions_status_idx').on(table.status),
  })
);

/**
 * Exchange Requests Table
 * Exchange request records
 */
export const exchangeRequests = sqliteTable(
  'exchange_requests',
  {
    id: text('id').primaryKey(),
    returnRequestId: text('return_request_id').notNull(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    businessId: text('business_id'),
    status: text('status', { enum: exchangeStatusEnum }).notNull().default('pending'),
    originalProductId: text('original_product_id').notNull(),
    originalVariantId: text('original_variant_id'),
    exchangeProductId: text('exchange_product_id').notNull(),
    exchangeVariantId: text('exchange_variant_id'),
    quantity: integer('quantity').notNull(),
    priceDifference: integer('price_difference'), // in cents (positive if exchange item is more expensive)
    reason: text('reason').notNull(),
    requestedAt: integer('requested_at', { mode: 'timestamp' }).notNull(),
    approvedAt: integer('approved_at', { mode: 'timestamp' }),
    shippedAt: integer('shipped_at', { mode: 'timestamp' }),
    receivedAt: integer('received_at', { mode: 'timestamp' }),
    completedAt: integer('completed_at', { mode: 'timestamp' }),
    trackingNumber: text('tracking_number'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    returnRequestIdIdx: index('exchange_requests_return_request_id_idx').on(table.returnRequestId),
    orderIdIdx: index('exchange_requests_order_id_idx').on(table.orderId),
    userIdIdx: index('exchange_requests_user_id_idx').on(table.userId),
    statusIdx: index('exchange_requests_status_idx').on(table.status),
  })
);

/**
 * Return Shipments Table
 * Return shipment tracking
 */
export const returnShipments = sqliteTable(
  'return_shipments',
  {
    id: text('id').primaryKey(),
    returnRequestId: text('return_request_id').notNull(),
    orderId: text('order_id').notNull(),
    provider: text('provider').notNull(), // shipping provider
    trackingNumber: text('tracking_number').unique(),
    externalTrackingId: text('external_tracking_id'),
    status: text('status').notNull(), // pending, shipped, in_transit, received, failed
    returnLabel: text('return_label'), // URL to return label
    pickupScheduled: integer('pickup_scheduled', { mode: 'timestamp' }),
    pickedUpAt: integer('picked_up_at', { mode: 'timestamp' }),
    receivedAt: integer('received_at', { mode: 'timestamp' }),
    failureReason: text('failure_reason'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    returnRequestIdIdx: index('return_shipments_return_request_id_idx').on(table.returnRequestId),
    orderIdIdx: index('return_shipments_order_id_idx').on(table.orderId),
    trackingIdx: index('return_shipments_tracking_idx').on(table.trackingNumber),
  })
);

/**
 * Return Events Table
 * Timeline of return events
 */
export const returnEvents = sqliteTable(
  'return_events',
  {
    id: text('id').primaryKey(),
    returnRequestId: text('return_request_id').notNull(),
    eventType: text('event_type', { enum: returnEventTypeEnum }).notNull(),
    actor: text('actor').notNull(), // system, user, admin, provider
    actorId: text('actor_id'),
    details: text('details'), // JSON object
    timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    returnRequestIdIdx: index('return_events_return_request_id_idx').on(table.returnRequestId),
    eventTypeIdx: index('return_events_event_type_idx').on(table.eventType),
  })
);

/**
 * Return Audit Logs Table
 * Comprehensive audit trail
 */
export const returnAuditLogs = sqliteTable(
  'return_audit_logs',
  {
    id: text('id').primaryKey(),
    returnRequestId: text('return_request_id'),
    refundRequestId: text('refund_request_id'),
    exchangeRequestId: text('exchange_request_id'),
    action: text('action').notNull(), // return_initiated, refund_approved, exchange_shipped, etc.
    actor: text('actor').notNull(), // system, user, admin
    actorId: text('actor_id'),
    details: text('details'), // JSON object
    severity: text('severity').notNull().default('info'), // info, warning, error, critical
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    returnRequestIdIdx: index('return_audit_logs_return_request_id_idx').on(table.returnRequestId),
    actionIdx: index('return_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('return_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Relations
 */
export const returnRequestsRelations = relations(returnRequests, ({ many }) => ({
  items: many(returnItems),
  refundRequests: many(refundRequests),
  exchangeRequests: many(exchangeRequests),
  returnShipments: many(returnShipments),
  events: many(returnEvents),
  auditLogs: many(returnAuditLogs),
}));

export const returnItemsRelations = relations(returnItems, ({ one }) => ({
  returnRequest: one(returnRequests, {
    fields: [returnItems.returnRequestId],
    references: [returnRequests.id],
  }),
}));

export const refundRequestsRelations = relations(refundRequests, ({ one, many }) => ({
  returnRequest: one(returnRequests, {
    fields: [refundRequests.returnRequestId],
    references: [returnRequests.id],
  }),
  transactions: many(refundTransactions),
}));

export const refundTransactionsRelations = relations(refundTransactions, ({ one }) => ({
  refundRequest: one(refundRequests, {
    fields: [refundTransactions.refundRequestId],
    references: [refundRequests.id],
  }),
}));

export const exchangeRequestsRelations = relations(exchangeRequests, ({ one }) => ({
  returnRequest: one(returnRequests, {
    fields: [exchangeRequests.returnRequestId],
    references: [returnRequests.id],
  }),
}));

export const returnShipmentsRelations = relations(returnShipments, ({ one }) => ({
  returnRequest: one(returnRequests, {
    fields: [returnShipments.returnRequestId],
    references: [returnRequests.id],
  }),
}));

export const returnEventsRelations = relations(returnEvents, ({ one }) => ({
  returnRequest: one(returnRequests, {
    fields: [returnEvents.returnRequestId],
    references: [returnRequests.id],
  }),
}));

export const returnAuditLogsRelations = relations(returnAuditLogs, ({ one }) => ({
  returnRequest: one(returnRequests, {
    fields: [returnAuditLogs.returnRequestId],
    references: [returnRequests.id],
  }),
}));
