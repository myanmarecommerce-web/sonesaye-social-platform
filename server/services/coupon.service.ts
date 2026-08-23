/**
 * Coupon Engine Service
 * Coupon validation, application, and redemption
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Coupon validation result
 */
export interface CouponValidationResult {
  valid: boolean;
  couponId?: string;
  code?: string;
  discountAmount?: number;
  discountPercentage?: number;
  error?: string;
}

/**
 * Coupon application result
 */
export interface CouponApplicationResult {
  couponId: string;
  code: string;
  discountAmount: number;
  finalTotal: number;
  appliedAt: number;
}

/**
 * Coupon redemption result
 */
export interface CouponRedemptionResult {
  redemptionId: string;
  couponId: string;
  code: string;
  discountAmount: number;
  redeemedAt: number;
}

/**
 * Coupon Service
 */
export class CouponService {
  /**
   * Validate coupon code
   */
  static async validateCoupon(
    code: string,
    userId: string,
    cartTotal: number,
    userTier?: string
  ): Promise<CouponValidationResult> {
    try {
      // Normalize code
      const normalizedCode = code.toUpperCase().trim();

      // Get coupon
      const coupon = await this.getCoupon(normalizedCode);
      if (!coupon) {
        return {
          valid: false,
          error: 'Coupon code not found',
        };
      }

      // Check if active
      if (coupon.status !== 'active') {
        return {
          valid: false,
          error: 'Coupon is not active',
        };
      }

      // Check validity window
      const now = Date.now();
      if (now < coupon.validFrom || now > coupon.validUntil) {
        return {
          valid: false,
          error: 'Coupon has expired or is not yet valid',
        };
      }

      // Check minimum purchase
      if (cartTotal < (coupon.minPurchaseAmount || 0)) {
        return {
          valid: false,
          error: `Minimum purchase amount is ${coupon.minPurchaseAmount}`,
        };
      }

      // Check usage limit
      if (coupon.maxUsageTotal && coupon.currentUsage >= coupon.maxUsageTotal) {
        return {
          valid: false,
          error: 'Coupon usage limit exceeded',
        };
      }

      // Check user usage limit
      const userUsageCount = await this.getUserCouponUsageCount(coupon.id, userId);
      if (coupon.maxUsagePerUser && userUsageCount >= coupon.maxUsagePerUser) {
        return {
          valid: false,
          error: `You have reached the maximum usage limit for this coupon`,
        };
      }

      // Check tier requirement
      if (coupon.requiresLoyaltyTier && userTier !== coupon.requiresLoyaltyTier) {
        return {
          valid: false,
          error: `This coupon requires ${coupon.requiresLoyaltyTier} tier membership`,
        };
      }

      // Calculate discount
      let discountAmount = 0;
      let discountPercentage = 0;

      if (coupon.type === 'percentage_discount') {
        discountPercentage = coupon.discountValue;
        discountAmount = Math.floor(cartTotal * (coupon.discountValue / 100));
      } else if (coupon.type === 'fixed_discount') {
        discountAmount = coupon.discountValue;
      } else if (coupon.type === 'free_shipping') {
        discountAmount = 0; // Handled separately
      }

      // Apply max discount cap
      if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
        discountAmount = coupon.maxDiscountAmount;
      }

      return {
        valid: true,
        couponId: coupon.id,
        code: coupon.code,
        discountAmount,
        discountPercentage,
      };
    } catch (error) {
      return {
        valid: false,
        error: `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Apply coupon to cart
   */
  static async applyCoupon(
    couponCode: string,
    userId: string,
    cartTotal: number,
    cartItems: Array<any>,
    userTier?: string
  ): Promise<CouponApplicationResult> {
    try {
      // Validate coupon
      const validation = await this.validateCoupon(couponCode, userId, cartTotal, userTier);
      if (!validation.valid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: validation.error || 'Coupon validation failed',
        });
      }

      const now = Date.now();
      const finalTotal = cartTotal - (validation.discountAmount || 0);

      return {
        couponId: validation.couponId!,
        code: validation.code!,
        discountAmount: validation.discountAmount || 0,
        finalTotal: Math.max(0, finalTotal),
        appliedAt: now,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Coupon application failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Redeem coupon
   */
  static async redeemCoupon(
    couponId: string,
    code: string,
    userId: string,
    orderId: string,
    discountAmount: number
  ): Promise<CouponRedemptionResult> {
    try {
      // Get coupon
      const coupon = await this.getCouponById(couponId);
      if (!coupon) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Coupon not found',
        });
      }

      const redemptionId = uuidv4();
      const now = Date.now();

      return {
        redemptionId,
        couponId,
        code,
        discountAmount,
        redeemedAt: now,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Coupon redemption failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get coupon
   */
  static async getCoupon(code: string): Promise<any> {
    try {
      return {
        id: uuidv4(),
        code,
        status: 'active',
        type: 'percentage_discount',
        discountValue: 10,
        validFrom: Date.now() - 86400000,
        validUntil: Date.now() + 86400000,
        currentUsage: 0,
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Get coupon by ID
   */
  static async getCouponById(couponId: string): Promise<any> {
    try {
      return {
        id: couponId,
        status: 'active',
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Get user coupon usage count
   */
  static async getUserCouponUsageCount(couponId: string, userId: string): Promise<number> {
    try {
      return 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Get applicable coupons
   */
  static async getApplicableCoupons(
    businessId: string,
    cartTotal: number,
    userTier?: string
  ): Promise<Array<any>> {
    try {
      return [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get applicable coupons: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get coupon details
   */
  static async getCouponDetails(couponId: string): Promise<any> {
    try {
      return {
        id: couponId,
        code: '',
        name: '',
        description: '',
        type: 'percentage_discount',
        discountValue: 0,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get coupon details: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const couponService = CouponService;
