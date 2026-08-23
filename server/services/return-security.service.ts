/**
 * Return Security Service
 * Fraud detection, authorization, and security controls
 */

import { TRPCError } from '@trpc/server';

/**
 * Fraud risk assessment
 */
export interface FraudRiskAssessment {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  score: number; // 0-100
  reasons: string[];
  requiresManualReview: boolean;
}

/**
 * Return Security Service
 */
export class ReturnSecurityService {
  /**
   * Assess fraud risk for return request
   */
  static assessFraudRisk(
    userId: string,
    orderId: string,
    returnAmount: number,
    itemCount: number,
    userReturnHistory: {
      totalReturns: number;
      approvedReturns: number;
      rejectedReturns: number;
      disputedReturns: number;
      averageReturnValue: number;
    }
  ): FraudRiskAssessment {
    let score = 0;
    const reasons: string[] = [];

    // Check return frequency
    if (userReturnHistory.totalReturns > 10) {
      score += 15;
      reasons.push('High return frequency');
    } else if (userReturnHistory.totalReturns > 5) {
      score += 8;
    }

    // Check rejection rate
    const rejectionRate = userReturnHistory.rejectedReturns / Math.max(userReturnHistory.totalReturns, 1);
    if (rejectionRate > 0.3) {
      score += 20;
      reasons.push('High rejection rate');
    }

    // Check dispute rate
    const disputeRate = userReturnHistory.disputedReturns / Math.max(userReturnHistory.totalReturns, 1);
    if (disputeRate > 0.2) {
      score += 25;
      reasons.push('High dispute rate');
    }

    // Check return amount anomaly
    if (returnAmount > userReturnHistory.averageReturnValue * 2) {
      score += 12;
      reasons.push('Unusually high return amount');
    }

    // Check bulk return
    if (itemCount > 5) {
      score += 10;
      reasons.push('Bulk return request');
    }

    // Check for pattern abuse
    if (userReturnHistory.totalReturns > 0 && userReturnHistory.approvedReturns === userReturnHistory.totalReturns) {
      // All returns approved - could be legitimate or pattern
      if (userReturnHistory.totalReturns > 3) {
        score += 5;
        reasons.push('All previous returns approved');
      }
    }

    // Determine risk level
    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (score >= 80) {
      riskLevel = 'critical';
    } else if (score >= 60) {
      riskLevel = 'high';
    } else if (score >= 40) {
      riskLevel = 'medium';
    } else {
      riskLevel = 'low';
    }

    return {
      riskLevel,
      score: Math.min(score, 100),
      reasons,
      requiresManualReview: score >= 50,
    };
  }

  /**
   * Check authorization for return request
   */
  static checkReturnAuthorization(
    userId: string,
    requestUserId: string,
    userRole?: string
  ): {
    authorized: boolean;
    reason?: string;
  } {
    // User can create return for their own order
    if (userId === requestUserId) {
      return { authorized: true };
    }

    // Admin can create return for any order
    if (userRole === 'admin') {
      return { authorized: true };
    }

    return {
      authorized: false,
      reason: 'User does not have permission to create return for this order',
    };
  }

  /**
   * Check authorization for refund approval
   */
  static checkRefundApprovalAuthorization(userRole?: string): {
    authorized: boolean;
    reason?: string;
  } {
    if (userRole === 'admin') {
      return { authorized: true };
    }

    return {
      authorized: false,
      reason: 'Only admins can approve refunds',
    };
  }

