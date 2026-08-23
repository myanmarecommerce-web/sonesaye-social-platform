import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  varchar,
  uniqueIndex,
  index,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations, InferSelectModel } from 'drizzle-orm';

// ============================================================================
// ENUMS
// ============================================================================

export const userRoleEnum = pgEnum('user_role', ['user', 'business_owner', 'admin', 'super_admin', 'moderator']);
export const authProviderEnum = pgEnum('auth_provider', [
  'email',
  'phone',
  'google',
  'facebook',
]);
export const deviceTypeEnum = pgEnum('device_type', [
  'web',
  'mobile',
  'tablet',
  'desktop',
]);
export const loginStatusEnum = pgEnum('login_status', [
  'success',
  'failed',
  'blocked',
]);

// ============================================================================
// USERS TABLE
// ============================================================================

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: varchar('email', { length: 255 }).unique(),
    phone: varchar('phone', { length: 20 }).unique(),
    username: varchar('username', { length: 100 }).unique().notNull(),
    displayName: varchar('display_name', { length: 255 }),
    avatar: text('avatar'),
    bio: text('bio'),

    // Onboarding
    onboardingCompleted: boolean('onboarding_completed').default(false),
    accountPurpose: varchar('account_purpose', { length: 50 }).default('personal'),
    gender: varchar('gender', { length: 20 }),
    businessCategories: jsonb('business_categories'),
    
    // Password
    passwordHash: text('password_hash'),
    passwordSalt: text('password_salt'),
    passwordChangedAt: timestamp('password_changed_at'),
    
    // Account Status
    isEmailVerified: boolean('is_email_verified').default(false),
    isPhoneVerified: boolean('is_phone_verified').default(false),
    isActive: boolean('is_active').default(true),
    isBanned: boolean('is_banned').default(false),
    
    // Profile
    role: userRoleEnum('role').default('user'),
    isVerified: boolean('is_verified').default(false),
    verificationBadge: text('verification_badge'),
    
    // Two-Factor Authentication
    twoFactorEnabled: boolean('two_factor_enabled').default(false),
    twoFactorSecret: text('two_factor_secret'),
    backupCodes: jsonb('backup_codes'),
    
    // Preferences
    language: varchar('language', { length: 10 }).default('en'),
    timezone: varchar('timezone', { length: 50 }).default('UTC'),
    notificationsEnabled: boolean('notifications_enabled').default(true),
    
    // Metadata
    lastLoginAt: timestamp('last_login_at'),
    lastActivityAt: timestamp('last_activity_at'),
    loginAttempts: integer('login_attempts').default(0),
    loginBlockedUntil: timestamp('login_blocked_until'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    emailIdx: index('idx_users_email').on(table.email),
    phoneIdx: index('idx_users_phone').on(table.phone),
    usernameIdx: index('idx_users_username').on(table.username),
    isActiveIdx: index('idx_users_is_active').on(table.isActive),
    isBannedIdx: index('idx_users_is_banned').on(table.isBanned),
    onboardingCompletedIdx: index('idx_users_onboarding_completed').on(table.onboardingCompleted),
  }),
);

// ============================================================================
// User type derived from users table
export type User = InferSelectModel<typeof users>;

// AUTH PROVIDERS TABLE
// ============================================================================
export const authProviders = pgTable(
  'auth_providers',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: authProviderEnum('provider').notNull(),
    providerUserId: varchar('provider_user_id', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }),
    displayName: varchar('display_name', { length: 255 }),
    avatar: text('avatar'),
    metadata: jsonb('metadata'),
    
    // Tokens
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_auth_providers_user_id').on(table.userId),
    providerIdx: index('idx_auth_providers_provider').on(table.provider),
    providerUserIdIdx: uniqueIndex('idx_auth_providers_provider_user_id').on(
      table.provider,
      table.providerUserId,
    ),
  }),
);

// ============================================================================
// OTP TABLE
// ============================================================================

