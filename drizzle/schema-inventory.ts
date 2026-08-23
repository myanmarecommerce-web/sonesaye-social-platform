import {
  pgTable,
  text,
  timestamp,
  integer,
  varchar,
  index,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations, InferSelectModel } from 'drizzle-orm';
import { users, products, productVariants } from './schema';

// ============================================================================
// INVENTORY ENUMS
// ============================================================================

export const inventoryStatusEnum = pgEnum('inventory_status', [
  'active',
  'low_stock',
  'out_of_stock',
  'overstock',
  'discontinued',
]);

export const stockActionEnum = pgEnum('stock_action', [
  'stock_in',
  'stock_out',
  'adjustment',
  'transfer',
  'reserve',
  'release',
  'return',
  'damage',
]);

// ============================================================================
// INVENTORY TABLE
// ============================================================================

export const inventory = pgTable(
  'inventory',
  {
    id: text('id').primaryKey(),
    
    // Product Reference
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    
    // Variant Reference (optional - for variant-specific inventory)
    variantId: text('variant_id').references(() => productVariants.id, {
      onDelete: 'set null',
    }),
    
    // Business Reference
    businessId: text('business_id').notNull(),
    
    // Stock Levels
    currentStock: integer('current_stock').default(0).notNull(),
    reservedStock: integer('reserved_stock').default(0).notNull(),
    availableStock: integer('available_stock').default(0).notNull(),
    
    // Stock Thresholds
    lowStockThreshold: integer('low_stock_threshold').default(10),
    reorderQuantity: integer('reorder_quantity').default(50),
    maxStockLevel: integer('max_stock_level').default(1000),
    
    // Status
    status: inventoryStatusEnum('status').default('active').notNull(),
    
    // Warehouse Location (for future warehouse support)
    warehouseId: text('warehouse_id'),
    warehouseLocation: varchar('warehouse_location', { length: 255 }),
    
    // Last Stock Count
    lastStockCountAt: timestamp('last_stock_count_at'),
    lastStockCountBy: text('last_stock_count_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    productIdIdx: index('idx_inventory_product_id').on(table.productId),
    variantIdIdx: index('idx_inventory_variant_id').on(table.variantId),
    businessIdIdx: index('idx_inventory_business_id').on(table.businessId),
    statusIdx: index('idx_inventory_status').on(table.status),
    warehouseIdIdx: index('idx_inventory_warehouse_id').on(table.warehouseId),
  }),
);

export type Inventory = InferSelectModel<typeof inventory>;

// ============================================================================
// INVENTORY HISTORY TABLE
// ============================================================================

export const inventoryHistory = pgTable(
  'inventory_history',
  {
    id: text('id').primaryKey(),
    
    // Inventory Reference
    inventoryId: text('inventory_id')
      .notNull()
      .references(() => inventory.id, { onDelete: 'cascade' }),
    
    // Product Reference (for quick lookup)
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    
    // Business Reference
    businessId: text('business_id').notNull(),
    
    // Action Details
    action: stockActionEnum('action').notNull(),
    quantity: integer('quantity').notNull(),
    reason: varchar('reason', { length: 255 }),
    
    // Stock Snapshots
    previousStock: integer('previous_stock').notNull(),
    newStock: integer('new_stock').notNull(),
    previousReserved: integer('previous_reserved').default(0),
    newReserved: integer('new_reserved').default(0),
    
    // User Information
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    userName: varchar('user_name', { length: 255 }),
    
    // Notes & Metadata
    notes: text('notes'),
    metadata: jsonb('metadata'),
    
    // Reference IDs (for linking to orders, returns, etc.)
    referenceType: varchar('reference_type', { length: 50 }), // 'order', 'return', 'adjustment', etc.
    referenceId: text('reference_id'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    inventoryIdIdx: index('idx_inventory_history_inventory_id').on(table.inventoryId),
    productIdIdx: index('idx_inventory_history_product_id').on(table.productId),
    businessIdIdx: index('idx_inventory_history_business_id').on(table.businessId),
    actionIdx: index('idx_inventory_history_action').on(table.action),
    userIdIdx: index('idx_inventory_history_user_id').on(table.userId),
    createdAtIdx: index('idx_inventory_history_created_at').on(table.createdAt),
    referenceIdx: index('idx_inventory_history_reference').on(
      table.referenceType,
      table.referenceId,
    ),
  }),
);

export type InventoryHistory = InferSelectModel<typeof inventoryHistory>;

// ============================================================================
// INVENTORY RESERVED STOCK TABLE
// ============================================================================

