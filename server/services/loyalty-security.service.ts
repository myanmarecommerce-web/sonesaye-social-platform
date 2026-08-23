/**
 * Loyalty Security Service
 * Fraud detection, authorization, and security controls for loyalty programs
 */

import { TRPCError } from '@trpc/server';

/**
 * Loyalty Security Service
 */
export class LoyaltySecurityService {
  /**
   * Check authorization for loyalty operations
   */
  static checkLoyaltyAuthorization(
    userId: string,
    requestUserId: string,
    userRole?: string
  ): {
    authorized: boolean;
    reason?: string;
  } {
    // User can access their own loyalty account
    if (userId === requestUserId) {
      return { authorized: true };
    }

    // Admin can access any loyalty account
    if (userRole === 'admin') {
      return { authorized: true };
    }

    return {
      authorized: false,
      reason: 'User does not have permission to access this loyalty account',
    };
  }

  /**
   * Check authorization for coupon operations
   */
  static checkCouponAuthorization(userRole?: string): {
    authorized: boolean;
    reason?: string;
  } {
    if (userRole === 'admin' || userRole === 'business_owner') {
      return { authorized: true };
    }

    return {
      authorized: false,
      reason: 'Only admins and business owners can manage coupons',
    };
  }

  /**
   * Detect suspicious loyalty activity
   */
  static detectSuspiciousActivity(
    userId: string,
    activityType: string,
    recentActivities: Array<{
      type: string;
      timestamp: number;
    }>
  ): {
    suspicious: boolean;
    riskLevel: string;
    reasons: string[];
  } {
    const reasons: string[] = [];
    let riskLevel = 'low';

    // Check for rapid point redemptions
    const recentRedemptions = recentActivities.filter(
      (a) => a.type === 'points_redeemed' && Date.now() - a.timestamp < 3600000
    ); // 1 hour

    if (recentRedemptions.length > 5) {
      reasons.push('Rapid point redemptions detected');
      riskLevel = 'high';
    }

    // Check for bulk coupon usage
    const recentCouponUse = recentActivities.filter(
      (a) => a.type === 'coupon_redeemed' && Date.now() - a.timestamp < 86400000
    ); // 24 hours

    if (recentCouponUse.length > 10) {
      reasons.push('Excessive coupon usage');
      riskLevel = 'high';
    }

    // Check for unusual tier upgrade
    const tierUpgrades = recentActivities.filter(
      (a) => a.type === 'tier_upgraded' && Date.now() - a.timestamp < 604800000
    ); // 7 days

    if (tierUpgrades.length > 2) {
      reasons.push('Multiple tier upgrades in short period');
      riskLevel = 'medium';
    }

    return {
      suspicious: riskLevel !== 'low',
      riskLevel,
      reasons,
    };
  }

  /**
   * Validate points transaction
   */
  static validatePointsTransaction(
    points: number,
    currentBalance: number,
    transactionType: string
  ): {
    valid: boolean;
    error?: string;
  } {
    if (points <= 0) {
      return {
        valid: false,
        error: 'Points must be greater than 0',
      };
    }

    if (transactionType === 'deduct' && currentBalance < points) {
      return {
        valid: false,
        error: 'Insufficient points balance',
      };
    }

    if (points > 1000000) {
      return {
        valid: false,
        error: 'Points transaction exceeds maximum limit',
      };
    }

    return { valid: true };
  }

  /**
   * Validate coupon code format
   */
  static validateCouponCodeFormat(code: string): {
    valid: boolean;
    error?: string;
  } {
    if (!code || code.trim().length === 0) {
      return {
        valid: false,
        error: 'Coupon code is required',
      };
    }

    if (code.length > 50) {
      return {
        valid: false,
        error: 'Coupon code is too long',
      };
    }

    // Allow alphanumeric and hyphens
    if (!/^[A-Z0-9-]+$/i.test(code)) {
      return {
        valid: false,
        error: 'Coupon code contains invalid characters',
      };
    }

    return { valid: true };
  }