export const otps = pgTable(
  'otps',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 255 }),
    phone: varchar('phone', { length: 20 }),
    code: varchar('code', { length: 10 }).notNull(),
    type: varchar('type', { length: 50 }).notNull(), // 'email_verification', 'phone_verification', 'password_reset', 'login'
    
    // Verification
    isVerified: boolean('is_verified').default(false),
    verifiedAt: timestamp('verified_at'),
    
    // Expiration
    expiresAt: timestamp('expires_at').notNull(),
    attempts: integer('attempts').default(0),
    maxAttempts: integer('max_attempts').default(5),
    
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_otps_user_id').on(table.userId),
    emailIdx: index('idx_otps_email').on(table.email),
    phoneIdx: index('idx_otps_phone').on(table.phone),
    typeIdx: index('idx_otps_type').on(table.type),
    expiresAtIdx: index('idx_otps_expires_at').on(table.expiresAt),
  }),
);

// ============================================================================
// SESSIONS TABLE
// ============================================================================

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceId: text('device_id').notNull(),
    
    // Tokens
    accessToken: text('access_token').notNull(),
    refreshToken: text('refresh_token').notNull(),
    accessTokenExpiresAt: timestamp('access_token_expires_at').notNull(),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at').notNull(),
    
    // Session Info
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    isActive: boolean('is_active').default(true),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    lastActivityAt: timestamp('last_activity_at').defaultNow(),
    expiresAt: timestamp('expires_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_sessions_user_id').on(table.userId),
    deviceIdIdx: index('idx_sessions_device_id').on(table.deviceId),
    isActiveIdx: index('idx_sessions_is_active').on(table.isActive),
    expiresAtIdx: index('idx_sessions_expires_at').on(table.expiresAt),
  }),
);

// ============================================================================
// DEVICES TABLE
// ============================================================================

export const devices = pgTable(
  'devices',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    
    // Device Info
    deviceName: varchar('device_name', { length: 255 }).notNull(),
    deviceType: deviceTypeEnum('device_type').notNull(),
    deviceId: varchar('device_id', { length: 255 }).unique(),
    
    // Browser/OS Info
    browser: varchar('browser', { length: 100 }),
    browserVersion: varchar('browser_version', { length: 50 }),
    os: varchar('os', { length: 100 }),
    osVersion: varchar('os_version', { length: 50 }),
    
    // Location
    ipAddress: varchar('ip_address', { length: 45 }),
    country: varchar('country', { length: 100 }),
    city: varchar('city', { length: 100 }),
    coordinates: jsonb('coordinates'), // { latitude, longitude }
    
    // Status
    isActive: boolean('is_active').default(true),
    isTrusted: boolean('is_trusted').default(false),
    
    // Timestamps
    lastUsedAt: timestamp('last_used_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_devices_user_id').on(table.userId),
    deviceIdIdx: index('idx_devices_device_id').on(table.deviceId),
    isActiveIdx: index('idx_devices_is_active').on(table.isActive),
    isTrustedIdx: index('idx_devices_is_trusted').on(table.isTrusted),
  }),
);

// ============================================================================
// LOGIN HISTORY TABLE
// ============================================================================

export const loginHistory = pgTable(
  'login_history',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceId: text('device_id').references(() => devices.id, {
      onDelete: 'set null',
    }),
    
    // Login Info
    status: loginStatusEnum('status').notNull(),
    method: varchar('method', { length: 50 }).notNull(), // 'email', 'phone', 'google', 'facebook'
    
    // Device Info
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    browser: varchar('browser', { length: 100 }),
    os: varchar('os', { length: 100 }),
    
    // Location
    country: varchar('country', { length: 100 }),
    city: varchar('city', { length: 100 }),
    
    // Error Info
    errorMessage: text('error_message'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_login_history_user_id').on(table.userId),
    deviceIdIdx: index('idx_login_history_device_id').on(table.deviceId),
    statusIdx: index('idx_login_history_status').on(table.status),
    createdAtIdx: index('idx_login_history_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// PASSWORD RESET TOKENS TABLE
// ============================================================================

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    tokenHash: text('token_hash').notNull().unique(),
    
    // Status
    isUsed: boolean('is_used').default(false),
    usedAt: timestamp('used_at'),
    
    // Expiration
    expiresAt: timestamp('expires_at').notNull(),
    
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_password_reset_tokens_user_id').on(table.userId),
    tokenIdx: index('idx_password_reset_tokens_token').on(table.token),
    expiresAtIdx: index('idx_password_reset_tokens_expires_at').on(
      table.expiresAt,
    ),
  }),
);

