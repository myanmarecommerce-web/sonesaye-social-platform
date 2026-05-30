import {
  pgTable,
  text,
  integer,
  decimal,
  boolean,
  timestamp,
  uuid,
  jsonb,
  varchar,
  index,
  foreignKey,
  unique,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

/**
 * Marketplace Foundation Schema
 * Designed for ERP, inventory, invoicing, and live selling integration
 */

// ============================================================================
// PRODUCT CORE TABLES
// ============================================================================

/**
 * Product Categories - Hierarchical structure for taxonomy
 */
export const productCategories = pgTable(
  'product_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    description: text('description'),
    parentId: uuid('parent_id'),
    image: text('image'), // Category image URL
    displayOrder: integer('display_order').default(0),
    isActive: boolean('is_active').default(true),
    metadata: jsonb('metadata'), // Future: SEO, analytics
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    parentIdIdx: index('marketplace_category_parent_id_idx').on(table.parentId),
    slugIdx: index('marketplace_category_slug_idx').on(table.slug),
    activeIdx: index('marketplace_category_active_idx').on(table.isActive),
  })
);

/**
 * Products - Main product table
 */
export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sellerId: uuid('seller_id').notNull(), // Links to user (seller)
    categoryId: uuid('category_id').notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull(),
    description: text('description'),
    shortDescription: varchar('short_description', { length: 500 }),
    
    // Pricing
    basePrice: decimal('base_price', { precision: 12, scale: 2 }).notNull(),
    compareAtPrice: decimal('compare_at_price', { precision: 12, scale: 2 }), // Original price
    costPrice: decimal('cost_price', { precision: 12, scale: 2 }), // For ERP
    
    // Inventory
    sku: varchar('sku', { length: 100 }).unique(),
    barcode: varchar('barcode', { length: 100 }),
    totalStock: integer('total_stock').default(0),
    reservedStock: integer('reserved_stock').default(0), // For pending orders
    availableStock: integer('available_stock').default(0), // totalStock - reservedStock
    lowStockThreshold: integer('low_stock_threshold').default(10),
    
    // Media
    primaryImage: text('primary_image'),
    images: jsonb('images').default([]), // Array of image URLs
    videos: jsonb('videos').default([]), // Array of video URLs
    
    // Status & Visibility
    status: varchar('status', { length: 50 }).default('draft'), // draft, active, archived
    visibility: varchar('visibility', { length: 50 }).default('public'), // public, private, unlisted
    isFeatured: boolean('is_featured').default(false),
    isSponsored: boolean('is_sponsored').default(false), // For sponsored products
    
    // Verification & Trust
    isVerified: boolean('is_verified').default(false),
    verificationBadge: varchar('verification_badge', { length: 50 }), // authentic, official, etc
    
    // Ratings & Reviews (denormalized for performance)
    averageRating: decimal('average_rating', { precision: 3, scale: 2 }).default('0'),
    reviewCount: integer('review_count').default(0),
    
    // Analytics (denormalized for quick access)
    viewCount: integer('view_count').default(0),
    purchaseCount: integer('purchase_count').default(0),
    wishlistCount: integer('wishlist_count').default(0),
    
    // Metadata for future features
    metadata: jsonb('metadata'), // SEO, analytics, custom fields
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    publishedAt: timestamp('published_at'),
  },
  (table) => ({
    sellerIdx: index('product_seller_id_idx').on(table.sellerId),
    categoryIdx: index('product_category_id_idx').on(table.categoryId),
    slugIdx: index('product_slug_idx').on(table.slug),
    skuIdx: index('product_sku_idx').on(table.sku),
    statusIdx: index('product_status_idx').on(table.status),
    visibilityIdx: index('product_visibility_idx').on(table.visibility),
    isFeaturedIdx: index('product_featured_idx').on(table.isFeatured),
    ratingIdx: index('product_rating_idx').on(table.averageRating),
  })
);

/**
 * Product Variants - For products with different options (size, color, etc)
 */
