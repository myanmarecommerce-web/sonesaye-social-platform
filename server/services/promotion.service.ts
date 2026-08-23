/**
 * Promotion Rules Engine Service
 * Dynamic promotion rule evaluation and application
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Promotion evaluation result
 */
export interface PromotionEvaluationResult {
  applicable: boolean;
  promotionId?: string;
  pointsBonus?: number;
  discountAmount?: number;
  discountPercentage?: number;
  reason?: string;
}

/**
 * Promotion Service
 */
export class PromotionService {
  /**
   * Evaluate applicable promotions
   */
  static async evaluatePromotions(
    businessId: string,
    userId: string,
    cartTotal: number,
    cartItems: Array<any>,
    userTier?: string,
    isNewCustomer?: boolean
  ): Promise<PromotionEvaluationResult[]> {
    try {
      const promotions = await this.getActivePromotions(businessId);
      const results: PromotionEvaluationResult[] = [];

      for (const promotion of promotions) {
        const evaluation = await this.evaluatePromotion(
          promotion,
          userId,
          cartTotal,
          cartItems,
          userTier,
          isNewCustomer
        );

        if (evaluation.applicable) {
          results.push(evaluation);
        }
      }

      return results;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Promotion evaluation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Evaluate single promotion
   */
  static async evaluatePromotion(
    promotion: any,
    userId: string,
    cartTotal: number,
    cartItems: Array<any>,
    userTier?: string,
    isNewCustomer?: boolean
  ): Promise<PromotionEvaluationResult> {
    try {
      // Check if active
      if (!promotion.isActive) {
        return { applicable: false };
      }

      // Check validity window
      const now = Date.now();
      if (now < promotion.validFrom || now > promotion.validUntil) {
        return { applicable: false };
      }

      // Check redemption limit
      if (promotion.maxRedemptionsTotal && promotion.currentRedemptions >= promotion.maxRedemptionsTotal) {
        return { applicable: false };
      }

      // Evaluate based on type
      let applicable = false;
      let pointsBonus = 0;
      let discountAmount = 0;
      let discountPercentage = 0;

      switch (promotion.type) {
        case 'minimum_purchase':
          applicable = this.evaluateMinimumPurchase(promotion, cartTotal);
          break;

        case 'category_specific':
          applicable = this.evaluateCategorySpecific(promotion, cartItems);
          break;

        case 'product_specific':
          applicable = this.evaluateProductSpecific(promotion, cartItems);
          break;

        case 'new_customer':
          applicable = isNewCustomer || false;
          break;

        case 'seasonal':
          applicable = this.evaluateSeasonal(promotion);
          break;

        case 'flash_sale':
          applicable = this.evaluateFlashSale(promotion);
          break;

        case 'loyalty_tier':
          applicable = this.evaluateLoyaltyTier(promotion, userTier);
          break;

        case 'referral':
          applicable = this.evaluateReferral(promotion);
          break;
      }

      if (!applicable) {
        return { applicable: false };
      }

      // Calculate benefits
      if (promotion.pointsBonus) {
        pointsBonus = promotion.pointsBonus;
      }

      if (promotion.discountPercentage) {
        discountPercentage = promotion.discountPercentage;
        discountAmount = Math.floor(cartTotal * (promotion.discountPercentage / 100));
      } else if (promotion.discountFixed) {
        discountAmount = promotion.discountFixed;
      }

      return {
        applicable: true,
        promotionId: promotion.id,
        pointsBonus,
        discountAmount,
        discountPercentage,
      };
    } catch (error) {
      return { applicable: false };
    }
  }

  /**
   * Evaluate minimum purchase rule
   */
  private static evaluateMinimumPurchase(promotion: any, cartTotal: number): boolean {
    const conditions = promotion.conditions || {};
    const minAmount = conditions.minimumAmount || 0;
    return cartTotal >= minAmount;
  }

  /**
   * Evaluate category specific rule
   */
  private static evaluateCategorySpecific(promotion: any, cartItems: Array<any>): boolean {
    const conditions = promotion.conditions || {};
    const categories = conditions.categories || [];

    if (categories.length === 0) return false;

    return cartItems.some((item) => categories.includes(item.categoryId));
  }

  /**
   * Evaluate product specific rule
   */
  private static evaluateProductSpecific(promotion: any, cartItems: Array<any>): boolean {
    const conditions = promotion.conditions || {};
    const products = conditions.products || [];

    if (products.length === 0) return false;

    return cartItems.some((item) => products.includes(item.productId));
  }

  /**
   * Evaluate seasonal rule
   */
  private static evaluateSeasonal(promotion: any): boolean {
    const conditions = promotion.conditions || {};
    const season = conditions.season || '';

    if (!season) return false;

    const month = new Date().getMonth() + 1;
    const seasons: Record<string, number[]> = {
      spring: [3, 4, 5],
      summer: [6, 7, 8],
      autumn: [9, 10, 11],
      winter: [12, 1, 2],
    };

    return (seasons[season] || []).includes(month);
  }

  /**
   * Evaluate flash sale rule
   */
  private static evaluateFlashSale(promotion: any): boolean {
    const now = Date.now();
    return now >= promotion.validFrom && now <= promotion.validUntil;
  }

  /**
   * Evaluate loyalty tier rule
   */
  private static evaluateLoyaltyTier(promotion: any, userTier?: string): boolean {
    const conditions = promotion.conditions || {};
    const requiredTier = conditions.minimumTier || '';

    if (!requiredTier || !userTier) return false;

    const tierRanking: Record<string, number> = {
      bronze: 1,
      silver: 2,
      gold: 3,
      platinum: 4,
      vip: 5,
    };

    return (tierRanking[userTier] || 0) >= (tierRanking[requiredTier] || 0);
  }

  /**
   * Evaluate referral rule
   */
  private static evaluateReferral(promotion: any): boolean {
    // Referral rules are evaluated at enrollment time
    return false;
  }

  /**
   * Get active promotions
   */
  static async getActivePromotions(businessId: string): Promise<Array<any>> {
    try {
      return [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get promotions: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get promotion details
   */
  static async getPromotionDetails(promotionId: string): Promise<any> {
    try {
      return {
        id: promotionId,
        name: '',
        type: 'minimum_purchase',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get promotion details: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create promotion rule
   */
  static async createPromotionRule(
    businessId: string,
    name: string,
    type: string,
    conditions: Record<string, any>,
    actions: Record<string, any>
  ): Promise<{
    promotionId: string;
    name: string;
    type: string;
    createdAt: number;
  }> {
    try {
      const promotionId = uuidv4();
      const now = Date.now();

      return {
        promotionId,
        name,
        type,
        createdAt: now,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Promotion creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const promotionService = PromotionService;