export const inventoryReservedStock = pgTable(
  'inventory_reserved_stock',
  {
    id: text('id').primaryKey(),
    
    // Inventory Reference
    inventoryId: text('inventory_id')
      .notNull()
      .references(() => inventory.id, { onDelete: 'cascade' }),
    
    // Product Reference
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    
    // Business Reference
    businessId: text('business_id').notNull(),
    
    // Reserved Details
    quantity: integer('quantity').notNull(),
    reason: varchar('reason', { length: 255 }), // 'order', 'hold', 'pending', etc.
    
    // Reference IDs
    referenceType: varchar('reference_type', { length: 50 }), // 'order', 'quote', etc.
    referenceId: text('reference_id'),
    
    // User Information
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    
    // Status
    isActive: integer('is_active').default(1),
    
    // Expiration
    expiresAt: timestamp('expires_at'),
    
    // Notes
    notes: text('notes'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    inventoryIdIdx: index('idx_inventory_reserved_stock_inventory_id').on(table.inventoryId),
    productIdIdx: index('idx_inventory_reserved_stock_product_id').on(table.productId),
    businessIdIdx: index('idx_inventory_reserved_stock_business_id').on(table.businessId),
    referenceIdx: index('idx_inventory_reserved_stock_reference').on(
      table.referenceType,
      table.referenceId,
    ),
    expiresAtIdx: index('idx_inventory_reserved_stock_expires_at').on(table.expiresAt),
  }),
);

export type InventoryReservedStock = InferSelectModel<typeof inventoryReservedStock>;

// ============================================================================
// INVENTORY ALERTS TABLE
// ============================================================================

export const inventoryAlerts = pgTable(
  'inventory_alerts',
  {
    id: text('id').primaryKey(),
    
    // Inventory Reference
    inventoryId: text('inventory_id')
      .notNull()
      .references(() => inventory.id, { onDelete: 'cascade' }),
    
    // Product Reference
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    
    // Business Reference
    businessId: text('business_id').notNull(),
    
    // Alert Details
    alertType: varchar('alert_type', { length: 50 }).notNull(), // 'low_stock', 'out_of_stock', 'overstock', 'expiring'
    severity: varchar('severity', { length: 50 }).default('warning'), // 'critical', 'warning', 'info'
    message: text('message').notNull(),
    
    // Alert Status
    isActive: integer('is_active').default(1),
    isAcknowledged: integer('is_acknowledged').default(0),
    acknowledgedAt: timestamp('acknowledged_at'),
    acknowledgedBy: text('acknowledged_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    inventoryIdIdx: index('idx_inventory_alerts_inventory_id').on(table.inventoryId),
    productIdIdx: index('idx_inventory_alerts_product_id').on(table.productId),
    businessIdIdx: index('idx_inventory_alerts_business_id').on(table.businessId),
    alertTypeIdx: index('idx_inventory_alerts_alert_type').on(table.alertType),
    severityIdx: index('idx_inventory_alerts_severity').on(table.severity),
    isActiveIdx: index('idx_inventory_alerts_is_active').on(table.isActive),
  }),
);

export type InventoryAlert = InferSelectModel<typeof inventoryAlerts>;

// Note: Warehouses table is defined in schema-marketplace.ts
// Reusing existing warehouses table for inventory management

// ============================================================================
// RELATIONS
// ============================================================================

export const inventoryRelations = relations(inventory, ({ one, many }) => ({
  product: one(products, {
    fields: [inventory.productId],
    references: [products.id],
  }),
  variant: one(productVariants, {
    fields: [inventory.variantId],
    references: [productVariants.id],
  }),
  lastCountedBy: one(users, {
    fields: [inventory.lastStockCountBy],
    references: [users.id],
  }),
  history: many(inventoryHistory),
  reservedStock: many(inventoryReservedStock),
  alerts: many(inventoryAlerts),
}));

export const inventoryHistoryRelations = relations(inventoryHistory, ({ one }) => ({
  inventory: one(inventory, {
    fields: [inventoryHistory.inventoryId],
    references: [inventory.id],
  }),
  product: one(products, {
    fields: [inventoryHistory.productId],
    references: [products.id],
  }),
  user: one(users, {
    fields: [inventoryHistory.userId],
    references: [users.id],
  }),
}));

export const inventoryReservedStockRelations = relations(
  inventoryReservedStock,
  ({ one }) => ({
    inventory: one(inventory, {
      fields: [inventoryReservedStock.inventoryId],
      references: [inventory.id],
    }),
    product: one(products, {
      fields: [inventoryReservedStock.productId],
      references: [products.id],
    }),
    user: one(users, {
      fields: [inventoryReservedStock.userId],
      references: [users.id],
    }),
  }),
);

export const inventoryAlertsRelations = relations(inventoryAlerts, ({ one }) => ({
  inventory: one(inventory, {
    fields: [inventoryAlerts.inventoryId],
    references: [inventory.id],
  }),
  product: one(products, {
    fields: [inventoryAlerts.productId],
    references: [products.id],
  }),
  acknowledgedByUser: one(users, {
    fields: [inventoryAlerts.acknowledgedBy],
    references: [users.id],
  }),
}));

// Warehouses relations are defined in schema-marketplace.ts