export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id').notNull(),
    name: varchar('name', { length: 255 }).notNull(), // e.g., "Red - Large"
    sku: varchar('sku', { length: 100 }).unique(),
    barcode: varchar('barcode', { length: 100 }),
    
    // Variant attributes
    attributes: jsonb('attributes').notNull(), // { color: 'red', size: 'large' }
    
    // Pricing
    price: decimal('price', { precision: 12, scale: 2 }).notNull(),
    compareAtPrice: decimal('compare_at_price', { precision: 12, scale: 2 }),
    costPrice: decimal('cost_price', { precision: 12, scale: 2 }),
    
    // Inventory
    stock: integer('stock').default(0),
    reservedStock: integer('reserved_stock').default(0),
    availableStock: integer('available_stock').default(0),
    
    // Media
    image: text('image'),
    images: jsonb('images').default([]),
    
    // Status
    isActive: boolean('is_active').default(true),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    productIdx: index('variant_product_id_idx').on(table.productId),
    skuIdx: index('variant_sku_idx').on(table.sku),
    activeIdx: index('variant_active_idx').on(table.isActive),
  })
);

/**
 * Product Attributes - Reusable attribute definitions
 */
export const productAttributes = pgTable(
  'product_attributes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    type: varchar('type', { length: 50 }).notNull(), // text, select, multiselect, color, size
    values: jsonb('values'), // Predefined values for select type
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    nameIdx: index('attribute_name_idx').on(table.name),
  })
);

// ============================================================================
// INVENTORY & WAREHOUSE TABLES (ERP Ready)
// ============================================================================

/**
 * Warehouses - For multi-warehouse inventory management
 */
export const warehouses = pgTable(
  'warehouses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sellerId: uuid('seller_id').notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    address: text('address'),
    city: varchar('city', { length: 100 }),
    state: varchar('state', { length: 100 }),
    country: varchar('country', { length: 100 }),
    zipCode: varchar('zip_code', { length: 20 }),
    isDefault: boolean('is_default').default(false),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    sellerIdx: index('warehouse_seller_id_idx').on(table.sellerId),
    defaultIdx: index('warehouse_default_idx').on(table.isDefault),
  })
);

/**
 * Warehouse Stock - Inventory per warehouse
 */
export const warehouseStock = pgTable(
  'warehouse_stock',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    warehouseId: uuid('warehouse_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    quantity: integer('quantity').default(0),
    reservedQuantity: integer('reserved_quantity').default(0),
    availableQuantity: integer('available_quantity').default(0),
    lastCountedAt: timestamp('last_counted_at'),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    warehouseIdx: index('stock_warehouse_id_idx').on(table.warehouseId),
    variantIdx: index('stock_variant_id_idx').on(table.variantId),
    unique_warehouse_variant: unique('unique_warehouse_variant').on(
      table.warehouseId,
      table.variantId
    ),
  })
);

/**
 * Stock Movements - For inventory tracking and auditing
 */
export const stockMovements = pgTable(
  'stock_movements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    warehouseId: uuid('warehouse_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    type: varchar('type', { length: 50 }).notNull(), // in, out, adjustment, return
    quantity: integer('quantity').notNull(),
    reference: varchar('reference', { length: 100 }), // Order ID, Invoice ID, etc
    notes: text('notes'),
    createdBy: uuid('created_by'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    warehouseIdx: index('movement_warehouse_id_idx').on(table.warehouseId),
    variantIdx: index('movement_variant_id_idx').on(table.variantId),
    typeIdx: index('movement_type_idx').on(table.type),
    createdAtIdx: index('movement_created_at_idx').on(table.createdAt),
  })
);

// ============================================================================
// ORDERS & INVOICING TABLES (Invoice Ready)
// ============================================================================

