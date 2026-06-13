import {
  pgTable,
  text,
  integer,
  decimal,
  timestamp,
  boolean,
  uuid,
  jsonb,
  index,
  foreignKey,
  unique,
  pgEnum,
} from 'drizzle-orm/pg-core';

// Enums
export const customerStatusEnum = pgEnum('customer_status', ['active', 'inactive', 'prospect', 'lost']);
export const leadStatusEnum = pgEnum('lead_status', ['new', 'contacted', 'qualified', 'converted', 'lost']);
export const inventoryStatusEnum = pgEnum('inventory_status', ['in_stock', 'low_stock', 'out_of_stock', 'discontinued']);
export const transactionTypeEnum = pgEnum('transaction_type', ['income', 'expense', 'transfer']);
export const accountTypeEnum = pgEnum('account_type', ['asset', 'liability', 'equity', 'revenue', 'expense']);

// CRM Tables
export const customers = pgTable(
  'crm_customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    name: text('name').notNull(),
    email: text('email'),
    phone: text('phone'),
    address: text('address'),
    city: text('city'),
    state: text('state'),
    country: text('country'),
    postalCode: text('postal_code'),
    status: customerStatusEnum('status').default('active'),
    segment: text('segment'), // VIP, Regular, Inactive
    totalPurchases: decimal('total_purchases', { precision: 12, scale: 2 }).default('0'),
    totalSpent: decimal('total_spent', { precision: 12, scale: 2 }).default('0'),
    lastPurchaseDate: timestamp('last_purchase_date'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('idx_customers_user_id').on(table.userId),
    index('idx_customers_email').on(table.email),
    index('idx_customers_status').on(table.status),
  ]
);

export const leads = pgTable(
  'crm_leads',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone'),
    company: text('company'),
    status: leadStatusEnum('status').default('new'),
    source: text('source'), // Website, Social, Referral, etc.
    notes: text('notes'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('idx_leads_user_id').on(table.userId),
    index('idx_leads_status').on(table.status),
    index('idx_leads_email').on(table.email),
  ]
);

export const customerActivity = pgTable(
  'crm_customer_activity',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id').notNull(),
    activityType: text('activity_type').notNull(), // purchase, message, call, email, etc.
    description: text('description'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('idx_customer_activity_customer_id').on(table.customerId),
    index('idx_customer_activity_type').on(table.activityType),
  ]
);

export const customerNotes = pgTable(
  'crm_customer_notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id').notNull(),
    content: text('content').notNull(),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [index('idx_customer_notes_customer_id').on(table.customerId)]
);

// Inventory Tables
export const inventory = pgTable(
  'inventory_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    productId: uuid('product_id').notNull(),
    warehouseId: uuid('warehouse_id'),
    quantity: integer('quantity').default(0),
    reorderLevel: integer('reorder_level').default(10),
    reorderQuantity: integer('reorder_quantity').default(50),
    status: inventoryStatusEnum('status').default('in_stock'),
    lastRestockDate: timestamp('last_restock_date'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('idx_inventory_user_id').on(table.userId),
    index('idx_inventory_product_id').on(table.productId),
    index('idx_inventory_warehouse_id').on(table.warehouseId),
    index('idx_inventory_status').on(table.status),
  ]
);

export const warehouses = pgTable(
  'inventory_warehouses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    name: text('name').notNull(),
    address: text('address'),
    city: text('city'),
    state: text('state'),
    country: text('country'),
    capacity: integer('capacity'),
    currentUtilization: integer('current_utilization').default(0),
    isDefault: boolean('is_default').default(false),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('idx_warehouses_user_id').on(table.userId),
    unique('idx_warehouses_user_default').on(table.userId, table.isDefault),
  ]
);

export const stockMovements = pgTable(
  'inventory_stock_movements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    inventoryId: uuid('inventory_id').notNull(),
    movementType: text('movement_type').notNull(), // in, out, adjustment, transfer
    quantity: integer('quantity').notNull(),
    reason: text('reason'),
    reference: text('reference'), // Order ID, etc.
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('idx_stock_movements_inventory_id').on(table.inventoryId)]
);

// Accounting Tables
export const accounts = pgTable(
  'accounting_accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    code: text('code').notNull(), // Account code
    name: text('name').notNull(),
    type: accountTypeEnum('type').notNull(),
    balance: decimal('balance', { precision: 12, scale: 2 }).default('0'),
    description: text('description'),
    isActive: boolean('is_active').default(true),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('idx_accounts_user_id').on(table.userId),
    index('idx_accounts_type').on(table.type),
    unique('idx_accounts_user_code').on(table.userId, table.code),
  ]
);

