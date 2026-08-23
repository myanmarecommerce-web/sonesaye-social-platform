/**
 * Universal Live Platform & Mini Program Schema
 * Live commerce, mini programs, and real-time interactions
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
 * Live Session Status Enum
 */
export const liveSessionStatusEnum = [
  'scheduled',
  'live',
  'paused',
  'ended',
  'cancelled',
  'archived',
] as const;

/**
 * Mini Program Type Enum
 */
export const miniProgramTypeEnum = [
  'store',
  'restaurant',
  'hotel',
  'travel',
  'ticket_booking',
  'event_registration',
  'donation',
  'healthcare',
  'education',
  'government',
  'erp',
  'crm',
  'custom',
] as const;

/**
 * Interaction Type Enum
 */
export const interactionTypeEnum = [
  'chat',
  'like',
  'comment',
  'emoji_reaction',
  'poll',
  'qa',
  'raise_hand',
  'guest_request',
] as const;

/**
 * Live Sessions Table
 */
export const liveSessions = sqliteTable(
  'live_sessions',
  {
    id: text('id').primaryKey(),
    hostId: text('host_id').notNull(),
    businessId: text('business_id').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    thumbnailUrl: text('thumbnail_url'),
    status: text('status', { enum: liveSessionStatusEnum }).notNull().default('scheduled'),
    viewerCount: integer('viewer_count').default(0),
    peakViewerCount: integer('peak_viewer_count').default(0),
    startTime: integer('start_time', { mode: 'timestamp' }).notNull(),
    endTime: integer('end_time', { mode: 'timestamp' }),
    duration: integer('duration'), // in seconds
    category: text('category'),
    tags: text('tags'), // JSON array
    pinnedProducts: text('pinned_products'), // JSON array
    flashSaleId: text('flash_sale_id'),
    isPublic: integer('is_public', { mode: 'boolean' }).default(true),
    allowComments: integer('allow_comments', { mode: 'boolean' }).default(true),
    allowSharing: integer('allow_sharing', { mode: 'boolean' }).default(true),
    recordingUrl: text('recording_url'),
    replayUrl: text('replay_url'),
    totalSalesAmount: integer('total_sales_amount').default(0),
    totalOrdersCount: integer('total_orders_count').default(0),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    hostIdIdx: index('live_sessions_host_id_idx').on(table.hostId),
    businessIdIdx: index('live_sessions_business_id_idx').on(table.businessId),
    statusIdx: index('live_sessions_status_idx').on(table.status),
    startTimeIdx: index('live_sessions_start_time_idx').on(table.startTime),
  })
);

/**
 * Live Viewers Table
 */
export const liveViewers = sqliteTable(
  'live_viewers',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    userId: text('user_id').notNull(),
    joinedAt: integer('joined_at', { mode: 'timestamp' }).notNull(),
    leftAt: integer('left_at', { mode: 'timestamp' }),
    watchDuration: integer('watch_duration'), // in seconds
    interactionCount: integer('interaction_count').default(0),
    purchaseCount: integer('purchase_count').default(0),
    purchaseAmount: integer('purchase_amount').default(0),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    sessionIdIdx: index('live_viewers_session_id_idx').on(table.sessionId),
    userIdIdx: index('live_viewers_user_id_idx').on(table.userId),
  })
);

/**
 * Live Interactions Table
 */
export const liveInteractions = sqliteTable(
  'live_interactions',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    userId: text('user_id').notNull(),
    type: text('type', { enum: interactionTypeEnum }).notNull(),
    content: text('content'),
    metadata: text('metadata'), // JSON object
    likeCount: integer('like_count').default(0),
    replyCount: integer('reply_count').default(0),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    sessionIdIdx: index('live_interactions_session_id_idx').on(table.sessionId),
    userIdIdx: index('live_interactions_user_id_idx').on(table.userId),
    typeIdx: index('live_interactions_type_idx').on(table.type),
  })
);

/**
 * Live Pinned Products Table
 */
export const livePinnedProducts = sqliteTable(
  'live_pinned_products',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    productId: text('product_id').notNull(),
    variantId: text('variant_id'),
    position: integer('position').default(0),
    flashSalePrice: integer('flash_sale_price'),
    flashSaleDiscount: real('flash_sale_discount'),
    inventory: integer('inventory'),
    soldCount: integer('sold_count').default(0),
    isPinned: integer('is_pinned', { mode: 'boolean' }).default(true),
    pinnedAt: integer('pinned_at', { mode: 'timestamp' }).notNull(),
    unpinnedAt: integer('unpinned_at', { mode: 'timestamp' }),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    sessionIdIdx: index('live_pinned_products_session_id_idx').on(table.sessionId),
    productIdIdx: index('live_pinned_products_product_id_idx').on(table.productId),
  })
);

/**
 * Mini Programs Table
 */