  /**
   * Validate return request data
   */
  static validateReturnRequestData(data: {
    reason?: string;
    description?: string;
    items?: Array<{
      quantity?: number;
      condition?: string;
    }>;
  }): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!data.reason || data.reason.trim().length === 0) {
      errors.push('Return reason is required');
    }

    if (!data.items || data.items.length === 0) {
      errors.push('At least one item must be included in return');
    } else {
      for (let i = 0; i < data.items.length; i++) {
        const item = data.items[i];
        if (!item.quantity || item.quantity <= 0) {
          errors.push(`Item ${i + 1}: Quantity must be greater than 0`);
        }
        if (!item.condition || item.condition.trim().length === 0) {
          errors.push(`Item ${i + 1}: Item condition is required`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate refund request data
   */
  static validateRefundRequestData(data: {
    amount?: number;
    refundMethod?: string;
    reason?: string;
  }): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!data.amount || data.amount <= 0) {
      errors.push('Refund amount must be greater than 0');
    }

    const validMethods = ['wallet', 'original_payment', 'bank_transfer'];
    if (!data.refundMethod || !validMethods.includes(data.refundMethod)) {
      errors.push('Invalid refund method');
    }

    if (!data.reason || data.reason.trim().length === 0) {
      errors.push('Refund reason is required');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate exchange request data
   */
  static validateExchangeRequestData(data: {
    originalProductId?: string;
    exchangeProductId?: string;
    quantity?: number;
    reason?: string;
  }): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!data.originalProductId || data.originalProductId.trim().length === 0) {
      errors.push('Original product ID is required');
    }

    if (!data.exchangeProductId || data.exchangeProductId.trim().length === 0) {
      errors.push('Exchange product ID is required');
    }

    if (!data.quantity || data.quantity <= 0) {
      errors.push('Exchange quantity must be greater than 0');
    }

    if (!data.reason || data.reason.trim().length === 0) {
      errors.push('Exchange reason is required');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check for duplicate return
   */
  static checkForDuplicateReturn(
    orderId: string,
    existingReturns: Array<{ id: string; status: string; createdAt: number }>
  ): {
    isDuplicate: boolean;
    reason?: string;
    existingReturnId?: string;
  } {
    // Check for active returns on same order
    const activeReturn = existingReturns.find(
      (r) => !['completed', 'cancelled', 'rejected'].includes(r.status)
    );

    if (activeReturn) {
      return {
        isDuplicate: true,
        reason: 'An active return already exists for this order',
        existingReturnId: activeReturn.id,
      };
    }

    // Check for duplicate within 24 hours
    const now = Date.now();
    const recentReturn = existingReturns.find((r) => now - r.createdAt < 24 * 60 * 60 * 1000);

    if (recentReturn) {
      return {
        isDuplicate: true,
        reason: 'A return was recently created for this order',
        existingReturnId: recentReturn.id,
      };
    }

    return {
      isDuplicate: false,
    };
  }

  /**
   * Check return window
   */
  static checkReturnWindow(
    orderCreatedAt: number,
    returnWindowDays: number = 30
  ): {
    withinWindow: boolean;
    daysRemaining: number;
    reason?: string;
  } {
    const now = Date.now();
    const windowEnd = orderCreatedAt + returnWindowDays * 24 * 60 * 60 * 1000;
    const daysRemaining = Math.ceil((windowEnd - now) / (24 * 60 * 60 * 1000));

    if (now > windowEnd) {
      return {
        withinWindow: false,
        daysRemaining: 0,
        reason: `Return window has expired. Orders can be returned within ${returnWindowDays} days.`,
      };
    }

    return {
      withinWindow: true,
      daysRemaining,
    };
  }

  /**
   * Calculate fraud score for refund
   */
  static calculateRefundFraudScore(
    userId: string,
    amount: number,
    method: string,
    userWalletBalance: number,
    userPaymentMethods: number,
    previousRefunds: number
  ): number {
    let score = 0;

    // High refund amount
    if (amount > 10000000) {
      // > 100,000 MMK
      score += 20;
    } else if (amount > 5000000) {
      score += 10;
    }

    // Wallet refund with low balance
    if (method === 'wallet' && userWalletBalance < amount) {
      score += 15;
    }

    // Bank transfer without payment methods
    if (method === 'bank_transfer' && userPaymentMethods === 0) {
      score += 20;
    }

    // Frequent refunds
    if (previousRefunds > 5) {
      score += 15;
    }

    return Math.min(score, 100);
  }

  /**
   * Sanitize return data
   */
  static sanitizeReturnData(data: any): any {
    return {
      reason: (data.reason || '').trim(),
      description: (data.description || '').trim(),
      items: Array.isArray(data.items)
        ? data.items.map((item: any) => ({
            productId: (item.productId || '').trim(),
            variantId: (item.variantId || '').trim(),
            quantity: Math.max(0, parseInt(item.quantity) || 0),
            condition: (item.condition || '').trim(),
          }))
        : [],
    };
  }
}

/**
 * Export singleton instance
 */
export const returnSecurityService = ReturnSecurityService;
