import { sqliteTable, text, integer, real, index, unique } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

// Growth & Retention Tables

export const referralPrograms = sqliteTable(
  'referral_programs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    referralCode: text('referral_code').notNull().unique(),
    referralLink: text('referral_link').notNull(),
    totalReferrals: integer('total_referrals').default(0),
    successfulReferrals: integer('successful_referrals').default(0),
    totalRewards: real('total_rewards').default(0),
    status: text('status').default('active'), // active, paused, suspended
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('referral_programs_user_id_idx').on(table.userId),
    referralCodeIdx: index('referral_programs_referral_code_idx').on(table.referralCode),
  })
);

export const referralConversions = sqliteTable(
  'referral_conversions',
  {
    id: text('id').primaryKey(),
    referrerId: text('referrer_id').notNull(),
    referredUserId: text('referred_user_id').notNull(),
    referralCode: text('referral_code').notNull(),
    status: text('status').default('pending'), // pending, completed, expired
    rewardAmount: real('reward_amount').default(0),
    completedAt: integer('completed_at'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    referrerIdIdx: index('referral_conversions_referrer_id_idx').on(table.referrerId),
    referredUserIdIdx: index('referral_conversions_referred_user_id_idx').on(table.referredUserId),
  })
);

export const retentionMetrics = sqliteTable(
  'retention_metrics',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    signupDate: integer('signup_date').notNull(),
    lastActiveDate: integer('last_active_date').notNull(),
    daysSinceSignup: integer('days_since_signup').notNull(),
    isActive: integer('is_active').default(1), // 0 or 1
    retentionCohort: text('retention_cohort').notNull(), // YYYY-MM
    d1Retained: integer('d1_retained').default(0),
    d7Retained: integer('d7_retained').default(0),
    d30Retained: integer('d30_retained').default(0),
    churnDate: integer('churn_date'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('retention_metrics_user_id_idx').on(table.userId),
    retentionCohortIdx: index('retention_metrics_cohort_idx').on(table.retentionCohort),
  })
);

export const reEngagementCampaigns = sqliteTable(
  'reengagement_campaigns',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    campaignType: text('campaign_type').notNull(), // email, notification, push
    campaignContent: text('campaign_content').notNull(),
    sentAt: integer('sent_at').notNull(),
    openedAt: integer('opened_at'),
    clickedAt: integer('clicked_at'),
    status: text('status').default('sent'), // sent, opened, clicked, bounced
    conversionDate: integer('conversion_date'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('reengagement_campaigns_user_id_idx').on(table.userId),
    campaignTypeIdx: index('reengagement_campaigns_type_idx').on(table.campaignType),
  })
);

export const personalizationProfiles = sqliteTable(
  'personalization_profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().unique(),
    preferredCategories: text('preferred_categories').notNull(), // JSON array
    followedCreators: text('followed_creators').notNull(), // JSON array
    purchaseHistory: text('purchase_history').notNull(), // JSON array
    browsingHistory: text('browsing_history').notNull(), // JSON array
    engagementScore: real('engagement_score').default(0),
    recommendationScore: real('recommendation_score').default(0),
    lastUpdated: integer('last_updated').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('personalization_profiles_user_id_idx').on(table.userId),
  })
);

export const aiRecommendations = sqliteTable(
  'ai_recommendations',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    recommendationType: text('recommendation_type').notNull(), // creator, product, content, group
    recommendationId: text('recommendation_id').notNull(),
    score: real('score').notNull(),
    reason: text('reason').notNull(),
    displayed: integer('displayed').default(0),
    clicked: integer('clicked').default(0),
    converted: integer('converted').default(0),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('ai_recommendations_user_id_idx').on(table.userId),
    recommendationTypeIdx: index('ai_recommendations_type_idx').on(table.recommendationType),
  })
);

export const performanceMetrics = sqliteTable(
  'performance_metrics',
  {
    id: text('id').primaryKey(),
    metricType: text('metric_type').notNull(), // api_latency, page_load, search_latency, ai_latency
    endpoint: text('endpoint').notNull(),
    responseTime: real('response_time').notNull(), // milliseconds
    statusCode: integer('status_code').notNull(),
    timestamp: integer('timestamp').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    metricTypeIdx: index('performance_metrics_type_idx').on(table.metricType),
    endpointIdx: index('performance_metrics_endpoint_idx').on(table.endpoint),
    timestampIdx: index('performance_metrics_timestamp_idx').on(table.timestamp),
  })
);