export const miniPrograms = sqliteTable(
  'mini_programs',
  {
    id: text('id').primaryKey(),
    developerId: text('developer_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    type: text('type', { enum: miniProgramTypeEnum }).notNull(),
    version: text('version').default('1.0.0'),
    iconUrl: text('icon_url'),
    thumbnailUrl: text('thumbnail_url'),
    entryPoint: text('entry_point').notNull(), // URL or path
    permissions: text('permissions'), // JSON array
    isPublished: integer('is_published', { mode: 'boolean' }).default(false),
    isVerified: integer('is_verified', { mode: 'boolean' }).default(false),
    downloadCount: integer('download_count').default(0),
    rating: real('rating').default(0),
    reviewCount: integer('review_count').default(0),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    developerIdIdx: index('mini_programs_developer_id_idx').on(table.developerId),
    typeIdx: index('mini_programs_type_idx').on(table.type),
    publishedIdx: index('mini_programs_published_idx').on(table.isPublished),
  })
);

/**
 * Mini Program Instances Table
 * Instances of mini programs in live sessions
 */
export const miniProgramInstances = sqliteTable(
  'mini_program_instances',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    miniProgramId: text('mini_program_id').notNull(),
    hostId: text('host_id').notNull(),
    title: text('title'),
    isActive: integer('is_active', { mode: 'boolean' }).default(true),
    viewerCount: integer('viewer_count').default(0),
    metadata: text('metadata'), // JSON object
    attachedAt: integer('attached_at', { mode: 'timestamp' }).notNull(),
    detachedAt: integer('detached_at', { mode: 'timestamp' }),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    sessionIdIdx: index('mini_program_instances_session_id_idx').on(table.sessionId),
    miniProgramIdIdx: index('mini_program_instances_mini_program_id_idx').on(table.miniProgramId),
  })
);

/**
 * Live Sharing Table
 */
export const liveSharing = sqliteTable(
  'live_sharing',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    userId: text('user_id').notNull(),
    shareType: text('share_type').notNull(), // friend, group, story, page, qr_code, deep_link
    targetId: text('target_id'), // group_id, page_id, story_id, etc.
    shareUrl: text('share_url'),
    qrCodeUrl: text('qr_code_url'),
    deepLink: text('deep_link'),
    viewCount: integer('view_count').default(0),
    clickCount: integer('click_count').default(0),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    sessionIdIdx: index('live_sharing_session_id_idx').on(table.sessionId),
    userIdIdx: index('live_sharing_user_id_idx').on(table.userId),
  })
);

/**
 * Live Commerce Orders Table
 */
export const liveCommerceOrders = sqliteTable(
  'live_commerce_orders',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    totalAmount: integer('total_amount').notNull(),
    discountAmount: integer('discount_amount').default(0),
    flashSaleDiscount: integer('flash_sale_discount').default(0),
    couponDiscount: integer('coupon_discount').default(0),
    pointsUsed: integer('points_used').default(0),
    walletUsed: integer('wallet_used').default(0),
    paymentMethod: text('payment_method'),
    status: text('status').default('pending'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    sessionIdIdx: index('live_commerce_orders_session_id_idx').on(table.sessionId),
    orderIdIdx: index('live_commerce_orders_order_id_idx').on(table.orderId),
    userIdIdx: index('live_commerce_orders_user_id_idx').on(table.userId),
  })
);

/**
 * Live Platform Audit Logs Table
 */
export const livePlatformAuditLogs = sqliteTable(
  'live_platform_audit_logs',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id'),
    miniProgramId: text('mini_program_id'),
    action: text('action').notNull(),
    actor: text('actor').notNull(), // system, user, admin, host
    actorId: text('actor_id'),
    details: text('details'), // JSON object
    severity: text('severity').notNull().default('info'),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    sessionIdIdx: index('live_platform_audit_logs_session_id_idx').on(table.sessionId),
    actionIdx: index('live_platform_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('live_platform_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Relations
 */
export const liveSessionsRelations = relations(liveSessions, ({ many }) => ({
  viewers: many(liveViewers),
  interactions: many(liveInteractions),
  pinnedProducts: many(livePinnedProducts),
  miniProgramInstances: many(miniProgramInstances),
  sharing: many(liveSharing),
  commerceOrders: many(liveCommerceOrders),
}));

export const liveViewersRelations = relations(liveViewers, ({ one }) => ({
  session: one(liveSessions, {
    fields: [liveViewers.sessionId],
    references: [liveSessions.id],
  }),
}));

export const liveInteractionsRelations = relations(liveInteractions, ({ one }) => ({
  session: one(liveSessions, {
    fields: [liveInteractions.sessionId],
    references: [liveSessions.id],
  }),
}));

export const livePinnedProductsRelations = relations(livePinnedProducts, ({ one }) => ({
  session: one(liveSessions, {
    fields: [livePinnedProducts.sessionId],
    references: [liveSessions.id],
  }),
}));

export const miniProgramInstancesRelations = relations(miniProgramInstances, ({ one }) => ({
  session: one(liveSessions, {
    fields: [miniProgramInstances.sessionId],
    references: [liveSessions.id],
  }),
  miniProgram: one(miniPrograms, {
    fields: [miniProgramInstances.miniProgramId],
    references: [miniPrograms.id],
  }),
}));

export const liveSharingRelations = relations(liveSharing, ({ one }) => ({
  session: one(liveSessions, {
    fields: [liveSharing.sessionId],
    references: [liveSessions.id],
  }),
}));

export const liveCommerceOrdersRelations = relations(liveCommerceOrders, ({ one }) => ({
  session: one(liveSessions, {
    fields: [liveCommerceOrders.sessionId],
    references: [liveSessions.id],
  }),
}));