// ============================================================================
// BLOCKED IPS TABLE
// ============================================================================

export const blockedIps = pgTable(
  'blocked_ips',
  {
    id: text('id').primaryKey(),
    ipAddress: varchar('ip_address', { length: 45 }).unique().notNull(),
    reason: text('reason'),
    blockedUntil: timestamp('blocked_until').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    ipAddressIdx: index('idx_blocked_ips_ip_address').on(table.ipAddress),
    blockedUntilIdx: index('idx_blocked_ips_blocked_until').on(
      table.blockedUntil,
    ),
  }),
);

// ============================================================================
// AUDIT LOG TABLE
// ============================================================================

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 100 }).notNull(),
    resourceType: varchar('resource_type', { length: 100 }),
    resourceId: text('resource_id'),
    
    // Changes
    changes: jsonb('changes'),
    metadata: jsonb('metadata'),
    
    // Request Info
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_audit_logs_user_id').on(table.userId),
    actionIdx: index('idx_audit_logs_action').on(table.action),
    createdAtIdx: index('idx_audit_logs_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const usersRelations = relations(users, ({ many }) => ({
  authProviders: many(authProviders),
  otps: many(otps),
  sessions: many(sessions),
  devices: many(devices),
  loginHistory: many(loginHistory),
  passwordResetTokens: many(passwordResetTokens),
  auditLogs: many(auditLogs),
}));

export const authProvidersRelations = relations(authProviders, ({ one }) => ({
  user: one(users, {
    fields: [authProviders.userId],
    references: [users.id],
  }),
}));

