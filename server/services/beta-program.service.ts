import { db } from '../db';
import { betaApplications, betaInvitations, betaFeedback, betaSurveys, betaMetrics, betaIssues, betaReleaseNotes, betaUserSessions, betaUserBehavior } from '../../drizzle/schema-beta-program';
import { eq, and, desc, lt, gte } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { TRPCError } from '@trpc/server';

export class BetaProgramService {
  /**
   * Create beta application
   */
  static async createApplication(userId: string, data: {
    email: string;
    fullName: string;
    reason: string;
    experience: string;
    interests: string[];
  }) {
    const id = uuidv4();
    await db.insert(betaApplications).values({
      id,
      userId,
      email: data.email,
      fullName: data.fullName,
      reason: data.reason,
      experience: data.experience,
      interests: JSON.stringify(data.interests),
      status: 'pending',
      appliedAt: Date.now(),
    });
    return { id, status: 'pending' };
  }

  /**
   * Get beta application
   */
  static async getApplication(applicationId: string) {
    const app = await db.query.betaApplications.findFirst({
      where: eq(betaApplications.id, applicationId),
    });
    if (!app) throw new TRPCError({ code: 'NOT_FOUND' });
    return {
      ...app,
      interests: JSON.parse(app.interests),
    };
  }

  /**
   * Approve beta application
   */
  static async approveApplication(applicationId: string) {
    await db.update(betaApplications)
      .set({
        status: 'approved',
        approvedAt: Date.now(),
      })
      .where(eq(betaApplications.id, applicationId));
    return { success: true };
  }

  /**
   * Reject beta application
   */
  static async rejectApplication(applicationId: string, reason: string) {
    await db.update(betaApplications)
      .set({
        status: 'rejected',
        rejectionReason: reason,
      })
      .where(eq(betaApplications.id, applicationId));
    return { success: true };
  }

  /**
   * Send beta invitation
   */
  static async sendInvitation(applicationId: string, stage: number) {
    const app = await this.getApplication(applicationId);
    const inviteCode = uuidv4().substring(0, 8).toUpperCase();
    const id = uuidv4();
    
    await db.insert(betaInvitations).values({
      id,
      applicationId,
      userId: app.userId,
      email: app.email,
      inviteCode,
      stage,
      status: 'pending',
      invitedAt: Date.now(),
      expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000), // 30 days
    });

    await db.update(betaApplications)
      .set({
        status: 'invited',
        invitedAt: Date.now(),
      })
      .where(eq(betaApplications.id, applicationId));

