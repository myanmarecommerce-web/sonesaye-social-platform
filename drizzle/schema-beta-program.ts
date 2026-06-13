import { sqliteTable, text, integer, real, index, unique } from 'drizzle-orm/sqlite-core';

import { relations } from 'drizzle-orm';

// Beta Program Tables

export const betaApplications = sqliteTable(
  'beta_applications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull(),
    reason: text('reason').notNull(),
    experience: text('experience').notNull(), // beginner, intermediate, advanced
    interests: text('interests').notNull(), // JSON array
    status: text('status').notNull().default('pending'), // pending, approved, rejected, invited
    appliedAt: integer('applied_at').notNull(),
    approvedAt: integer('approved_at'),
    invitedAt: integer('invited_at'),
    rejectionReason: text('rejection_reason'),
  },
  (table) => ({
    userIdIdx: index('beta_applications_user_id_idx').on(table.userId),
    statusIdx: index('beta_applications_status_idx').on(table.status),
    emailIdx: index('beta_applications_email_idx').on(table.email),
  })
);

export const betaInvitations = sqliteTable(
  'beta_invitations',
  {
    id: text('id').primaryKey(),
    applicationId: text('application_id').notNull(),
    userId: text('user_id').notNull(),
    email: text('email').notNull(),
    inviteCode: text('invite_code').notNull().unique(),
    stage: integer('stage').notNull(), // 1, 2, 3, 4
    status: text('status').notNull().default('pending'), // pending, accepted, expired
    invitedAt: integer('invited_at').notNull(),
    acceptedAt: integer('accepted_at'),
    expiresAt: integer('expires_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('beta_invitations_user_id_idx').on(table.userId),
    inviteCodeIdx: index('beta_invitations_invite_code_idx').on(table.inviteCode),
    stageIdx: index('beta_invitations_stage_idx').on(table.stage),
  })
);

export const betaFeedback = sqliteTable(
  'beta_feedback',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    type: text('type').notNull(), // bug, feature_request, feedback, crash
    category: text('category').notNull(), // marketplace, live_shopping, ai, business_suite, creator_economy, other
    title: text('title').notNull(),
    description: text('description').notNull(),
    severity: text('severity'), // critical, high, medium, low
    status: text('status').notNull().default('open'), // open, in_progress, resolved, closed, duplicate
    attachments: text('attachments'), // JSON array of URLs
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    resolvedAt: integer('resolved_at'),
    resolution: text('resolution'),
  },
  (table) => ({
    userIdIdx: index('beta_feedback_user_id_idx').on(table.userId),
    typeIdx: index('beta_feedback_type_idx').on(table.type),
    statusIdx: index('beta_feedback_status_idx').on(table.status),
    severityIdx: index('beta_feedback_severity_idx').on(table.severity),
  })
);

export const betaSurveys = sqliteTable(
  'beta_surveys',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    overallSatisfaction: integer('overall_satisfaction'), // 1-5
    easeOfUse: integer('ease_of_use'), // 1-5
    featureCompleteness: integer('feature_completeness'), // 1-5
    performanceRating: integer('performance_rating'), // 1-5
    recommendationLikelihood: integer('recommendation_likelihood'), // 1-10 (NPS)
    mostLikedFeatures: text('most_liked_features'), // JSON array
    leastLikedFeatures: text('least_liked_features'), // JSON array
    improvementSuggestions: text('improvement_suggestions'),
    wouldRecommend: integer('would_recommend'), // 0 or 1
    completedAt: integer('completed_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('beta_surveys_user_id_idx').on(table.user_id),
  })
);

export const betaMetrics = sqliteTable(
  'beta_metrics',
  {
    id: text('id').primaryKey(),
    date: text('date').notNull(), // YYYY-MM-DD
    stage: integer('stage').notNull(),
    totalUsers: integer('total_users').notNull(),
    activeUsers: integer('active_users').notNull(),
    newUsers: integer('new_users').notNull(),
    returningUsers: integer('returning_users').notNull(),
    sessionCount: integer('session_count').notNull(),
    averageSessionDuration: real('average_session_duration').notNull(),
    creatorCount: integer('creator_count').notNull(),
    activeCreators: integer('active_creators').notNull(),
    marketplaceTransactions: integer('marketplace_transactions').notNull(),
    totalRevenue: real('total_revenue').notNull(),
    averageOrderValue: real('average_order_value').notNull(),
    liveShoppingEvents: integer('live_shopping_events').notNull(),
    liveShoppingViewers: integer('live_shopping_viewers').notNull(),
    aiAssistantUsage: integer('ai_assistant_usage').notNull(),
    searchQueries: integer('search_queries').notNull(),
    businessSuiteUsers: integer('business_suite_users').notNull(),
    retentionRate: real('retention_rate').notNull(),
    churnRate: real('churn_rate').notNull(),
    crashCount: integer('crash_count').notNull().default(0),
    errorRate: real('error_rate').notNull().default(0),
  },
  (table) => ({
    dateIdx: index('beta_metrics_date_idx').on(table.date),
    stageIdx: index('beta_metrics_stage_idx').on(table.stage),
  })
);