export const journalEntries = pgTable(
  'accounting_journal_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    date: timestamp('date').notNull(),
    description: text('description'),
    reference: text('reference'), // Invoice, Receipt, etc.
    totalDebit: decimal('total_debit', { precision: 12, scale: 2 }).default('0'),
    totalCredit: decimal('total_credit', { precision: 12, scale: 2 }).default('0'),
    status: text('status').default('draft'), // draft, posted
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('idx_journal_entries_user_id').on(table.userId),
    index('idx_journal_entries_date').on(table.date),
    index('idx_journal_entries_status').on(table.status),
  ]
);

export const journalLines = pgTable(
  'accounting_journal_lines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    journalEntryId: uuid('journal_entry_id').notNull(),
    accountId: uuid('account_id').notNull(),
    debit: decimal('debit', { precision: 12, scale: 2 }).default('0'),
    credit: decimal('credit', { precision: 12, scale: 2 }).default('0'),
    description: text('description'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('idx_journal_lines_journal_entry_id').on(table.journalEntryId)]
);

export const transactions = pgTable(
  'accounting_transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    type: transactionTypeEnum('type').notNull(),
    amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
    description: text('description'),
    category: text('category'),
    date: timestamp('date').notNull(),
    reference: text('reference'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('idx_transactions_user_id').on(table.userId),
    index('idx_transactions_type').on(table.type),
    index('idx_transactions_date').on(table.date),
  ]
);

// Sales Tables
export const salesOrders = pgTable(
  'sales_orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    customerId: uuid('customer_id'),
    orderNumber: text('order_number').notNull(),
    totalAmount: decimal('total_amount', { precision: 12, scale: 2 }).default('0'),
    taxAmount: decimal('tax_amount', { precision: 12, scale: 2 }).default('0'),
    discountAmount: decimal('discount_amount', { precision: 12, scale: 2 }).default('0'),
    status: text('status').default('pending'), // pending, confirmed, shipped, delivered, cancelled
    orderDate: timestamp('order_date').defaultNow(),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('idx_sales_orders_user_id').on(table.userId),
    index('idx_sales_orders_customer_id').on(table.customerId),
    index('idx_sales_orders_status').on(table.status),
    unique('idx_sales_orders_number').on(table.userId, table.orderNumber),
  ]
);

export const salesOrderItems = pgTable(
  'sales_order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id').notNull(),
    productId: uuid('product_id').notNull(),
    quantity: integer('quantity').notNull(),
    unitPrice: decimal('unit_price', { precision: 12, scale: 2 }).notNull(),
    totalPrice: decimal('total_price', { precision: 12, scale: 2 }).notNull(),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('idx_sales_order_items_order_id').on(table.orderId)]
);

// Analytics Tables
export const businessMetrics = pgTable(
  'analytics_business_metrics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    date: timestamp('date').notNull(),
    totalRevenue: decimal('total_revenue', { precision: 12, scale: 2 }).default('0'),
    totalExpenses: decimal('total_expenses', { precision: 12, scale: 2 }).default('0'),
    totalOrders: integer('total_orders').default(0),
    totalCustomers: integer('total_customers').default(0),
    averageOrderValue: decimal('average_order_value', { precision: 12, scale: 2 }).default('0'),
    conversionRate: decimal('conversion_rate', { precision: 5, scale: 2 }).default('0'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('idx_business_metrics_user_id').on(table.userId),
    index('idx_business_metrics_date').on(table.date),
  ]
);

export const productAnalytics = pgTable(
  'analytics_product_analytics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    productId: uuid('product_id').notNull(),
    date: timestamp('date').notNull(),
    views: integer('views').default(0),
    clicks: integer('clicks').default(0),
    purchases: integer('purchases').default(0),
    revenue: decimal('revenue', { precision: 12, scale: 2 }).default('0'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('idx_product_analytics_user_id').on(table.userId),
    index('idx_product_analytics_product_id').on(table.productId),
    index('idx_product_analytics_date').on(table.date),
  ]
);

export const customerAnalytics = pgTable(
  'analytics_customer_analytics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    customerId: uuid('customer_id').notNull(),
    date: timestamp('date').notNull(),
    purchases: integer('purchases').default(0),
    revenue: decimal('revenue', { precision: 12, scale: 2 }).default('0'),
    lastPurchaseDate: timestamp('last_purchase_date'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('idx_customer_analytics_user_id').on(table.userId),
    index('idx_customer_analytics_customer_id').on(table.customerId),
    index('idx_customer_analytics_date').on(table.date),
  ]
);