/**
 * Orders - Main order table
 */
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderNumber: varchar('order_number', { length: 50 }).unique().notNull(),
    buyerId: uuid('buyer_id').notNull(),
    sellerId: uuid('seller_id').notNull(),
    
    // Order details
    status: varchar('status', { length: 50 }).default('pending'), // pending, confirmed, shipped, delivered, cancelled
    paymentStatus: varchar('payment_status', { length: 50 }).default('pending'), // pending, paid, failed
    shippingStatus: varchar('shipping_status', { length: 50 }).default('pending'), // pending, shipped, delivered
    
    // Pricing
    subtotal: decimal('subtotal', { precision: 12, scale: 2 }).notNull(),
    taxAmount: decimal('tax_amount', { precision: 12, scale: 2 }).default('0'),
    shippingCost: decimal('shipping_cost', { precision: 12, scale: 2 }).default('0'),
    discountAmount: decimal('discount_amount', { precision: 12, scale: 2 }).default('0'),
    totalAmount: decimal('total_amount', { precision: 12, scale: 2 }).notNull(),
    
    // Shipping
    shippingAddress: jsonb('shipping_address'),
    billingAddress: jsonb('billing_address'),
    
    // Invoice
    invoiceNumber: varchar('invoice_number', { length: 50 }),
    invoiceUrl: text('invoice_url'),
    qrInvoiceUrl: text('qr_invoice_url'), // For QR invoice support
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    shippedAt: timestamp('shipped_at'),
    deliveredAt: timestamp('delivered_at'),
  },
  (table) => ({
    buyerIdx: index('order_buyer_id_idx').on(table.buyerId),
    sellerIdx: index('order_seller_id_idx').on(table.sellerId),
    orderNumberIdx: index('order_number_idx').on(table.orderNumber),
    statusIdx: index('order_status_idx').on(table.status),
    invoiceNumberIdx: index('order_invoice_number_idx').on(table.invoiceNumber),
  })
);

/**
 * Order Items - Individual items in an order
 */
export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    quantity: integer('quantity').notNull(),
    pricePerUnit: decimal('price_per_unit', { precision: 12, scale: 2 }).notNull(),
    totalPrice: decimal('total_price', { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    orderIdx: index('item_order_id_idx').on(table.orderId),
    variantIdx: index('item_variant_id_idx').on(table.variantId),
  })
);

/**
 * Invoices - For invoice management
 */
export const invoices = pgTable(
  'invoices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    invoiceNumber: varchar('invoice_number', { length: 50 }).unique().notNull(),
    orderId: uuid('order_id').notNull(),
    sellerId: uuid('seller_id').notNull(),
    
    // Invoice details
    status: varchar('status', { length: 50 }).default('draft'), // draft, issued, paid, cancelled
    issueDate: timestamp('issue_date'),
    dueDate: timestamp('due_date'),
    
    // Amounts
    subtotal: decimal('subtotal', { precision: 12, scale: 2 }).notNull(),
    taxAmount: decimal('tax_amount', { precision: 12, scale: 2 }).default('0'),
    totalAmount: decimal('total_amount', { precision: 12, scale: 2 }).notNull(),
    paidAmount: decimal('paid_amount', { precision: 12, scale: 2 }).default('0'),
    
    // Files
    pdfUrl: text('pdf_url'),
    qrCodeUrl: text('qr_code_url'),
    
    // Metadata
    notes: text('notes'),
    metadata: jsonb('metadata'),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    invoiceNumberIdx: index('invoice_number_idx').on(table.invoiceNumber),
    orderIdx: index('invoice_order_id_idx').on(table.orderId),
    sellerIdx: index('invoice_seller_id_idx').on(table.sellerId),
    statusIdx: index('invoice_status_idx').on(table.status),
  })
);

// ============================================================================
// LIVE SELLING & SPONSORED PRODUCTS TABLES
// ============================================================================

/**
 * Live Sessions - For live selling
 */