    return { inviteCode, expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000) };
  }

  /**
   * Accept beta invitation
   */
  static async acceptInvitation(inviteCode: string) {
    const invitation = await db.query.betaInvitations.findFirst({
      where: eq(betaInvitations.inviteCode, inviteCode),
    });
    if (!invitation) throw new TRPCError({ code: 'NOT_FOUND' });
    if (invitation.status !== 'pending') throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invitation already used' });
    if (invitation.expiresAt < Date.now()) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invitation expired' });

    await db.update(betaInvitations)
      .set({
        status: 'accepted',
        acceptedAt: Date.now(),
      })
      .where(eq(betaInvitations.id, invitation.id));

    return { success: true, stage: invitation.stage };
  }

  /**
   * Submit feedback
   */
  static async submitFeedback(userId: string, data: {
    type: string;
    category: string;
    title: string;
    description: string;
    severity?: string;
    attachments?: string[];
  }) {
    const id = uuidv4();
    await db.insert(betaFeedback).values({
      id,
      userId,
      type: data.type,
      category: data.category,
      title: data.title,
      description: data.description,
      severity: data.severity || 'medium',
      status: 'open',
      attachments: data.attachments ? JSON.stringify(data.attachments) : null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return { id, status: 'open' };
  }

  /**
   * Get user feedback
   */
  static async getUserFeedback(userId: string, limit = 50, offset = 0) {
    const feedback = await db.query.betaFeedback.findMany({
      where: eq(betaFeedback.userId, userId),
      limit,
      offset,
      orderBy: desc(betaFeedback.createdAt),
    });
    return feedback.map((f: any) => ({
      ...f,
      attachments: f.attachments ? JSON.parse(f.attachments) : [],
    }));
  }

  /**
   * Submit survey
   */
  static async submitSurvey(userId: string, data: {
    overallSatisfaction: number;
    easeOfUse: number;
    featureCompleteness: number;
    performanceRating: number;
    recommendationLikelihood: number;
    mostLikedFeatures: string[];
    leastLikedFeatures: string[];
    improvementSuggestions: string;
    wouldRecommend: boolean;
  }) {
    const id = uuidv4();
    await db.insert(betaSurveys).values({
      id,
      userId,
      overallSatisfaction: data.overallSatisfaction,
      easeOfUse: data.easeOfUse,
      featureCompleteness: data.featureCompleteness,
      performanceRating: data.performanceRating,
      recommendationLikelihood: data.recommendationLikelihood,
      mostLikedFeatures: JSON.stringify(data.mostLikedFeatures),
      leastLikedFeatures: JSON.stringify(data.leastLikedFeatures),
      improvementSuggestions: data.improvementSuggestions,
      wouldRecommend: data.wouldRecommend,
      completedAt: Date.now(),
    });
    return { id, success: true };
  }

  /**
   * Get beta metrics
   */
  static async getMetrics(date: string, stage: number) {
    const metrics = await db.query.betaMetrics.findFirst({
      where: and(
        eq(betaMetrics.date, date),
        eq(betaMetrics.stage, stage)
      ),
    });
    return metrics || null;
  }

  /**
   * Record daily metrics
   */
  static async recordDailyMetrics(date: string, stage: number, data: {
    totalUsers: number;
    activeUsers: number;
    newUsers: number;
    returningUsers: number;
    sessionCount: number;
    averageSessionDuration: number;
    creatorCount: number;
    activeCreators: number;
    marketplaceTransactions: number;
    totalRevenue: number;
    averageOrderValue: number;
    liveShoppingEvents: number;
    liveShoppingViewers: number;
    aiAssistantUsage: number;
    searchQueries: number;
    businessSuiteUsers: number;
    retentionRate: number;
    churnRate: number;
    crashCount: number;
    errorRate: number;
  }) {
    const id = uuidv4();
    await db.insert(betaMetrics).values({
      id,
      date,
      stage,
      ...data,
    });
    return { id, success: true };
  }

  /**
   * Get metrics trend
   */
  static async getMetricsTrend(stage: number, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateStr = startDate.toISOString().split('T')[0];

    const metrics = await db.query.betaMetrics.findMany({
      where: and(
        eq(betaMetrics.stage, stage),
        gte(betaMetrics.date, startDateStr)
      ),
      orderBy: desc(betaMetrics.date),
    });
    return metrics;
  }

  /**
   * Create issue from feedback
   */
  static async createIssueFromFeedback(feedbackId: string, data: {
    severity: string;
    priority: string;
    reproductionSteps?: string;
  }) {
    const feedback = await db.query.betaFeedback.findFirst({
      where: eq(betaFeedback.id, feedbackId),
    });
    if (!feedback) throw new TRPCError({ code: 'NOT_FOUND' });

    const id = uuidv4();
    await db.insert(betaIssues).values({
      id,
      feedbackId,
      title: feedback.title,
      description: feedback.description,
      severity: data.severity,
      priority: data.priority,
      status: 'open',
      reproductionSteps: data.reproductionSteps,
      affectedUsers: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await db.update(betaFeedback)
      .set({ status: 'in_progress' })
      .where(eq(betaFeedback.id, feedbackId));

    return { id, status: 'open' };
  }

  /**
   * Get open issues
   */
  static async getOpenIssues(limit = 50, offset = 0) {
    const issues = await db.query.betaIssues.findMany({
      where: eq(betaIssues.status, 'open'),
      limit,
      offset,
      orderBy: desc(betaIssues.priority),
    });
    return issues;
  }

  /**
   * Update issue status
   */
  static async updateIssueStatus(issueId: string, status: string, resolution?: string) {
    const updateData: any = { status, updatedAt: Date.now() };
    if (status === 'resolved') {
      updateData.resolvedAt = Date.now();
      updateData.resolution = resolution;
    }

    await db.update(betaIssues)
      .set(updateData)
      .where(eq(betaIssues.id, issueId));

    return { success: true };
  }

  /**
   * Record user session
   */
  static async recordUserSession(userId: string, data: {
    sessionId: string;
    startTime: number;
    endTime: number;
    duration: number;
    features: string[];
    errors: string[];
    deviceType: string;
    osType: string;
    browserType: string;
    appVersion: string;
  }) {
    const id = uuidv4();
    await db.insert(betaUserSessions).values({
      id,
      userId,
      sessionId: data.sessionId,
      startTime: data.startTime,
      endTime: data.endTime,
      duration: data.duration,
      features: JSON.stringify(data.features),
      errors: JSON.stringify(data.errors),
      deviceType: data.deviceType,
      osType: data.osType,
      browserType: data.browserType,
      appVersion: data.appVersion,
    });
    return { id, success: true };
  }

  /**
   * Get user behavior
   */
  static async getUserBehavior(userId: string, date: string) {
    const behavior = await db.query.betaUserBehavior.findFirst({
      where: and(
        eq(betaUserBehavior.userId, userId),
        eq(betaUserBehavior.date, date)
      ),
    });
    return behavior || null;
  }

  /**
   * Record user behavior
   */
  static async recordUserBehavior(userId: string, date: string, data: {
    sessionCount: number;
    totalSessionDuration: number;
    featuresUsed: string[];
    marketplaceActivity: number;
    creatorActivity: number;
    aiAssistantUsage: number;
    liveShoppingActivity: number;
    businessSuiteActivity: number;
    socialActivity: number;
    errors: number;
    crashes: number;
  }) {
    const id = uuidv4();
    await db.insert(betaUserBehavior).values({
      id,
      userId,
      date,
      sessionCount: data.sessionCount,
      totalSessionDuration: data.totalSessionDuration,
      featuresUsed: JSON.stringify(data.featuresUsed),
      marketplaceActivity: data.marketplaceActivity,
      creatorActivity: data.creatorActivity,
      aiAssistantUsage: data.aiAssistantUsage,
      liveShoppingActivity: data.liveShoppingActivity,
      businessSuiteActivity: data.businessSuiteActivity,
      socialActivity: data.socialActivity,
      errors: data.errors,
      crashes: data.crashes,
    });
    return { id, success: true };
  }

  /**
   * Create release notes
   */
  static async createReleaseNotes(data: {
    version: string;
    stage: number;
    releaseDate: number;
    newFeatures: string[];
    improvements: string[];
    bugFixes: string[];
    knownIssues: string[];
    performanceImprovements: string[];
    securityUpdates: string[];
    breakingChanges: string[];
  }) {
    const id = uuidv4();
    await db.insert(betaReleaseNotes).values({
      id,
      version: data.version,
      stage: data.stage,
      releaseDate: data.releaseDate,
      newFeatures: JSON.stringify(data.newFeatures),
      improvements: JSON.stringify(data.improvements),
      bugFixes: JSON.stringify(data.bugFixes),
      knownIssues: JSON.stringify(data.knownIssues),
      performanceImprovements: JSON.stringify(data.performanceImprovements),
      securityUpdates: JSON.stringify(data.securityUpdates),
      breakingChanges: JSON.stringify(data.breakingChanges),
    });
    return { id, success: true };
  }

  /**
   * Get release notes
   */
  static async getReleaseNotes(version: string) {
    const notes = await db.query.betaReleaseNotes.findFirst({
      where: eq(betaReleaseNotes.version, version),
    });
    if (!notes) return null;
    return {
      ...notes,
      newFeatures: JSON.parse(notes.newFeatures),
      improvements: JSON.parse(notes.improvements),
      bugFixes: JSON.parse(notes.bugFixes),
      knownIssues: JSON.parse(notes.knownIssues),
      performanceImprovements: JSON.parse(notes.performanceImprovements),
      securityUpdates: JSON.parse(notes.securityUpdates),
      breakingChanges: JSON.parse(notes.breakingChanges),
    };
  }

  /**
   * Get beta statistics
   */
  static async getBetaStatistics(stage: number) {
    const applications = await db.query.betaApplications.findMany({
      where: eq(betaApplications.status, 'approved'),
    });

    const invitations = await db.query.betaInvitations.findMany({
      where: and(
        eq(betaInvitations.stage, stage),
        eq(betaInvitations.status, 'accepted')
      ),
    });

    const feedback = await db.query.betaFeedback.findMany({
      where: eq(betaFeedback.status, 'open'),
    });

    const surveys = await db.query.betaSurveys.findMany();

    const avgSatisfaction = surveys.length > 0
      ? surveys.reduce((sum: number, s: any) => sum + (s.overallSatisfaction || 0), 0) / surveys.length
      : 0;

    const nps = surveys.length > 0
      ? surveys.reduce((sum: number, s: any) => sum + (s.recommendationLikelihood || 0), 0) / surveys.length
      : 0;

    return {
      totalApplications: applications.length,
      activeUsers: invitations.length,
      openFeedback: feedback.length,
      completedSurveys: surveys.length,
      averageSatisfaction: Math.round(avgSatisfaction * 10) / 10,
      nps: Math.round(nps * 10) / 10,
    };
  }
}
