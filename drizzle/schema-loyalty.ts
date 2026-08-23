/**
 * Loyalty, Rewards & Coupons Schema
 * Comprehensive loyalty program, rewards, and coupon management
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
 * Loyalty Program Type Enum
 */
export const loyaltyProgramTypeEnum = [
  'points_based',
  'tier_based',
  'cashback',
  'hybrid',
] as const;

/**
 * Membership Tier Enum
 */
export const membershipTierEnum = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'vip',
] as const;

/**
 * Reward Point Status Enum
 */
export const rewardPointStatusEnum = [
  'earned',
  'pending',
  'redeemed',
  'expired',
  'reversed',
  'cancelled',
] as const;

/**
 * Coupon Status Enum
 */
export const couponStatusEnum = [
  'active',
  'inactive',
  'expired',
  'archived',
  'paused',
] as const;

/**
 * Coupon Type Enum
 */
export const couponTypeEnum = [
  'percentage_discount',
  'fixed_discount',
  'free_shipping',
  'buy_one_get_one',
  'points_multiplier',
  'cashback',
] as const;

/**
 * Promotion Rule Type Enum
 */
export const promotionRuleTypeEnum = [
  'minimum_purchase',
  'category_specific',
  'product_specific',
  'new_customer',
  'seasonal',
  'flash_sale',
  'loyalty_tier',
  'referral',
] as const;

/**
 * Loyalty Programs Table
 */
export const loyaltyPrograms = sqliteTable(
  'loyalty_programs',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    type: text('type', { enum: loyaltyProgramTypeEnum }).notNull().default('points_based'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    pointsPerCurrency: real('points_per_currency').default(1), // 1 point per MMK
    pointsExpirationDays: integer('points_expiration_days').default(365),
    minPointsToRedeem: integer('min_points_to_redeem').default(100),
    redeemValue: real('redeem_value').default(1), // 1 point = 1 MMK
    tierBenefits: text('tier_benefits'), // JSON object
    referralRewardPoints: integer('referral_reward_points').default(500),
    referralBonusPoints: integer('referral_bonus_points').default(500),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    businessIdIdx: index('loyalty_programs_business_id_idx').on(table.businessId),
    activeIdx: index('loyalty_programs_active_idx').on(table.isActive),
  })
);

/**
 * Loyalty Memberships Table
 */
export const loyaltyMemberships = sqliteTable(
  'loyalty_memberships',
  {
    id: text('id').primaryKey(),
    programId: text('program_id').notNull(),
    userId: text('user_id').notNull(),
    businessId: text('business_id').notNull(),
    tier: text('tier', { enum: membershipTierEnum }).notNull().default('bronze'),
    totalPointsEarned: integer('total_points_earned').default(0),
    totalPointsRedeemed: integer('total_points_redeemed').default(0),
    currentPoints: integer('current_points').default(0),
    referralCode: text('referral_code').unique(),
    referralCount: integer('referral_count').default(0),
    enrolledAt: integer('enrolled_at', { mode: 'timestamp' }).notNull(),
    lastActivityAt: integer('last_activity_at', { mode: 'timestamp' }),
    tierUpgradedAt: integer('tier_upgraded_at', { mode: 'timestamp' }),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    programIdIdx: index('loyalty_memberships_program_id_idx').on(table.programId),
    userIdIdx: index('loyalty_memberships_user_id_idx').on(table.userId),
    tierIdx: index('loyalty_memberships_tier_idx').on(table.tier),
    referralCodeIdx: index('loyalty_memberships_referral_code_idx').on(table.referralCode),
  })
);

/**
 * Reward Point Transactions Table
 */
export const rewardPointTransactions = sqliteTable(
  'reward_point_transactions',
  {
    id: text('id').primaryKey(),
    membershipId: text('membership_id').notNull(),
    programId: text('program_id').notNull(),
    userId: text('user_id').notNull(),
    points: integer('points').notNull(),
    status: text('status', { enum: rewardPointStatusEnum }).notNull().default('pending'),
    type: text('type').notNull(), // earned, redeemed, expired, reversed
    orderId: text('order_id'),
    couponId: text('coupon_id'),
    reason: text('reason'),
    expiresAt: integer('expires_at', { mode: 'timestamp' }),
    reversedAt: integer('reversed_at', { mode: 'timestamp' }),
    reversalReason: text('reversal_reason'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    membershipIdIdx: index('reward_point_transactions_membership_id_idx').on(table.membershipId),
    userIdIdx: index('reward_point_transactions_user_id_idx').on(table.userId),
    statusIdx: index('reward_point_transactions_status_idx').on(table.status),
    expiresAtIdx: index('reward_point_transactions_expires_at_idx').on(table.expiresAt),
  })
);

