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
  decimal,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './schema';

// ============================================================================
// ENUMS
// ============================================================================

export const businessTypeEnum = pgEnum('business_type', [
  'sole_proprietor',
  'partnership',
  'corporation',
  'llc',
  'non_profit',
  'other',
]);

export const businessStatusEnum = pgEnum('business_status', [
  'active',
  'inactive',
  'suspended',
  'closed',
]);

export const verificationStatusEnum = pgEnum('verification_status', [
  'pending',
  'under_review',
  'approved',
  'rejected',
  'expired',
  'resubmit_required',
]);

export const verificationDocumentTypeEnum = pgEnum('verification_document_type', [
  'business_registration',
  'tax_id',
  'business_license',
  'bank_statement',
  'utility_bill',
  'government_id',
  'incorporation_certificate',
  'other',
]);

export const businessRoleEnum = pgEnum('business_role', [
  'owner',
  'manager',
  'staff',
  'accountant',
  'sales',
]);

// ============================================================================
// BUSINESS PROFILES TABLE
// ============================================================================

export const businessProfiles = pgTable(
  'business_profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    
    // Business Information
    businessName: varchar('business_name', { length: 255 }).notNull(),
    businessType: businessTypeEnum('business_type').notNull(),
    businessDescription: text('business_description'),
    businessLogo: text('business_logo'),
    businessBanner: text('business_banner'),
    businessWebsite: varchar('business_website', { length: 255 }),
    businessPhone: varchar('business_phone', { length: 20 }),
    businessEmail: varchar('business_email', { length: 255 }).notNull(),
    
    // Address Information
    addressLine1: varchar('address_line1', { length: 255 }).notNull(),
    addressLine2: varchar('address_line2', { length: 255 }),
    city: varchar('city', { length: 100 }).notNull(),
    state: varchar('state', { length: 100 }).notNull(),
    postalCode: varchar('postal_code', { length: 20 }).notNull(),
    country: varchar('country', { length: 100 }).notNull(),
    
    // Tax & Legal Information
    taxId: varchar('tax_id', { length: 50 }).unique(),
    businessRegistrationNumber: varchar('business_registration_number', { length: 100 }).unique(),
    businessLicenseNumber: varchar('business_license_number', { length: 100 }),
    businessLicenseExpiry: timestamp('business_license_expiry'),
    
    // Business Status
    status: businessStatusEnum('status').default('active'),
    isVerified: boolean('is_verified').default(false),
    verificationBadgeType: varchar('verification_badge_type', { length: 50 }),
    
    // Metrics
    totalRevenue: decimal('total_revenue', { precision: 15, scale: 2 }).default('0'),
    totalOrders: integer('total_orders').default(0),
    averageRating: decimal('average_rating', { precision: 3, scale: 2 }).default('0'),
    totalReviews: integer('total_reviews').default(0),
    
    // Settings
    invoiceBrandingEnabled: boolean('invoice_branding_enabled').default(false),
    invoiceLogoUrl: text('invoice_logo_url'),
    invoiceFooterText: text('invoice_footer_text'),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    userIdIdx: index('idx_business_profiles_user_id').on(table.userId),
    businessNameIdx: index('idx_business_profiles_business_name').on(table.businessName),
    statusIdx: index('idx_business_profiles_status').on(table.status),
    isVerifiedIdx: index('idx_business_profiles_is_verified').on(table.isVerified),
    taxIdIdx: index('idx_business_profiles_tax_id').on(table.taxId),
  }),
);

// ============================================================================
// VERIFICATION REQUESTS TABLE
// ============================================================================

export const verificationRequests = pgTable(
  'verification_requests',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id')
      .notNull()
      .references(() => businessProfiles.id, { onDelete: 'cascade' }),
    
    // Verification Details
    status: verificationStatusEnum('status').default('pending'),
    requestType: varchar('request_type', { length: 50 }).notNull(),
    
    // Submission Information
    submittedAt: timestamp('submitted_at').defaultNow(),
    submittedBy: text('submitted_by').references(() => users.id, { onDelete: 'set null' }),
    
    // Review Information
    reviewedAt: timestamp('reviewed_at'),
    reviewedBy: text('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewNotes: text('review_notes'),
    rejectionReason: text('rejection_reason'),
    
    // Expiry
    expiresAt: timestamp('expires_at'),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    businessIdIdx: index('idx_verification_requests_business_id').on(table.businessId),
    statusIdx: index('idx_verification_requests_status').on(table.status),
    submittedAtIdx: index('idx_verification_requests_submitted_at').on(table.submittedAt),
  }),
);

// ============================================================================
// VERIFICATION DOCUMENTS TABLE
// ============================================================================

