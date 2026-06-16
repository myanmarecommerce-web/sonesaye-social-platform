import { db } from '../db';
import {
  referralPrograms,
  referralConversions,
  retentionMetrics,
  reEngagementCampaigns,
  personalizationProfiles,
  aiRecommendations,
  performanceMetrics,
  scalabilityTests,
  moderationEvents,
  fraudDetectionEvents,
  creatorGrowthMetrics,
  liveShoppingMetrics,
} from '../../drizzle/schema-growth';
import { eq, and, gte, lte, desc, count } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export class GrowthRetentionService {
  // ============ REFERRAL PROGRAM ============

  async createReferralProgram(userId: string) {
    const referralCode = `REF-${uuid().substring(0, 8).toUpperCase()}`;
    const referralLink = `https://sonesaye.app/join?ref=${referralCode}`;

    const program = await db.insert(referralPrograms).values({
      id: uuid(),
      userId,
      referralCode,
      referralLink,
      totalReferrals: 0,
      successfulReferrals: 0,
      totalRewards: 0,
      status: 'active',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }).returning();

    return program[0];
  }

  async trackReferralConversion(referrerId: string, referredUserId: string, referralCode: string) {
    const conversion = await db.insert(referralConversions).values({
      id: uuid(),
      referrerId,
      referredUserId,
      referralCode,
      status: 'completed',
      rewardAmount: 50, // $50 reward
      completedAt: Date.now(),
      createdAt: Date.now(),
    }).returning();

    // Update referral program stats
    await db
      .update(referralPrograms)
      .set({
        successfulReferrals: (await db.select({ count: count() }).from(referralConversions).where(eq(referralConversions.referrerId, referrerId)))[0]?.count || 0,
        totalRewards: 50 * ((await db.select({ count: count() }).from(referralConversions).where(eq(referralConversions.referrerId, referrerId)))[0]?.count || 0),
        updatedAt: Date.now(),
      })
      .where(eq(referralPrograms.userId, referrerId));

    return conversion[0];
  }

  async getReferralStats(userId: string) {
    const program = await db.query.referralPrograms.findFirst({
      where: eq(referralPrograms.userId, userId),
    });

    if (!program) return null;

    const conversions = await db
      .select()
      .from(referralConversions)
      .where(eq(referralConversions.referrerId, userId));

    return {
      program,
      conversions,
      stats: {
        totalReferrals: conversions.length,
        successfulReferrals: conversions.filter((c: any) => c.status === 'completed').length,
        totalRewards: conversions.reduce((sum: number, c: any) => sum + (c.rewardAmount || 0), 0),
      },
    };
  }

  // ============ RETENTION METRICS ============

  async createRetentionMetric(userId: string, signupDate: number) {
    const now = Date.now();
    const daysSinceSignup = Math.floor((now - signupDate) / (1000 * 60 * 60 * 24));
    const retentionCohort = new Date(signupDate).toISOString().split('T')[0].substring(0, 7); // YYYY-MM

    const metric = await db.insert(retentionMetrics).values({
      id: uuid(),
      userId,
      signupDate,
      lastActiveDate: now,
      daysSinceSignup,
      isActive: 1,
      retentionCohort,
      d1Retained: daysSinceSignup >= 1 ? 1 : 0,
      d7Retained: daysSinceSignup >= 7 ? 1 : 0,
      d30Retained: daysSinceSignup >= 30 ? 1 : 0,
      createdAt: now,
      updatedAt: now,
    }).returning();

    return metric[0];
  }

  async updateUserActivity(userId: string) {
    const now = Date.now();
    await db
      .update(retentionMetrics)
      .set({
        lastActiveDate: now,
        isActive: 1,
        updatedAt: now,
      })
      .where(eq(retentionMetrics.userId, userId));
  }

  async getRetentionCohortAnalysis(cohort: string) {
    const metrics = await db
      .select()
      .from(retentionMetrics)
      .where(eq(retentionMetrics.retentionCohort, cohort));

    const total = metrics.length;
    const d1 = metrics.filter((m: any) => m.d1Retained).length;
    const d7 = metrics.filter((m: any) => m.d7Retained).length;
    const d30 = metrics.filter((m: any) => m.d30Retained).length;

    return {
      cohort,
      total,
      d1Retention: (d1 / total) * 100,
      d7Retention: (d7 / total) * 100,
      d30Retention: (d30 / total) * 100,
    };
  }

  // ============ RE-ENGAGEMENT CAMPAIGNS ============

  async createReEngagementCampaign(userId: string, campaignType: string, content: string) {
    const campaign = await db.insert(reEngagementCampaigns).values({
      id: uuid(),
      userId,
      campaignType,
      campaignContent: content,
      sentAt: Date.now(),
      status: 'sent',
      createdAt: Date.now(),
    }).returning();

    return campaign[0];
  }

  async trackCampaignOpen(campaignId: string) {
    await db
      .update(reEngagementCampaigns)
      .set({
        openedAt: Date.now(),
        status: 'opened',
      })
      .where(eq(reEngagementCampaigns.id, campaignId));
  }

  async trackCampaignClick(campaignId: string) {
    await db
      .update(reEngagementCampaigns)
      .set({
        clickedAt: Date.now(),
        status: 'clicked',
      })
      .where(eq(reEngagementCampaigns.id, campaignId));
  }

  async trackCampaignConversion(campaignId: string) {
    await db
      .update(reEngagementCampaigns)
      .set({
        conversionDate: Date.now(),
        status: 'converted',
      })
      .where(eq(reEngagementCampaigns.id, campaignId));
  }

  // ============ PERSONALIZATION ============

  async createPersonalizationProfile(userId: string) {
    const profile = await db.insert(personalizationProfiles).values({
      id: uuid(),
      userId,
      preferredCategories: JSON.stringify([]),
      followedCreators: JSON.stringify([]),
      purchaseHistory: JSON.stringify([]),
      browsingHistory: JSON.stringify([]),
      engagementScore: 0,
      recommendationScore: 0,
      lastUpdated: Date.now(),
      createdAt: Date.now(),
    }).returning();

    return profile[0];
  }

  async updatePersonalizationProfile(userId: string, updates: {
    preferredCategories?: string[];
    followedCreators?: string[];
    purchaseHistory?: string[];
    browsingHistory?: string[];
  }) {
    const profile = await db.query.personalizationProfiles.findFirst({
      where: eq(personalizationProfiles.userId, userId),
    });

    if (!profile) {
      return this.createPersonalizationProfile(userId);
    }

    const updated = await db
      .update(personalizationProfiles)
      .set({
        preferredCategories: updates.preferredCategories ? JSON.stringify(updates.preferredCategories) : profile.preferredCategories,
        followedCreators: updates.followedCreators ? JSON.stringify(updates.followedCreators) : profile.followedCreators,
        purchaseHistory: updates.purchaseHistory ? JSON.stringify(updates.purchaseHistory) : profile.purchaseHistory,
        browsingHistory: updates.browsingHistory ? JSON.stringify(updates.browsingHistory) : profile.browsingHistory,
        lastUpdated: Date.now(),
      })
      .where(eq(personalizationProfiles.userId, userId))
      .returning();

    return updated[0];
  }

  // ============ AI RECOMMENDATIONS ============

  async createRecommendation(userId: string, type: string, recommendationId: string, score: number, reason: string) {
    const recommendation = await db.insert(aiRecommendations).values({
      id: uuid(),
      userId,
      recommendationType: type,
      recommendationId,
      score,
      reason,
      displayed: 0,
      clicked: 0,
      converted: 0,
      createdAt: Date.now(),
    }).returning();

    return recommendation[0];
  }

  async trackRecommendationDisplay(recommendationId: string) {
    await db
      .update(aiRecommendations)
      .set({ displayed: 1 })
      .where(eq(aiRecommendations.id, recommendationId));
  }

  async trackRecommendationClick(recommendationId: string) {
    await db
      .update(aiRecommendations)
      .set({ clicked: 1 })
      .where(eq(aiRecommendations.id, recommendationId));
  }

  async trackRecommendationConversion(recommendationId: string) {
    await db
      .update(aiRecommendations)
      .set({ converted: 1 })
      .where(eq(aiRecommendations.id, recommendationId));
  }

  // ============ PERFORMANCE METRICS ============

  async recordPerformanceMetric(type: string, endpoint: string, responseTime: number, statusCode: number) {
    const metric = await db.insert(performanceMetrics).values({
      id: uuid(),
      metricType: type,
      endpoint,
      responseTime,
      statusCode,
      timestamp: Date.now(),
      createdAt: Date.now(),
    }).returning();

    return metric[0];
  }

  async getPerformanceStats(type: string, hours: number = 24) {
    const since = Date.now() - hours * 60 * 60 * 1000;

    const metrics = await db
      .select()
      .from(performanceMetrics)
      .where(
        and(
          eq(performanceMetrics.metricType, type),
          gte(performanceMetrics.timestamp, since)
        )
      );

    const responseTimes = metrics.map((m: any) => m.responseTime).sort((a: number, b: number) => a - b);
    const p50 = responseTimes[Math.floor(responseTimes.length * 0.5)];
    const p95 = responseTimes[Math.floor(responseTimes.length * 0.95)];
    const p99 = responseTimes[Math.floor(responseTimes.length * 0.99)];
    const avg = responseTimes.reduce((a: number, b: number) => a + b, 0) / responseTimes.length;
    const errorRate = (metrics.filter((m: any) => m.statusCode >= 400).length / metrics.length) * 100;

    return {
      type,
      count: metrics.length,
      avg,
      p50,
      p95,
      p99,
      errorRate,
    };
  }

  // ============ SCALABILITY TESTS ============

  async recordScalabilityTest(testName: string, userCount: number, concurrentConnections: number, results: {
    avgResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
    errorRate: number;
    throughput: number;
    bottleneck?: string;
    recommendations?: string;
  }) {
    const test = await db.insert(scalabilityTests).values({
      id: uuid(),
      testName,
      userCount,
      concurrentConnections,
      avgResponseTime: results.avgResponseTime,
      p95ResponseTime: results.p95ResponseTime,
      p99ResponseTime: results.p99ResponseTime,
      errorRate: results.errorRate,
      throughput: results.throughput,
      bottleneck: results.bottleneck,
      recommendations: results.recommendations,
      testDate: Date.now(),
      createdAt: Date.now(),
    }).returning();

    return test[0];
  }

  async getScalabilityTestResults(testName: string) {
    const tests = await db
      .select()
      .from(scalabilityTests)
      .where(eq(scalabilityTests.testName, testName))
      .orderBy(desc(scalabilityTests.testDate));

    return tests;
  }

  // ============ MODERATION ============

  async recordModerationEvent(contentType: string, contentId: string, userId: string, reason: string, severity: string, reportedBy?: string) {
    const event = await db.insert(moderationEvents).values({
      id: uuid(),
      contentType,
      contentId,
      userId,
      reportedBy,
      reason,
      severity,
      status: 'pending',
      createdAt: Date.now(),
    }).returning();

    return event[0];
  }

  async resolveModerationEvent(eventId: string, status: string, action?: string, notes?: string) {
    const event = await db
      .update(moderationEvents)
      .set({
        status,
        action,
        moderatorNotes: notes,
        actionDate: Date.now(),
      })
      .where(eq(moderationEvents.id, eventId))
      .returning();

    return event[0];
  }

  // ============ FRAUD DETECTION ============

  async recordFraudEvent(userId: string, eventType: string, riskScore: number, details: Record<string, unknown>) {
    const event = await db.insert(fraudDetectionEvents).values({
      id: uuid(),
      userId,
      eventType,
      riskScore,
      details: JSON.stringify(details),
      status: 'pending',
      createdAt: Date.now(),
    }).returning();

    return event[0];
  }

  async resolveFraudEvent(eventId: string, status: string, action?: string) {
    const event = await db
      .update(fraudDetectionEvents)
      .set({
        status,
        action,
      })
      .where(eq(fraudDetectionEvents.id, eventId))
      .returning();

    return event[0];
  }

  // ============ CREATOR GROWTH METRICS ============

  async recordCreatorDailyMetrics(creatorId: string, metrics: {
    followers: number;
    newFollowers: number;
    engagementRate: number;
    contentCount: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    totalShares: number;
    revenue: number;
  }) {
    const date = new Date().toISOString().split('T')[0];

    const metric = await db.insert(creatorGrowthMetrics).values({
      id: uuid(),
      creatorId,
      date,
      followers: metrics.followers,
      newFollowers: metrics.newFollowers,
      engagementRate: metrics.engagementRate,
      contentCount: metrics.contentCount,
      totalViews: metrics.totalViews,
      totalLikes: metrics.totalLikes,
      totalComments: metrics.totalComments,
      totalShares: metrics.totalShares,
      revenue: metrics.revenue,
      createdAt: Date.now(),
    }).returning();

    return metric[0];
  }

  async getCreatorGrowthTrend(creatorId: string, days: number = 30) {
    const metrics = await db
      .select()
      .from(creatorGrowthMetrics)
      .where(eq(creatorGrowthMetrics.creatorId, creatorId))
      .orderBy(desc(creatorGrowthMetrics.date))
      .limit(days);

    return metrics.reverse();
  }

  // ============ LIVE SHOPPING METRICS ============

  async recordLiveShoppingSession(sessionId: string, hostId: string, metrics: {
    totalViewers: number;
    peakViewers: number;
    avgViewers: number;
    totalPurchases: number;
    totalRevenue: number;
    productsSold: number;
    streamDuration: number;
  }) {
    const date = new Date().toISOString().split('T')[0];
    const avgOrderValue = metrics.totalPurchases > 0 ? metrics.totalRevenue / metrics.totalPurchases : 0;
    const conversionRate = metrics.totalViewers > 0 ? (metrics.totalPurchases / metrics.totalViewers) * 100 : 0;

    const session = await db.insert(liveShoppingMetrics).values({
      id: uuid(),
      sessionId,
      hostId,
      date,
      totalViewers: metrics.totalViewers,
      peakViewers: metrics.peakViewers,
      avgViewers: metrics.avgViewers,
      totalPurchases: metrics.totalPurchases,
      totalRevenue: metrics.totalRevenue,
      avgOrderValue,
      conversionRate,
      productsSold: metrics.productsSold,
      streamDuration: metrics.streamDuration,
      createdAt: Date.now(),
    }).returning();

    return session[0];
  }

  async getLiveShoppingStats(hostId: string, days: number = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceDate = since.toISOString().split('T')[0];

    const sessions = await db
      .select()
      .from(liveShoppingMetrics)
      .where(
        and(
          eq(liveShoppingMetrics.hostId, hostId),
          gte(liveShoppingMetrics.date, sinceDate)
        )
      );

    const stats = {
      totalSessions: sessions.length,
      totalViewers: sessions.reduce((sum: number, s: any) => sum + s.totalViewers, 0),
      totalPurchases: sessions.reduce((sum: number, s: any) => sum + s.totalPurchases, 0),
      totalRevenue: sessions.reduce((sum: number, s: any) => sum + s.totalRevenue, 0),
      avgConversionRate: sessions.length > 0 ? sessions.reduce((sum: number, s: any) => sum + s.conversionRate, 0) / sessions.length : 0,
      avgOrderValue: sessions.length > 0 ? sessions.reduce((sum: number, s: any) => sum + s.avgOrderValue, 0) / sessions.length : 0,
    };

    return stats;
  }
}

export const growthRetentionService = new GrowthRetentionService();