  /**
   * Check for coupon abuse
   */
  static checkCouponAbuse(
    userId: string,
    couponId: string,
    userRedemptions: number,
    maxRedemptionsPerUser: number
  ): {
    abusive: boolean;
    reason?: string;
  } {
    if (userRedemptions >= maxRedemptionsPerUser) {
      return {
        abusive: true,
        reason: 'User has reached maximum coupon usage limit',
      };
    }

    return { abusive: false };
  }

  /**
   * Calculate fraud score for loyalty activity
   */
  static calculateLoyaltyFraudScore(
    userId: string,
    accountAge: number,
    totalTransactions: number,
    recentActivity: Array<any>
  ): number {
    let score = 0;

    // New account
    if (accountAge < 86400000) {
      // < 1 day
      score += 20;
    } else if (accountAge < 604800000) {
      // < 7 days
      score += 10;
    }

    // No transaction history
    if (totalTransactions === 0) {
      score += 15;
    }

    // High activity in short period
    const recentCount = recentActivity.filter((a) => Date.now() - a.timestamp < 3600000).length;
    if (recentCount > 20) {
      score += 25;
    }

    // Suspicious patterns
    const suspiciousPatterns = recentActivity.filter((a) =>
      ['rapid_redemptions', 'bulk_coupon_usage', 'unusual_tier_upgrade'].includes(a.type)
    );

    if (suspiciousPatterns.length > 0) {
      score += 20;
    }

    return Math.min(score, 100);
  }

  /**
   * Validate referral code format
   */
  static validateReferralCodeFormat(code: string): {
    valid: boolean;
    error?: string;
  } {
    if (!code || code.trim().length === 0) {
      return {
        valid: false,
        error: 'Referral code is required',
      };
    }

    if (code.length !== 8) {
      return {
        valid: false,
        error: 'Referral code must be 8 characters',
      };
    }

    if (!/^[A-Z0-9]+$/.test(code)) {
      return {
        valid: false,
        error: 'Referral code must be alphanumeric',
      };
    }

    return { valid: true };
  }

  /**
   * Check referral abuse
   */
  static checkReferralAbuse(
    referrerId: string,
    referralCount: number,
    completedReferrals: number
  ): {
    abusive: boolean;
    reason?: string;
  } {
    // Check for excessive referrals without conversions
    const conversionRate = completedReferrals / Math.max(referralCount, 1);

    if (referralCount > 100 && conversionRate < 0.1) {
      return {
        abusive: true,
        reason: 'Suspicious referral pattern detected',
      };
    }

    return { abusive: false };
  }

  /**
   * Sanitize loyalty data
   */
  static sanitizeLoyaltyData(data: any): any {
    return {
      programId: (data.programId || '').trim(),
      userId: (data.userId || '').trim(),
      points: Math.max(0, parseInt(data.points) || 0),
      reason: (data.reason || '').trim(),
      metadata: typeof data.metadata === 'object' ? data.metadata : {},
    };
  }

  /**
   * Sanitize coupon data
   */
  static sanitizeCouponData(data: any): any {
    return {
      code: (data.code || '').toUpperCase().trim(),
      discountValue: Math.max(0, parseFloat(data.discountValue) || 0),
      minPurchaseAmount: Math.max(0, parseInt(data.minPurchaseAmount) || 0),
      maxUsagePerUser: Math.max(1, parseInt(data.maxUsagePerUser) || 1),
    };
  }

  /**
   * Log security event
   */
  static logSecurityEvent(
    userId: string,
    eventType: string,
    severity: string,
    details: Record<string, any>
  ): void {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[LOYALTY SECURITY] ${eventType} (${severity}):`, {
        userId,
        details,
        timestamp: new Date().toISOString(),
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const loyaltySecurityService = LoyaltySecurityService;