export const verificationDocuments = pgTable(
  'verification_documents',
  {
    id: text('id').primaryKey(),
    verificationRequestId: text('verification_request_id')
      .notNull()
      .references(() => verificationRequests.id, { onDelete: 'cascade' }),
    businessId: text('business_id')
      .notNull()
      .references(() => businessProfiles.id, { onDelete: 'cascade' }),
    
    // Document Information
    documentType: verificationDocumentTypeEnum('document_type').notNull(),
    documentName: varchar('document_name', { length: 255 }).notNull(),
    documentUrl: text('document_url').notNull(),
    documentHash: varchar('document_hash', { length: 255 }),
    
    // Document Status
    isVerified: boolean('is_verified').default(false),
    verificationNotes: text('verification_notes'),
    
    // Expiry
    expiresAt: timestamp('expires_at'),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    verificationRequestIdIdx: index('idx_verification_documents_verification_request_id').on(
      table.verificationRequestId,
    ),
    businessIdIdx: index('idx_verification_documents_business_id').on(table.businessId),
    documentTypeIdx: index('idx_verification_documents_document_type').on(table.documentType),
  }),
);

// ============================================================================
// BUSINESS TEAM MEMBERS TABLE
// ============================================================================

export const businessTeamMembers = pgTable(
  'business_team_members',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id')
      .notNull()
      .references(() => businessProfiles.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    
    // Role in Business
    businessRole: businessRoleEnum('business_role').notNull(),
    
    // Permissions
    permissions: jsonb('permissions'),
    
    // Status
    isActive: boolean('is_active').default(true),
    invitationToken: varchar('invitation_token', { length: 255 }),
    invitationExpiresAt: timestamp('invitation_expires_at'),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    joinedAt: timestamp('joined_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    businessIdIdx: index('idx_business_team_members_business_id').on(table.businessId),
    userIdIdx: index('idx_business_team_members_user_id').on(table.userId),
    businessRoleIdx: index('idx_business_team_members_business_role').on(table.businessRole),
    businessUserIdx: uniqueIndex('idx_business_team_members_business_user').on(
      table.businessId,
      table.userId,
    ),
  }),
);

// ============================================================================
// AUDIT LOGS TABLE
// ============================================================================

export const businessAuditLogs = pgTable(
  'business_audit_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'set null' }),
    businessId: text('business_id').references(() => businessProfiles.id, { onDelete: 'set null' }),
    
    // Action Information
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: text('entity_id').notNull(),
    
    // Changes
    changes: jsonb('changes'),
    
    // Metadata
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_business_audit_logs_user_id').on(table.userId),
    businessIdIdx: index('idx_business_audit_logs_business_id').on(table.businessId),
    actionIdx: index('idx_business_audit_logs_action').on(table.action),
    entityTypeIdx: index('idx_business_audit_logs_entity_type').on(table.entityType),
    createdAtIdx: index('idx_business_audit_logs_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// VERIFIED BADGES TABLE
// ============================================================================

export const verifiedBadges = pgTable(
  'verified_badges',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id')
      .notNull()
      .unique()
      .references(() => businessProfiles.id, { onDelete: 'cascade' }),
    
    // Badge Information
    badgeType: varchar('badge_type', { length: 50 }).notNull(),
    badgeIcon: text('badge_icon'),
    badgeColor: varchar('badge_color', { length: 7 }),
    
    // Badge Status
    isActive: boolean('is_active').default(true),
    displayPriority: integer('display_priority').default(0),
    
    // Expiry
    expiresAt: timestamp('expires_at'),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    businessIdIdx: index('idx_verified_badges_business_id').on(table.businessId),
    badgeTypeIdx: index('idx_verified_badges_badge_type').on(table.badgeType),
    isActiveIdx: index('idx_verified_badges_is_active').on(table.isActive),
  }),
);

// ============================================================================
// BUSINESS SETTINGS TABLE
// ============================================================================

export const businessSettings = pgTable(
  'business_settings',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id')
      .notNull()
      .unique()
      .references(() => businessProfiles.id, { onDelete: 'cascade' }),
    
    // Invoice Settings
    invoicePrefix: varchar('invoice_prefix', { length: 20 }).default('INV'),
    invoiceStartNumber: integer('invoice_start_number').default(1000),
    invoiceCurrentNumber: integer('invoice_current_number').default(1000),
    invoiceTaxRate: decimal('invoice_tax_rate', { precision: 5, scale: 2 }).default('0'),
    
    // Payment Settings
    acceptedPaymentMethods: jsonb('accepted_payment_methods'),
    defaultPaymentMethod: varchar('default_payment_method', { length: 50 }),
    
    // Notification Settings
    notifyOnNewOrder: boolean('notify_on_new_order').default(true),
    notifyOnPayment: boolean('notify_on_payment').default(true),
    notifyOnReview: boolean('notify_on_review').default(true),
    
    // Marketplace Settings
    autoApproveOrders: boolean('auto_approve_orders').default(false),
    requireSignatureOnDelivery: boolean('require_signature_on_delivery').default(false),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    businessIdIdx: index('idx_business_settings_business_id').on(table.businessId),
  }),
);