export const scalabilityTests = sqliteTable(
  'scalability_tests',
  {
    id: text('id').primaryKey(),
    testName: text('test_name').notNull(),
    userCount: integer('user_count').notNull(),
    concurrentConnections: integer('concurrent_connections').notNull(),
    avgResponseTime: real('avg_response_time').notNull(),
    p95ResponseTime: real('p95_response_time').notNull(),
    p99ResponseTime: real('p99_response_time').notNull(),
    errorRate: real('error_rate').notNull(),
    throughput: real('throughput').notNull(), // requests per second
    bottleneck: text('bottleneck'),
    recommendations: text('recommendations'),
    testDate: integer('test_date').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    testNameIdx: index('scalability_tests_name_idx').on(table.testName),
    testDateIdx: index('scalability_tests_date_idx').on(table.testDate),
  })
);

export const moderationEvents = sqliteTable(
  'moderation_events',
  {
    id: text('id').primaryKey(),
    contentType: text('content_type').notNull(), // post, comment, product, stream
    contentId: text('content_id').notNull(),
    userId: text('user_id').notNull(),
    reportedBy: text('reported_by'),
    reason: text('reason').notNull(),
    severity: text('severity').notNull(), // low, medium, high, critical
    status: text('status').default('pending'), // pending, reviewed, approved, rejected, suspended
    moderatorNotes: text('moderator_notes'),
    action: text('action'), // warning, suspend, ban, delete
    actionDate: integer('action_date'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    contentTypeIdx: index('moderation_events_content_type_idx').on(table.contentType),
    userIdIdx: index('moderation_events_user_id_idx').on(table.userId),
    statusIdx: index('moderation_events_status_idx').on(table.status),
  })
);

export const fraudDetectionEvents = sqliteTable(
  'fraud_detection_events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    eventType: text('event_type').notNull(), // suspicious_payment, duplicate_account, unusual_activity
    riskScore: real('risk_score').notNull(), // 0-100
    details: text('details').notNull(), // JSON
    status: text('status').default('pending'), // pending, verified, false_positive, confirmed
    action: text('action'), // block, review, none
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('fraud_detection_events_user_id_idx').on(table.userId),
    eventTypeIdx: index('fraud_detection_events_type_idx').on(table.eventType),
  })
);

export const creatorGrowthMetrics = sqliteTable(
  'creator_growth_metrics',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id').notNull(),
    date: text('date').notNull(), // YYYY-MM-DD
    followers: integer('followers').notNull(),
    newFollowers: integer('new_followers').notNull(),
    engagementRate: real('engagement_rate').notNull(),
    contentCount: integer('content_count').notNull(),
    totalViews: integer('total_views').notNull(),
    totalLikes: integer('total_likes').notNull(),
    totalComments: integer('total_comments').notNull(),
    totalShares: integer('total_shares').notNull(),
    revenue: real('revenue').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    creatorIdIdx: index('creator_growth_metrics_creator_id_idx').on(table.creatorId),
    dateIdx: index('creator_growth_metrics_date_idx').on(table.date),
  })
);

export const liveShoppingMetrics = sqliteTable(
  'live_shopping_metrics',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    hostId: text('host_id').notNull(),
    date: text('date').notNull(),
    totalViewers: integer('total_viewers').notNull(),
    peakViewers: integer('peak_viewers').notNull(),
    avgViewers: integer('avg_viewers').notNull(),
    totalPurchases: integer('total_purchases').notNull(),
    totalRevenue: real('total_revenue').notNull(),
    avgOrderValue: real('avg_order_value').notNull(),
    conversionRate: real('conversion_rate').notNull(),
    productsSold: integer('products_sold').notNull(),
    streamDuration: integer('stream_duration').notNull(), // seconds
    createdAt: integer('created_at').notNull(),
  },
  (table) => ({
    sessionIdIdx: index('live_shopping_metrics_session_id_idx').on(table.sessionId),
    hostIdIdx: index('live_shopping_metrics_host_id_idx').on(table.hostId),
    dateIdx: index('live_shopping_metrics_date_idx').on(table.date),
  })
);

// Relations
export const referralProgramsRelations = relations(referralPrograms, ({ many }) => ({
  conversions: many(referralConversions),
}));

export const referralConversionsRelations = relations(referralConversions, ({ one }) => ({
  program: one(referralPrograms, {
    fields: [referralConversions.referrerId],
    references: [referralPrograms.userId],
  }),
}));
