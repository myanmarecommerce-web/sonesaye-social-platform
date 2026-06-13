import {
  pgTable,
  text,
  integer,
  decimal,
  timestamp,
  boolean,
  jsonb,
  pgEnum,
  uniqueIndex,
  index,
  foreignKey,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const creatorStatusEnum = pgEnum('creator_status', [
  'pending',
  'active',
  'suspended',
  'deactivated',
]);

export const verificationStatusEnum = pgEnum('verification_status', [
  'unverified',
  'pending',
  'verified',
  'rejected',
]);

export const subscriptionTierEnum = pgEnum('subscription_tier', [
  'basic',
  'premium',
  'elite',
  'vip',
]);

export const contentTypeEnum = pgEnum('content_type', [
  'post',
  'reel',
  'article',
  'video',
  'product',
  'course',
  'ebook',
  'template',
]);

export const payoutStatusEnum = pgEnum('payout_status', [
  'pending',
  'processing',
  'completed',
  'failed',
  'cancelled',
]);

// Creator Profiles
export const creatorProfiles = pgTable(
  'creator_profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().unique(),
    displayName: text('display_name').notNull(),
    bio: text('bio'),
    profileImage: text('profile_image'),
    coverImage: text('cover_image'),
    category: text('category'), // e.g., 'fashion', 'tech', 'lifestyle'
    website: text('website'),
    socialLinks: jsonb('social_links'), // { instagram, tiktok, youtube, etc }
    status: creatorStatusEnum('status').default('pending'),
    verificationStatus: verificationStatusEnum('verification_status').default('unverified'),
    verificationBadge: boolean('verification_badge').default(false),
    totalFollowers: integer('total_followers').default(0),
    totalPosts: integer('total_posts').default(0),
    totalEarnings: decimal('total_earnings', { precision: 15, scale: 2 }).default('0'),
    monthlyEarnings: decimal('monthly_earnings', { precision: 15, scale: 2 }).default('0'),
    engagementRate: decimal('engagement_rate', { precision: 5, scale: 2 }).default('0'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: uniqueIndex('creator_profiles_user_id_idx').on(table.userId),
    statusIdx: index('creator_profiles_status_idx').on(table.status),
    verificationIdx: index('creator_profiles_verification_idx').on(table.verificationStatus),
  })
);

// Creator Verification
export const creatorVerifications = pgTable(
  'creator_verifications',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    documentType: text('document_type'), // 'id', 'business_license', 'tax_id'
    documentUrl: text('document_url'),
    status: verificationStatusEnum('status').default('pending'),
    rejectionReason: text('rejection_reason'),
    submittedAt: timestamp('submitted_at').defaultNow(),
    verifiedAt: timestamp('verified_at'),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('creator_verifications_creator_id_idx').on(table.creatorId),
    statusIdx: index('creator_verifications_status_idx').on(table.status),
  })
);

// Subscription Tiers
export const subscriptionTiers = pgTable(
  'subscription_tiers',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    name: text('name').notNull(), // 'Basic', 'Premium', 'Elite'
    tier: subscriptionTierEnum('tier').notNull(),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    description: text('description'),
    benefits: jsonb('benefits'), // Array of benefit strings
    maxMembers: integer('max_members'), // null = unlimited
    currentMembers: integer('current_members').default(0),
    active: boolean('active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('subscription_tiers_creator_id_idx').on(table.creatorId),
    tierIdx: index('subscription_tiers_tier_idx').on(table.tier),
  })
);

// Creator Subscriptions (Members)
export const creatorSubscriptions = pgTable(
  'creator_subscriptions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    tierId: text('tier_id').notNull(),
    creatorId: text('creator_id').notNull(),
    status: text('status').default('active'), // 'active', 'cancelled', 'expired'
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    renewalDate: timestamp('renewal_date'),
    cancelledAt: timestamp('cancelled_at'),
    subscribedAt: timestamp('subscribed_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('creator_subscriptions_user_id_idx').on(table.userId),
    creatorIdIdx: index('creator_subscriptions_creator_id_idx').on(table.creatorId),
    tierIdIdx: index('creator_subscriptions_tier_id_idx').on(table.tierId),
    statusIdx: index('creator_subscriptions_status_idx').on(table.status),
  })
);

// Premium Content
export const premiumContent = pgTable(
  'premium_content',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    contentId: text('content_id').notNull(), // Reference to post/reel/article
    contentType: contentTypeEnum('content_type').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    requiredTier: subscriptionTierEnum('required_tier'),
    views: integer('views').default(0),
    purchases: integer('purchases').default(0),
    revenue: decimal('revenue', { precision: 15, scale: 2 }).default('0'),
    active: boolean('active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('premium_content_creator_id_idx').on(table.creatorId),
    contentIdIdx: index('premium_content_content_id_idx').on(table.contentId),
  })
);