export const otpsRelations = relations(otps, ({ one }) => ({
  user: one(users, {
    fields: [otps.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [sessions.deviceId],
    references: [devices.id],
  }),
}));

export const devicesRelations = relations(devices, ({ one, many }) => ({
  user: one(users, {
    fields: [devices.userId],
    references: [users.id],
  }),
  sessions: many(sessions),
  loginHistory: many(loginHistory),
}));

export const loginHistoryRelations = relations(loginHistory, ({ one }) => ({
  user: one(users, {
    fields: [loginHistory.userId],
    references: [users.id],
  }),
  device: one(devices, {
    fields: [loginHistory.deviceId],
    references: [devices.id],
  }),
}));

export const passwordResetTokensRelations = relations(
  passwordResetTokens,
  ({ one }) => ({
    user: one(users, {
      fields: [passwordResetTokens.userId],
      references: [users.id],
    }),
  }),
);

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

// ============================================================================
// RE-EXPORTS FROM OTHER SCHEMA MODULES
// ============================================================================

// Feed schema
export * from './schema-feed';

// Reels schema
export * from './schema-reels';

// Stories schema
export * from './schema-stories';

// Chat schema
export * from './schema-chat';

// Groups schema
export * from './schema-groups';

// Marketplace schema
export * from './schema-marketplace';

// Business schema
export * from './schema-business';

// Notifications schema
export * from './schema-notifications';

// Verification documents schema
export * from './schema-verification-documents';

// Social schema (friendships, relationships, profiles)
export * from './schema-social';

// Search schema (Phase 4B - search persistence)
export * from './schema-search';

// Inventory schema
export * from './schema-inventory';


// ============================================================================
// PRODUCT ENUMS
// ============================================================================

export const productStatusEnum = pgEnum('product_status', [
  'draft',
  'active',
  'out_of_stock',
  'hidden',
  'archived',
]);

export const productCategoryEnum = pgEnum('product_category', [
  'electronics',
  'fashion',
  'jewelry',
  'real_estate',
  'vehicle',
  'agriculture',
  'food_grocery',
  'beauty_cosmetics',
  'furniture',
  'construction_materials',
  'other',
]);

// ============================================================================
// PRODUCTS TABLE - Universal Product Catalog Foundation
// ============================================================================

export const products = pgTable(
  'products',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id').notNull(),
    sellerId: text('seller_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    
    // Basic Product Info
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    category: productCategoryEnum('category').notNull(),
    businessCategory: varchar('business_category', { length: 100 }),
    brand: varchar('brand', { length: 100 }),
    
    // Product Identifiers
    sku: varchar('sku', { length: 100 }).unique(),
    barcode: varchar('barcode', { length: 100 }).unique(),
    
    // Pricing
    price: integer('price').notNull(),
    discountPrice: integer('discount_price'),
    currency: varchar('currency', { length: 3 }).default('MMK'),
    
    // Stock
    stockQuantity: integer('stock_quantity').default(0),
    
    // Status
    status: productStatusEnum('status').default('draft'),
    
    // Media
    images: jsonb('images'),
    videos: jsonb('videos'),
    
    // Tags & Metadata
    tags: jsonb('tags'),
    attributes: jsonb('attributes'),
    metadata: jsonb('metadata'),
    
    // SEO
    slug: varchar('slug', { length: 255 }).unique(),
    seoTitle: varchar('seo_title', { length: 255 }),
    seoDescription: text('seo_description'),
    seoKeywords: jsonb('seo_keywords'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    sellerIdIdx: index('idx_products_seller_id').on(table.sellerId),
    businessIdIdx: index('idx_products_business_id').on(table.businessId),
    categoryIdx: index('idx_products_category').on(table.category),
    statusIdx: index('idx_products_status').on(table.status),
    skuIdx: index('idx_products_sku').on(table.sku),
    barcodeIdx: index('idx_products_barcode').on(table.barcode),
    slugIdx: index('idx_products_slug').on(table.slug),
    createdAtIdx: index('idx_products_created_at').on(table.createdAt),
  }),
);

export type Product = InferSelectModel<typeof products>;

// ============================================================================
// PRODUCT VARIANTS TABLE
// ============================================================================

export const productVariants = pgTable(
  'product_variants',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    
    // Variant Attributes
    size: varchar('size', { length: 50 }),
    color: varchar('color', { length: 50 }),
    capacity: varchar('capacity', { length: 50 }),
    weight: varchar('weight', { length: 50 }),
    style: varchar('style', { length: 50 }),
    customAttributes: jsonb('custom_attributes'),
    
    // Pricing
    price: integer('price'),
    discountPrice: integer('discount_price'),
    
    // Stock
    stockQuantity: integer('stock_quantity').default(0),
    
    // Media
    images: jsonb('images'),
    
    // SKU for variant
    sku: varchar('sku', { length: 100 }).unique(),
    
    // Status
    isActive: boolean('is_active').default(true),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    productIdIdx: index('idx_product_variants_product_id').on(table.productId),
    skuIdx: index('idx_product_variants_sku').on(table.sku),
  }),
);

export type ProductVariant = InferSelectModel<typeof productVariants>;

// ============================================================================
// PRODUCT CATEGORY ATTRIBUTES TABLE
// ============================================================================

export const productCategoryAttributes = pgTable(
  'product_category_attributes',
  {
    id: text('id').primaryKey(),
    category: productCategoryEnum('category').notNull(),
    attributeName: varchar('attribute_name', { length: 100 }).notNull(),
    attributeType: varchar('attribute_type', { length: 50 }).notNull(),
    attributeOptions: jsonb('attribute_options'),
    isRequired: boolean('is_required').default(false),
    displayOrder: integer('display_order').default(0),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    categoryIdx: index('idx_product_category_attributes_category').on(table.category),
  }),
);

export type ProductCategoryAttribute = InferSelectModel<typeof productCategoryAttributes>;