export const betaIssues = sqliteTable(
  'beta_issues',
  {
    id: text('id').primaryKey(),
    feedbackId: text('feedback_id'),
    title: text('title').notNull(),
    description: text('description').notNull(),
    severity: text('severity').notNull(), // critical, high, medium, low
    priority: text('priority').notNull(), // p0, p1, p2, p3
    status: text('status').notNull().default('open'), // open, in_progress, resolved, closed, wontfix
    assignedTo: text('assigned_to'),
    affectedUsers: integer('affected_users').notNull().default(1),
    reproductionSteps: text('reproduction_steps'),
    rootCause: text('root_cause'),
    fix: text('fix'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    resolvedAt: integer('resolved_at'),
  },
  (table) => ({
    severityIdx: index('beta_issues_severity_idx').on(table.severity),
    priorityIdx: index('beta_issues_priority_idx').on(table.priority),
    statusIdx: index('beta_issues_status_idx').on(table.status),
  })
);

export const betaReleaseNotes = sqliteTable(
  'beta_release_notes',
  {
    id: text('id').primaryKey(),
    version: text('version').notNull().unique(),
    stage: integer('stage').notNull(),
    releaseDate: integer('release_date').notNull(),
    newFeatures: text('new_features'), // JSON array
    improvements: text('improvements'), // JSON array
    bugFixes: text('bug_fixes'), // JSON array
    knownIssues: text('known_issues'), // JSON array
    performanceImprovements: text('performance_improvements'), // JSON array
    securityUpdates: text('security_updates'), // JSON array
    breakingChanges: text('breaking_changes'), // JSON array
  },
  (table) => ({
    versionIdx: index('beta_release_notes_version_idx').on(table.version),
    stageIdx: index('beta_release_notes_stage_idx').on(table.stage),
  })
);

export const betaUserSessions = sqliteTable(
  'beta_user_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    sessionId: text('session_id').notNull(),
    startTime: integer('start_time').notNull(),
    endTime: integer('end_time'),
    duration: integer('duration'),
    features: text('features'), // JSON array of features used
    errors: text('errors'), // JSON array of errors
    deviceType: text('device_type'), // mobile, tablet, desktop
    osType: text('os_type'), // iOS, Android, Windows, macOS, Linux
    browserType: text('browser_type'),
    appVersion: text('app_version'),
  },
  (table) => ({
    userIdIdx: index('beta_user_sessions_user_id_idx').on(table.user_id),
    sessionIdIdx: index('beta_user_sessions_session_id_idx').on(table.session_id),
  })
);

export const betaUserBehavior = sqliteTable(
  'beta_user_behavior',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    date: text('date').notNull(), // YYYY-MM-DD
    sessionCount: integer('session_count').notNull(),
    totalSessionDuration: integer('total_session_duration').notNull(),
    featuresUsed: text('features_used'), // JSON array
    marketplaceActivity: integer('marketplace_activity').notNull(),
    creatorActivity: integer('creator_activity').notNull(),
    aiAssistantUsage: integer('ai_assistant_usage').notNull(),
    liveShoppingActivity: integer('live_shopping_activity').notNull(),
    businessSuiteActivity: integer('business_suite_activity').notNull(),
    socialActivity: integer('social_activity').notNull(),
    errors: integer('errors').notNull(),
    crashes: integer('crashes').notNull(),
  },
  (table) => ({
    userIdIdx: index('beta_user_behavior_user_id_idx').on(table.user_id),
    dateIdx: index('beta_user_behavior_date_idx').on(table.date),
  })
);

// Relations
export const betaApplicationsRelations = relations(betaApplications, ({ many }) => ({
  invitations: many(betaInvitations),
  feedback: many(betaFeedback),
}));

export const betaInvitationsRelations = relations(betaInvitations, ({ one }) => ({
  application: one(betaApplications, {
    fields: [betaInvitations.applicationId],
    references: [betaApplications.id],
  }),
}));

export const betaFeedbackRelations = relations(betaFeedback, ({ one }) => ({
  issue: one(betaIssues, {
    fields: [betaFeedback.id],
    references: [betaIssues.feedbackId],
  }),
}));

export const betaIssuesRelations = relations(betaIssues, ({ one }) => ({
  feedback: one(betaFeedback, {
    fields: [betaIssues.feedbackId],
    references: [betaFeedback.id],
  }),
}));