export const liveSessions = pgTable(
  'live_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sellerId: uuid('seller_id').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 50 }).default('scheduled'), // scheduled, live, ended
    
    // Stream details
    streamUrl: text('stream_url'),
    thumbnailUrl: text('thumbnail_url'),
    
    // Timing
    scheduledStartAt: timestamp('scheduled_start_at'),
    actualStartAt: timestamp('actual_start_at'),
    endedAt: timestamp('ended_at'),
    
    // Stats
    viewerCount: integer('viewer_count').default(0),
    productsSold: integer('products_sold').default(0),
    revenue: decimal('revenue', { precision: 12, scale: 2 }).default('0'),
    
    // Products featured
    featuredProducts: jsonb('featured_products').default([]), // Array of product IDs
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    sellerIdx: index('live_seller_id_idx').on(table.sellerId),
    statusIdx: index('live_status_idx').on(table.status),
  })
);

/**
 * Sponsored Products - For sponsored listings
 */
export const sponsoredProducts = pgTable(
  'sponsored_products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id').notNull(),
    sellerId: uuid('seller_id').notNull(),
    
    // Campaign details
    campaignName: varchar('campaign_name', { length: 255 }).notNull(),
    status: varchar('status', { length: 50 }).default('active'), // active, paused, ended
    
    // Budget & Pricing
    dailyBudget: decimal('daily_budget', { precision: 12, scale: 2 }).notNull(),
    totalBudget: decimal('total_budget', { precision: 12, scale: 2 }).notNull(),
    costPerClick: decimal('cost_per_click', { precision: 8, scale: 4 }),
    
    // Performance
    impressions: integer('impressions').default(0),
    clicks: integer('clicks').default(0),
    conversions: integer('conversions').default(0),
    revenue: decimal('revenue', { precision: 12, scale: 2 }).default('0'),
    
    // Dates
    startDate: timestamp('start_date').notNull(),
    endDate: timestamp('end_date'),
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    productIdx: index('sponsored_product_id_idx').on(table.productId),
    sellerIdx: index('sponsored_seller_id_idx').on(table.sellerId),
    statusIdx: index('sponsored_status_idx').on(table.status),
  })
);

// ============================================================================
// REVIEWS & RATINGS TABLES
// ============================================================================

/**
 * Product Reviews
 */
export const productReviews = pgTable(
  'product_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id').notNull(),
    buyerId: uuid('buyer_id').notNull(),
    orderId: uuid('order_id'),
    
    rating: integer('rating').notNull(), // 1-5
    title: varchar('title', { length: 255 }),
    content: text('content'),
    
    // Media
    images: jsonb('images').default([]),
    videos: jsonb('videos').default([]),
    
    // Engagement
    helpfulCount: integer('helpful_count').default(0),
    unhelpfulCount: integer('unhelpful_count').default(0),
    
    // Status
    isVerifiedPurchase: boolean('is_verified_purchase').default(false),
    status: varchar('status', { length: 50 }).default('pending'), // pending, approved, rejected
    
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    productIdx: index('review_product_id_idx').on(table.productId),
    buyerIdx: index('review_buyer_id_idx').on(table.buyerId),
    ratingIdx: index('review_rating_idx').on(table.rating),
  })
);

// ============================================================================
// RELATIONS
// ============================================================================

export const productCategoryRelations = relations(productCategories, ({ many, one }) => ({
  products: many(products),
  parent: one(productCategories, {
    fields: [productCategories.parentId],
    references: [productCategories.id],
  }),
}));

export const productRelations = relations(products, ({ many, one }) => ({
  variants: many(productVariants),
  reviews: many(productReviews),
  category: one(productCategories, {
    fields: [products.categoryId],
    references: [productCategories.id],
  }),
  sponsoredCampaigns: many(sponsoredProducts),
}));

export const productVariantRelations = relations(productVariants, ({ many, one }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
  warehouseStock: many(warehouseStock),
  stockMovements: many(stockMovements),
  orderItems: many(orderItems),
}));

export const warehouseRelations = relations(warehouses, ({ many }) => ({
  stock: many(warehouseStock),
  stockMovements: many(stockMovements),
}));

export const orderRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  invoices: many(invoices),
}));

export const productReviewRelations = relations(productReviews, ({ one }) => ({
  product: one(products, {
    fields: [productReviews.productId],
    references: [products.id],
  }),
}));