// ============================================================================
// BUSINESS ANALYTICS TABLE
// ============================================================================

export const businessAnalytics = pgTable(
  'business_analytics',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id')
      .notNull()
      .references(() => businessProfiles.id, { onDelete: 'cascade' }),
    
    // Date Information
    date: timestamp('date').notNull(),
    
    // Sales Metrics
    totalSales: decimal('total_sales', { precision: 15, scale: 2 }).default('0'),
    totalOrders: integer('total_orders').default(0),
    averageOrderValue: decimal('average_order_value', { precision: 15, scale: 2 }).default('0'),
    
    // Product Metrics
    productsViewed: integer('products_viewed').default(0),
    productsAdded: integer('products_added').default(0),
    conversionRate: decimal('conversion_rate', { precision: 5, scale: 2 }).default('0'),
    
    // Customer Metrics
    newCustomers: integer('new_customers').default(0),
    returningCustomers: integer('returning_customers').default(0),
    
    // Metadata
    metadata: jsonb('metadata'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    businessIdIdx: index('idx_business_analytics_business_id').on(table.businessId),
    dateIdx: index('idx_business_analytics_date').on(table.date),
    businessDateIdx: uniqueIndex('idx_business_analytics_business_date').on(table.businessId, table.date),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const businessProfilesRelations = relations(businessProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [businessProfiles.userId],
    references: [users.id],
  }),
  verificationRequests: many(verificationRequests),
  verificationDocuments: many(verificationDocuments),
  teamMembers: many(businessTeamMembers),
  badge: one(verifiedBadges),
  settings: one(businessSettings),
  analytics: many(businessAnalytics),
}));

export const verificationRequestsRelations = relations(verificationRequests, ({ one, many }) => ({
  business: one(businessProfiles, {
    fields: [verificationRequests.businessId],
    references: [businessProfiles.id],
  }),
  documents: many(verificationDocuments),
  submittedByUser: one(users, {
    fields: [verificationRequests.submittedBy],
    references: [users.id],
  }),
  reviewedByUser: one(users, {
    fields: [verificationRequests.reviewedBy],
    references: [users.id],
  }),
}));

export const verificationDocumentsRelations = relations(verificationDocuments, ({ one }) => ({
  verificationRequest: one(verificationRequests, {
    fields: [verificationDocuments.verificationRequestId],
    references: [verificationRequests.id],
  }),
  business: one(businessProfiles, {
    fields: [verificationDocuments.businessId],
    references: [businessProfiles.id],
  }),
}));

export const businessTeamMembersRelations = relations(businessTeamMembers, ({ one }) => ({
  business: one(businessProfiles, {
    fields: [businessTeamMembers.businessId],
    references: [businessProfiles.id],
  }),
  user: one(users, {
    fields: [businessTeamMembers.userId],
    references: [users.id],
  }),
}));

export const verifiedBadgesRelations = relations(verifiedBadges, ({ one }) => ({
  business: one(businessProfiles, {
    fields: [verifiedBadges.businessId],
    references: [businessProfiles.id],
  }),
}));

export const businessSettingsRelations = relations(businessSettings, ({ one }) => ({
  business: one(businessProfiles, {
    fields: [businessSettings.businessId],
    references: [businessProfiles.id],
  }),
}));

export const businessAnalyticsRelations = relations(businessAnalytics, ({ one }) => ({
  business: one(businessProfiles, {
    fields: [businessAnalytics.businessId],
    references: [businessProfiles.id],
  }),
}));

// ============================================================================
// TYPES
// ============================================================================

export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type NewBusinessProfile = typeof businessProfiles.$inferInsert;

export type VerificationRequest = typeof verificationRequests.$inferSelect;
export type NewVerificationRequest = typeof verificationRequests.$inferInsert;

export type VerificationDocument = typeof verificationDocuments.$inferSelect;
export type NewVerificationDocument = typeof verificationDocuments.$inferInsert;

export type BusinessTeamMember = typeof businessTeamMembers.$inferSelect;
export type NewBusinessTeamMember = typeof businessTeamMembers.$inferInsert;

export type BusinessAuditLog = typeof businessAuditLogs.$inferSelect;
export type NewBusinessAuditLog = typeof businessAuditLogs.$inferInsert;

export type VerifiedBadge = typeof verifiedBadges.$inferSelect;
export type NewVerifiedBadge = typeof verifiedBadges.$inferInsert;

export type BusinessSettings = typeof businessSettings.$inferSelect;
export type NewBusinessSettings = typeof businessSettings.$inferInsert;

export type BusinessAnalytics = typeof businessAnalytics.$inferSelect;
export type NewBusinessAnalytics = typeof businessAnalytics.$inferInsert;
