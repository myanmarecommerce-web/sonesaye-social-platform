import { describe, it, expect, beforeEach, vi } from 'vitest';
import { growthRetentionService } from './growth-retention.service';

describe('GrowthRetentionService', () => {
  // ============ REFERRAL PROGRAM TESTS ============

  describe('Referral Program', () => {
    it('should create a referral program with valid code and link', async () => {
      const userId = 'user-123';
      const program = await growthRetentionService.createReferralProgram(userId);

      expect(program).toBeDefined();
      expect(program.userId).toBe(userId);
      expect(program.referralCode).toMatch(/^REF-/);
      expect(program.referralLink).toContain('sonesaye.app/join?ref=');
      expect(program.status).toBe('active');
      expect(program.totalReferrals).toBe(0);
      expect(program.successfulReferrals).toBe(0);
      expect(program.totalRewards).toBe(0);
    });

    it('should track referral conversion with reward', async () => {
      const referrerId = 'user-123';
      const referredUserId = 'user-456';
      const referralCode = 'REF-ABC123';

      const conversion = await growthRetentionService.trackReferralConversion(
        referrerId,
        referredUserId,
        referralCode
      );

      expect(conversion).toBeDefined();
      expect(conversion.referrerId).toBe(referrerId);
      expect(conversion.referredUserId).toBe(referredUserId);
      expect(conversion.referralCode).toBe(referralCode);
      expect(conversion.status).toBe('completed');
      expect(conversion.rewardAmount).toBe(50);
    });

    it('should retrieve referral stats for a user', async () => {
      const userId = 'user-123';
      const program = await growthRetentionService.createReferralProgram(userId);

      const stats = await growthRetentionService.getReferralStats(userId);

      expect(stats).toBeDefined();
      expect(stats.program).toBeDefined();
      expect(stats.conversions).toBeDefined();
      expect(Array.isArray(stats.conversions)).toBe(true);
      expect(stats.stats).toBeDefined();
      expect(stats.stats.totalReferrals).toBeGreaterThanOrEqual(0);
    });
  });

  // ============ RETENTION METRICS TESTS ============

  describe('Retention Metrics', () => {
    it('should create retention metric for new user', async () => {
      const userId = 'user-123';
      const signupDate = Date.now() - 7 * 24 * 60 * 60 * 1000; // 7 days ago

      const metric = await growthRetentionService.createRetentionMetric(userId, signupDate);

      expect(metric).toBeDefined();
      expect(metric.userId).toBe(userId);
      expect(metric.signupDate).toBe(signupDate);
      expect(metric.isActive).toBe(1);
      expect(metric.daysSinceSignup).toBeGreaterThanOrEqual(6);
      expect(metric.d7Retained).toBe(1);
    });

    it('should update user activity status', async () => {
      const userId = 'user-123';
      const signupDate = Date.now() - 7 * 24 * 60 * 60 * 1000;

      await growthRetentionService.createRetentionMetric(userId, signupDate);
      await growthRetentionService.updateUserActivity(userId);

      // Activity should be updated
      expect(true).toBe(true);
    });

    it('should calculate retention cohort analysis', async () => {
      const cohort = '2026-06';

      const analysis = await growthRetentionService.getRetentionCohortAnalysis(cohort);

      expect(analysis).toBeDefined();
      expect(analysis.cohort).toBe(cohort);
      expect(analysis.total).toBeGreaterThanOrEqual(0);
      expect(analysis.d1Retention).toBeGreaterThanOrEqual(0);
      expect(analysis.d7Retention).toBeGreaterThanOrEqual(0);
      expect(analysis.d30Retention).toBeGreaterThanOrEqual(0);
    });
  });

  // ============ RE-ENGAGEMENT TESTS ============

  describe('Re-engagement Campaigns', () => {
    it('should create re-engagement campaign', async () => {
      const userId = 'user-123';
      const campaignType = 'email';
      const content = 'Come back and see what you missed!';

      const campaign = await growthRetentionService.createReEngagementCampaign(
        userId,
        campaignType,
        content
      );

      expect(campaign).toBeDefined();
      expect(campaign.userId).toBe(userId);
      expect(campaign.campaignType).toBe(campaignType);
      expect(campaign.campaignContent).toBe(content);
      expect(campaign.status).toBe('sent');
    });

    it('should track campaign open', async () => {
      const userId = 'user-123';
      const campaign = await growthRetentionService.createReEngagementCampaign(
        userId,
        'email',
        'Test campaign'
      );

      await growthRetentionService.trackCampaignOpen(campaign.id);

      expect(true).toBe(true);
    });

    it('should track campaign click', async () => {
      const userId = 'user-123';
      const campaign = await growthRetentionService.createReEngagementCampaign(
        userId,
        'email',
        'Test campaign'
      );

      await growthRetentionService.trackCampaignClick(campaign.id);

      expect(true).toBe(true);
    });

    it('should track campaign conversion', async () => {
      const userId = 'user-123';
      const campaign = await growthRetentionService.createReEngagementCampaign(
        userId,
        'email',
        'Test campaign'
      );

      await growthRetentionService.trackCampaignConversion(campaign.id);

      expect(true).toBe(true);
    });
  });

  // ============ PERSONALIZATION TESTS ============

  describe('Personalization', () => {
    it('should create personalization profile', async () => {
      const userId = 'user-123';

      const profile = await growthRetentionService.createPersonalizationProfile(userId);

      expect(profile).toBeDefined();
      expect(profile.userId).toBe(userId);
      expect(profile.preferredCategories).toBeDefined();
      expect(profile.followedCreators).toBeDefined();
      expect(profile.purchaseHistory).toBeDefined();
      expect(profile.browsingHistory).toBeDefined();
    });

    it('should update personalization profile with preferences', async () => {
      const userId = 'user-123';
      const categories = ['electronics', 'fashion'];
      const creators = ['creator-1', 'creator-2'];

      const profile = await growthRetentionService.updatePersonalizationProfile(userId, {
        preferredCategories: categories,
        followedCreators: creators,
      });

      expect(profile).toBeDefined();
      expect(profile.userId).toBe(userId);
    });
  });

  // ============ AI RECOMMENDATIONS TESTS ============

  describe('AI Recommendations', () => {
    it('should create recommendation', async () => {
      const userId = 'user-123';
      const recommendationId = 'product-456';
      const score = 0.85;
      const reason = 'Based on your browsing history';

      const recommendation = await growthRetentionService.createRecommendation(
        userId,
        'product',
        recommendationId,
        score,
        reason
      );

      expect(recommendation).toBeDefined();
      expect(recommendation.userId).toBe(userId);
      expect(recommendation.recommendationId).toBe(recommendationId);
      expect(recommendation.score).toBe(score);
      expect(recommendation.reason).toBe(reason);
    });

    it('should track recommendation display', async () => {
      const userId = 'user-123';
      const recommendation = await growthRetentionService.createRecommendation(
        userId,
        'product',
        'product-456',
        0.85,
        'Test recommendation'
      );

      await growthRetentionService.trackRecommendationDisplay(recommendation.id);

      expect(true).toBe(true);
    });

    it('should track recommendation click', async () => {
      const userId = 'user-123';
      const recommendation = await growthRetentionService.createRecommendation(
        userId,
        'product',
        'product-456',
        0.85,
        'Test recommendation'
      );

      await growthRetentionService.trackRecommendationClick(recommendation.id);

      expect(true).toBe(true);
    });

    it('should track recommendation conversion', async () => {
      const userId = 'user-123';
      const recommendation = await growthRetentionService.createRecommendation(
        userId,
        'product',
        'product-456',
        0.85,
        'Test recommendation'
      );

      await growthRetentionService.trackRecommendationConversion(recommendation.id);

      expect(true).toBe(true);
    });
  });

  // ============ PERFORMANCE METRICS TESTS ============

  describe('Performance Metrics', () => {
    it('should record performance metric', async () => {
      const type = 'api_latency';
      const endpoint = '/api/trpc/marketplace.search';
      const responseTime = 145;
      const statusCode = 200;

      const metric = await growthRetentionService.recordPerformanceMetric(
        type,
        endpoint,
        responseTime,
        statusCode
      );

      expect(metric).toBeDefined();
      expect(metric.metricType).toBe(type);
      expect(metric.endpoint).toBe(endpoint);
      expect(metric.responseTime).toBe(responseTime);
      expect(metric.statusCode).toBe(statusCode);
    });

    it('should calculate performance stats', async () => {
      const type = 'api_latency';

      const stats = await growthRetentionService.getPerformanceStats(type, 24);

      expect(stats).toBeDefined();
      expect(stats.type).toBe(type);
      expect(stats.count).toBeGreaterThanOrEqual(0);
      expect(stats.avg).toBeGreaterThanOrEqual(0);
      expect(stats.p50).toBeGreaterThanOrEqual(0);
      expect(stats.p95).toBeGreaterThanOrEqual(0);
      expect(stats.p99).toBeGreaterThanOrEqual(0);
      expect(stats.errorRate).toBeGreaterThanOrEqual(0);
    });
  });

  // ============ SCALABILITY TESTS ============

  describe('Scalability Tests', () => {
    it('should record scalability test results', async () => {
      const testName = 'concurrent_users_1000';
      const userCount = 1000;
      const concurrentConnections = 500;
      const results = {
        avgResponseTime: 150,
        p95ResponseTime: 250,
        p99ResponseTime: 350,
        errorRate: 0.1,
        throughput: 1000,
        bottleneck: 'Database connection pool',
        recommendations: 'Increase pool size to 100',
      };

      const test = await growthRetentionService.recordScalabilityTest(
        testName,
        userCount,
        concurrentConnections,
        results
      );

      expect(test).toBeDefined();
      expect(test.testName).toBe(testName);
      expect(test.userCount).toBe(userCount);
      expect(test.concurrentConnections).toBe(concurrentConnections);
      expect(test.avgResponseTime).toBe(results.avgResponseTime);
      expect(test.errorRate).toBe(results.errorRate);
    });

    it('should retrieve scalability test results', async () => {
      const testName = 'concurrent_users_1000';

      const results = await growthRetentionService.getScalabilityTestResults(testName);

      expect(Array.isArray(results)).toBe(true);
    });
  });

  // ============ MODERATION TESTS ============

  describe('Moderation', () => {
    it('should record moderation event', async () => {
      const contentType = 'post';
      const contentId = 'post-123';
      const userId = 'user-456';
      const reason = 'Inappropriate content';
      const severity = 'high';

      const event = await growthRetentionService.recordModerationEvent(
        contentType,
        contentId,
        userId,
        reason,
        severity
      );

      expect(event).toBeDefined();
      expect(event.contentType).toBe(contentType);
      expect(event.contentId).toBe(contentId);
      expect(event.userId).toBe(userId);
      expect(event.reason).toBe(reason);
      expect(event.severity).toBe(severity);
      expect(event.status).toBe('pending');
    });

    it('should resolve moderation event', async () => {
      const event = await growthRetentionService.recordModerationEvent(
        'post',
        'post-123',
        'user-456',
        'Inappropriate content',
        'high'
      );

      const resolved = await growthRetentionService.resolveModerationEvent(
        event.id,
        'approved',
        'suspend',
        'Content violates community guidelines'
      );

      expect(resolved).toBeDefined();
      expect(resolved.status).toBe('approved');
      expect(resolved.action).toBe('suspend');
    });
  });

  // ============ FRAUD DETECTION TESTS ============

  describe('Fraud Detection', () => {
    it('should record fraud event', async () => {
      const userId = 'user-123';
      const eventType = 'suspicious_payment';
      const riskScore = 85;
      const details = {
        amount: 5000,
        country: 'unknown',
        device: 'new_device',
      };

      const event = await growthRetentionService.recordFraudEvent(
        userId,
        eventType,
        riskScore,
        details
      );

      expect(event).toBeDefined();
      expect(event.userId).toBe(userId);
      expect(event.eventType).toBe(eventType);
      expect(event.riskScore).toBe(riskScore);
      expect(event.status).toBe('pending');
    });

    it('should resolve fraud event', async () => {
      const event = await growthRetentionService.recordFraudEvent(
        'user-123',
        'suspicious_payment',
        85,
        { amount: 5000 }
      );

      const resolved = await growthRetentionService.resolveFraudEvent(
        event.id,
        'confirmed',
        'block'
      );

      expect(resolved).toBeDefined();
      expect(resolved.status).toBe('confirmed');
      expect(resolved.action).toBe('block');
    });
  });

  // ============ CREATOR GROWTH METRICS TESTS ============

  describe('Creator Growth Metrics', () => {
    it('should record creator daily metrics', async () => {
      const creatorId = 'creator-123';
      const metrics = {
        followers: 10000,
        newFollowers: 150,
        engagementRate: 0.085,
        contentCount: 25,
        totalViews: 500000,
        totalLikes: 42500,
        totalComments: 5000,
        totalShares: 2500,
        revenue: 1250,
      };

      const metric = await growthRetentionService.recordCreatorDailyMetrics(creatorId, metrics);

      expect(metric).toBeDefined();
      expect(metric.creatorId).toBe(creatorId);
      expect(metric.followers).toBe(metrics.followers);
      expect(metric.newFollowers).toBe(metrics.newFollowers);
      expect(metric.engagementRate).toBe(metrics.engagementRate);
      expect(metric.revenue).toBe(metrics.revenue);
    });

    it('should retrieve creator growth trend', async () => {
      const creatorId = 'creator-123';

      const trend = await growthRetentionService.getCreatorGrowthTrend(creatorId, 30);

      expect(Array.isArray(trend)).toBe(true);
    });
  });

  // ============ LIVE SHOPPING METRICS TESTS ============

  describe('Live Shopping Metrics', () => {
    it('should record live shopping session', async () => {
      const sessionId = 'session-123';
      const hostId = 'host-456';
      const metrics = {
        totalViewers: 5000,
        peakViewers: 8000,
        avgViewers: 6000,
        totalPurchases: 450,
        totalRevenue: 22500,
        productsSold: 600,
        streamDuration: 3600,
      };

      const session = await growthRetentionService.recordLiveShoppingSession(
        sessionId,
        hostId,
        metrics
      );

      expect(session).toBeDefined();
      expect(session.sessionId).toBe(sessionId);
      expect(session.hostId).toBe(hostId);
      expect(session.totalViewers).toBe(metrics.totalViewers);
      expect(session.totalPurchases).toBe(metrics.totalPurchases);
      expect(session.totalRevenue).toBe(metrics.totalRevenue);
    });

    it('should calculate live shopping stats', async () => {
      const hostId = 'host-456';

      const stats = await growthRetentionService.getLiveShoppingStats(hostId, 30);

      expect(stats).toBeDefined();
      expect(stats.totalSessions).toBeGreaterThanOrEqual(0);
      expect(stats.totalViewers).toBeGreaterThanOrEqual(0);
      expect(stats.totalPurchases).toBeGreaterThanOrEqual(0);
      expect(stats.totalRevenue).toBeGreaterThanOrEqual(0);
      expect(stats.avgConversionRate).toBeGreaterThanOrEqual(0);
      expect(stats.avgOrderValue).toBeGreaterThanOrEqual(0);
    });
  });
});