/**
 * Reward Balances Table
 * Current balance snapshot for quick lookup
 */
export const rewardBalances = sqliteTable(
  'reward_balances',
  {
    id: text('id').primaryKey(),
    membershipId: text('membership_id').notNull().unique(),
    userId: text('user_id').notNull(),
    programId: text('program_id').notNull(),
    currentPoints: integer('current_points').default(0),
    pendingPoints: integer('pending_points').default(0),
    expiredPoints: integer('expired_points').default(0),
    totalEarned: integer('total_earned').default(0),
    totalRedeemed: integer('total_redeemed').default(0),
    lastUpdatedAt: integer('last_updated_at', { mode: 'timestamp' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    membershipIdIdx: index('reward_balances_membership_id_idx').on(table.membershipId),
    userIdIdx: index('reward_balances_user_id_idx').on(table.userId),
  })
);

/**
 * Reward Tiers Table
 */
export const rewardTiers = sqliteTable(
  'reward_tiers',
  {
    id: text('id').primaryKey(),
    programId: text('program_id').notNull(),
    tier: text('tier', { enum: membershipTierEnum }).notNull(),
    minSpend: integer('min_spend').default(0), // in cents
    minPoints: integer('min_points').default(0),
    pointsMultiplier: real('points_multiplier').default(1),
    discountPercentage: real('discount_percentage').default(0),
    freeShippingThreshold: integer('free_shipping_threshold'), // in cents
    exclusiveCoupons: text('exclusive_coupons'), // JSON array
    benefits: text('benefits'), // JSON object
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    programIdIdx: index('reward_tiers_program_id_idx').on(table.programId),
    tierIdx: index('reward_tiers_tier_idx').on(table.tier),
  })
);

/**
 * Coupons Table
 */
export const coupons = sqliteTable(
  'coupons',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    businessId: text('business_id').notNull(),
    programId: text('program_id'),
    name: text('name').notNull(),
    description: text('description'),
    type: text('type', { enum: couponTypeEnum }).notNull(),
    status: text('status', { enum: couponStatusEnum }).notNull().default('active'),
    discountValue: real('discount_value').notNull(), // percentage or fixed amount
    maxDiscountAmount: integer('max_discount_amount'), // in cents
    minPurchaseAmount: integer('min_purchase_amount'), // in cents
    maxUsagePerUser: integer('max_usage_per_user').default(1),
    maxUsageTotal: integer('max_usage_total'),
    currentUsage: integer('current_usage').default(0),
    validFrom: integer('valid_from', { mode: 'timestamp' }).notNull(),
    validUntil: integer('valid_until', { mode: 'timestamp' }).notNull(),
    applicableCategories: text('applicable_categories'), // JSON array
    applicableProducts: text('applicable_products'), // JSON array
    excludedProducts: text('excluded_products'), // JSON array
    requiresLoyaltyTier: text('requires_loyalty_tier'),
    pointsRequired: integer('points_required'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    codeIdx: index('coupons_code_idx').on(table.code),
    businessIdIdx: index('coupons_business_id_idx').on(table.businessId),
    statusIdx: index('coupons_status_idx').on(table.status),
    validFromIdx: index('coupons_valid_from_idx').on(table.validFrom),
    validUntilIdx: index('coupons_valid_until_idx').on(table.validUntil),
  })
);

/**
 * Coupon Redemptions Table
 */
export const couponRedemptions = sqliteTable(
  'coupon_redemptions',
  {
    id: text('id').primaryKey(),
    couponId: text('coupon_id').notNull(),
    userId: text('user_id').notNull(),
    orderId: text('order_id').notNull(),
    code: text('code').notNull(),
    discountAmount: integer('discount_amount').notNull(), // in cents
    redeemedAt: integer('redeemed_at', { mode: 'timestamp' }).notNull(),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    couponIdIdx: index('coupon_redemptions_coupon_id_idx').on(table.couponId),
    userIdIdx: index('coupon_redemptions_user_id_idx').on(table.userId),
    orderIdIdx: index('coupon_redemptions_order_id_idx').on(table.orderId),
  })
);

/**
 * Promotion Rules Table
 */