// Digital Products
export const digitalProducts = pgTable(
  'digital_products',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    fileUrl: text('file_url'),
    fileSize: integer('file_size'), // in bytes
    downloadUrl: text('download_url'),
    category: text('category'), // 'template', 'course', 'ebook', 'preset', etc
    sales: integer('sales').default(0),
    revenue: decimal('revenue', { precision: 15, scale: 2 }).default('0'),
    active: boolean('active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('digital_products_creator_id_idx').on(table.creatorId),
    categoryIdx: index('digital_products_category_idx').on(table.category),
  })
);

// Tips & Donations
export const tipsAndDonations = pgTable(
  'tips_and_donations',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    donorId: text('donor_id').notNull(),
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    message: text('message'),
    contentId: text('content_id'), // Optional: tip on specific content
    anonymous: boolean('anonymous').default(false),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('tips_and_donations_creator_id_idx').on(table.creatorId),
    donorIdIdx: index('tips_and_donations_donor_id_idx').on(table.donorId),
  })
);

// Affiliate Programs
export const affiliatePrograms = pgTable(
  'affiliate_programs',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    commissionRate: decimal('commission_rate', { precision: 5, scale: 2 }).notNull(), // percentage
    affiliateLink: text('affiliate_link').unique(),
    active: boolean('active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('affiliate_programs_creator_id_idx').on(table.creatorId),
    affiliateLinkIdx: uniqueIndex('affiliate_programs_link_idx').on(table.affiliateLink),
  })
);

// Affiliate Clicks & Conversions
export const affiliateConversions = pgTable(
  'affiliate_conversions',
  {
    id: text('id').primaryKey(),
    programId: text('program_id').notNull(),
    creatorId: text('creator_id').notNull(),
    userId: text('user_id').notNull(),
    productId: text('product_id').notNull(),
    saleAmount: decimal('sale_amount', { precision: 10, scale: 2 }).notNull(),
    commission: decimal('commission', { precision: 10, scale: 2 }).notNull(),
    status: text('status').default('pending'), // 'pending', 'approved', 'rejected'
    convertedAt: timestamp('converted_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    programIdIdx: index('affiliate_conversions_program_id_idx').on(table.programId),
    creatorIdIdx: index('affiliate_conversions_creator_id_idx').on(table.creatorId),
    statusIdx: index('affiliate_conversions_status_idx').on(table.status),
  })
);

// Sponsored Content
export const sponsoredContent = pgTable(
  'sponsored_content',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    brandId: text('brand_id').notNull(),
    contentId: text('content_id').notNull(),
    contentType: contentTypeEnum('content_type').notNull(),
    sponsorshipAmount: decimal('sponsorship_amount', { precision: 15, scale: 2 }).notNull(),
    deliverables: jsonb('deliverables'), // Array of deliverable descriptions
    status: text('status').default('pending'), // 'pending', 'approved', 'completed', 'rejected'
    startDate: timestamp('start_date'),
    endDate: timestamp('end_date'),
    impressions: integer('impressions').default(0),
    engagements: integer('engagements').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('sponsored_content_creator_id_idx').on(table.creatorId),
    brandIdIdx: index('sponsored_content_brand_id_idx').on(table.brandId),
    statusIdx: index('sponsored_content_status_idx').on(table.status),
  })
);

// Creator Revenue
export const creatorRevenue = pgTable(
  'creator_revenue',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    month: text('month').notNull(), // YYYY-MM format
    subscriptionRevenue: decimal('subscription_revenue', { precision: 15, scale: 2 }).default('0'),
    premiumContentRevenue: decimal('premium_content_revenue', { precision: 15, scale: 2 }).default('0'),
    digitalProductRevenue: decimal('digital_product_revenue', { precision: 15, scale: 2 }).default('0'),
    tipsRevenue: decimal('tips_revenue', { precision: 15, scale: 2 }).default('0'),
    affiliateRevenue: decimal('affiliate_revenue', { precision: 15, scale: 2 }).default('0'),
    sponsorshipRevenue: decimal('sponsorship_revenue', { precision: 15, scale: 2 }).default('0'),
    totalRevenue: decimal('total_revenue', { precision: 15, scale: 2 }).default('0'),
    platformFee: decimal('platform_fee', { precision: 15, scale: 2 }).default('0'),
    netRevenue: decimal('net_revenue', { precision: 15, scale: 2 }).default('0'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('creator_revenue_creator_id_idx').on(table.creatorId),
    monthIdx: index('creator_revenue_month_idx').on(table.month),
  })
);

// Creator Payouts
export const creatorPayouts = pgTable(
  'creator_payouts',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
    currency: text('currency').default('USD'),
    paymentMethod: text('payment_method'), // 'bank_transfer', 'paypal', 'stripe', 'wallet'
    status: payoutStatusEnum('status').default('pending'),
    transactionId: text('transaction_id'),
    failureReason: text('failure_reason'),
    requestedAt: timestamp('requested_at').defaultNow(),
    processedAt: timestamp('processed_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('creator_payouts_creator_id_idx').on(table.creatorId),
    statusIdx: index('creator_payouts_status_idx').on(table.status),
  })
);

// Creator Analytics
export const creatorAnalytics = pgTable(
  'creator_analytics',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    date: text('date').notNull(), // YYYY-MM-DD format
    followers: integer('followers').default(0),
    newFollowers: integer('new_followers').default(0),
    unfollows: integer('unfollows').default(0),
    totalViews: integer('total_views').default(0),
    totalEngagements: integer('total_engagements').default(0),
    totalComments: integer('total_comments').default(0),
    totalShares: integer('total_shares').default(0),
    totalLikes: integer('total_likes').default(0),
    engagementRate: decimal('engagement_rate', { precision: 5, scale: 2 }).default('0'),
    impressions: integer('impressions').default(0),
    clicks: integer('clicks').default(0),
    conversions: integer('conversions').default(0),
    revenue: decimal('revenue', { precision: 15, scale: 2 }).default('0'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('creator_analytics_creator_id_idx').on(table.creatorId),
    dateIdx: index('creator_analytics_date_idx').on(table.date),
  })
);

// Brand Collaboration Requests
export const brandCollaborations = pgTable(
  'brand_collaborations',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    brandId: text('brand_id').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    budget: decimal('budget', { precision: 15, scale: 2 }).notNull(),
    deliverables: jsonb('deliverables'), // Array of deliverable descriptions
    timeline: jsonb('timeline'), // { startDate, endDate, milestones }
    status: text('status').default('pending'), // 'pending', 'accepted', 'rejected', 'completed'
    creatorResponse: text('creator_response'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    creatorIdIdx: index('brand_collaborations_creator_id_idx').on(table.creatorId),
    brandIdIdx: index('brand_collaborations_brand_id_idx').on(table.brandId),
    statusIdx: index('brand_collaborations_status_idx').on(table.status),
  })
);

// Creator Admin Logs
export const creatorAdminLogs = pgTable(
  'creator_admin_logs',
  {
    id: text('id').primaryKey(),
    adminId: text('admin_id').notNull(),
    creatorId: text('creator_id').notNull(),
    action: text('action').notNull(), // 'verify', 'suspend', 'activate', 'reject', etc
    reason: text('reason'),
    details: jsonb('details'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    adminIdIdx: index('creator_admin_logs_admin_id_idx').on(table.adminId),
    creatorIdIdx: index('creator_admin_logs_creator_id_idx').on(table.creatorId),
  })
);

// Relations
export const creatorProfilesRelations = relations(creatorProfiles, ({ many }) => ({
  subscriptionTiers: many(subscriptionTiers),
  subscriptions: many(creatorSubscriptions),
  premiumContent: many(premiumContent),
  digitalProducts: many(digitalProducts),
  tips: many(tipsAndDonations),
  affiliatePrograms: many(affiliatePrograms),
  sponsoredContent: many(sponsoredContent),
  revenue: many(creatorRevenue),
  payouts: many(creatorPayouts),
  analytics: many(creatorAnalytics),
  collaborations: many(brandCollaborations),
}));

export const subscriptionTiersRelations = relations(subscriptionTiers, ({ one, many }) => ({
  creator: one(creatorProfiles, {
    fields: [subscriptionTiers.creatorId],
    references: [creatorProfiles.id],
  }),
  subscriptions: many(creatorSubscriptions),
}));

export const creatorSubscriptionsRelations = relations(creatorSubscriptions, ({ one }) => ({
  tier: one(subscriptionTiers, {
    fields: [creatorSubscriptions.tierId],
    references: [subscriptionTiers.id],
  }),
  creator: one(creatorProfiles, {
    fields: [creatorSubscriptions.creatorId],
    references: [creatorProfiles.id],
  }),
}));