export const promotionRules = sqliteTable(
  'promotion_rules',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    type: text('type', { enum: promotionRuleTypeEnum }).notNull(),
    isActive: integer('is_active', { mode: 'boolean' }).default(true),
    priority: integer('priority').default(0),
    conditions: text('conditions').notNull(), // JSON object
    actions: text('actions').notNull(), // JSON object
    pointsBonus: integer('points_bonus'),
    discountPercentage: real('discount_percentage'),
    discountFixed: integer('discount_fixed'), // in cents
    maxRedemptionsPerUser: integer('max_redemptions_per_user'),
    maxRedemptionsTotal: integer('max_redemptions_total'),
    currentRedemptions: integer('current_redemptions').default(0),
    validFrom: integer('valid_from', { mode: 'timestamp' }).notNull(),
    validUntil: integer('valid_until', { mode: 'timestamp' }).notNull(),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    businessIdIdx: index('promotion_rules_business_id_idx').on(table.businessId),
    typeIdx: index('promotion_rules_type_idx').on(table.type),
    activeIdx: index('promotion_rules_active_idx').on(table.isActive),
  })
);

/**
 * Referral Rewards Table
 */
export const referralRewards = sqliteTable(
  'referral_rewards',
  {
    id: text('id').primaryKey(),
    programId: text('program_id').notNull(),
    referrerId: text('referrer_id').notNull(),
    referredUserId: text('referred_user_id').notNull(),
    referralCode: text('referral_code').notNull(),
    referrerPoints: integer('referrer_points').default(0),
    referredPoints: integer('referred_points').default(0),
    status: text('status').notNull().default('pending'), // pending, completed, cancelled
    referredAt: integer('referred_at', { mode: 'timestamp' }).notNull(),
    completedAt: integer('completed_at', { mode: 'timestamp' }),
    firstOrderId: text('first_order_id'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    programIdIdx: index('referral_rewards_program_id_idx').on(table.programId),
    referrerIdIdx: index('referral_rewards_referrer_id_idx').on(table.referrerId),
    referredUserIdIdx: index('referral_rewards_referred_user_id_idx').on(table.referredUserId),
    referralCodeIdx: index('referral_rewards_referral_code_idx').on(table.referralCode),
    statusIdx: index('referral_rewards_status_idx').on(table.status),
  })
);

/**
 * Loyalty Audit Logs Table
 */
export const loyaltyAuditLogs = sqliteTable(
  'loyalty_audit_logs',
  {
    id: text('id').primaryKey(),
    membershipId: text('membership_id'),
    programId: text('program_id'),
    action: text('action').notNull(), // points_earned, tier_upgraded, coupon_redeemed, etc.
    actor: text('actor').notNull(), // system, user, admin
    actorId: text('actor_id'),
    details: text('details'), // JSON object
    severity: text('severity').notNull().default('info'), // info, warning, error, critical
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    membershipIdIdx: index('loyalty_audit_logs_membership_id_idx').on(table.membershipId),
    actionIdx: index('loyalty_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('loyalty_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Relations
 */
export const loyaltyProgramsRelations = relations(loyaltyPrograms, ({ many }) => ({
  memberships: many(loyaltyMemberships),
  tiers: many(rewardTiers),
  coupons: many(coupons),
  promotionRules: many(promotionRules),
}));

export const loyaltyMembershipsRelations = relations(loyaltyMemberships, ({ one, many }) => ({
  program: one(loyaltyPrograms, {
    fields: [loyaltyMemberships.programId],
    references: [loyaltyPrograms.id],
  }),
  pointTransactions: many(rewardPointTransactions),
  balance: many(rewardBalances),
}));

export const rewardPointTransactionsRelations = relations(rewardPointTransactions, ({ one }) => ({
  membership: one(loyaltyMemberships, {
    fields: [rewardPointTransactions.membershipId],
    references: [loyaltyMemberships.id],
  }),
}));

export const rewardBalancesRelations = relations(rewardBalances, ({ one }) => ({
  membership: one(loyaltyMemberships, {
    fields: [rewardBalances.membershipId],
    references: [loyaltyMemberships.id],
  }),
}));

export const rewardTiersRelations = relations(rewardTiers, ({ one }) => ({
  program: one(loyaltyPrograms, {
    fields: [rewardTiers.programId],
    references: [loyaltyPrograms.id],
  }),
}));

export const couponsRelations = relations(coupons, ({ one, many }) => ({
  program: one(loyaltyPrograms, {
    fields: [coupons.programId],
    references: [loyaltyPrograms.id],
  }),
  redemptions: many(couponRedemptions),
}));

export const couponRedemptionsRelations = relations(couponRedemptions, ({ one }) => ({
  coupon: one(coupons, {
    fields: [couponRedemptions.couponId],
    references: [coupons.id],
  }),
}));

export const promotionRulesRelations = relations(promotionRules, ({ one }) => ({
  program: one(loyaltyPrograms, {
    fields: [promotionRules.businessId],
    references: [loyaltyPrograms.businessId],
  }),
}));

export const referralRewardsRelations = relations(referralRewards, ({ one }) => ({
  program: one(loyaltyPrograms, {
    fields: [referralRewards.programId],
    references: [loyaltyPrograms.id],
  }),
}));
