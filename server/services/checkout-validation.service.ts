/**
 * Checkout Validation Service
 * Comprehensive validation for checkout operations, addresses, payments, and shipping
 */

import { TRPCError } from '@trpc/server';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and } from 'drizzle-orm';

/**
 * Address validation rules
 */
export interface AddressValidationRules {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
}

/**
 * Checkout validation result
 */
export interface CheckoutValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Checkout Validation Service
 */
export class CheckoutValidationService {
  /**
   * Validate checkout session exists and is valid
   */
  static async validateCheckoutSession(
    checkoutSessionId: string,
    userId: string
  ): Promise<CheckoutValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Check if session exists
      const session = await db.query.checkoutSessions.findFirst({
        where: and(
          eq(schema.checkoutSessions.id, checkoutSessionId as any),
          eq(schema.checkoutSessions.buyerId, userId as any)
        ),
      });

      if (!session) {
        errors.push('Checkout session not found or unauthorized access');
        return { isValid: false, errors, warnings };
      }

      // Check if session is expired
      if (session.expiresAt && new Date() > session.expiresAt) {
        errors.push('Checkout session has expired');
      }

      // Check if session is in valid status
      if (!['pending', 'processing'].includes(session.status)) {
        errors.push(`Cannot process checkout with status: ${session.status}`);
      }

      // Check if product is still available
      if (session.pinnedProductId) {
        const pinnedProduct = await db.query.pinnedProducts.findFirst({
          where: eq(schema.pinnedProducts.id, session.pinnedProductId as any),
        });

        if (!pinnedProduct) {
          errors.push('Product no longer available');
        } else if (!pinnedProduct.isActive) {
          errors.push('Product is inactive');
        }
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
      };
    } catch (error) {
      errors.push(`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { isValid: false, errors, warnings };
    }
  }

  /**
   * Validate shipping address
   */
  static validateShippingAddress(address: AddressValidationRules): CheckoutValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate full name
    if (!address.fullName || address.fullName.trim().length < 2) {
      errors.push('Full name must be at least 2 characters');
    }

    if (address.fullName && address.fullName.length > 100) {
      errors.push('Full name must not exceed 100 characters');
    }

    // Validate phone
    if (!address.phone || address.phone.trim().length === 0) {
      errors.push('Phone number is required');
    }

    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    if (address.phone && !phoneRegex.test(address.phone)) {
      errors.push('Phone number contains invalid characters');
    }

    if (address.phone && address.phone.length < 7) {
      errors.push('Phone number is too short');
    }

    if (address.phone && address.phone.length > 20) {
      errors.push('Phone number is too long');
    }

    // Validate address
    if (!address.address || address.address.trim().length < 5) {
      errors.push('Address must be at least 5 characters');
    }

    if (address.address && address.address.length > 255) {
      errors.push('Address must not exceed 255 characters');
    }

    // Validate city
    if (!address.city || address.city.trim().length < 2) {
      errors.push('City must be at least 2 characters');
    }

    if (address.city && address.city.length > 100) {
      errors.push('City must not exceed 100 characters');
    }

    // Validate state
    if (!address.state || address.state.trim().length < 2) {
      errors.push('State must be at least 2 characters');
    }

    if (address.state && address.state.length > 100) {
      errors.push('State must not exceed 100 characters');
    }

    // Validate zip code
    if (!address.zipCode || address.zipCode.trim().length === 0) {
      errors.push('Zip code is required');
    }

    const zipCodeRegex = /^[\d\-\s]+$/;
    if (address.zipCode && !zipCodeRegex.test(address.zipCode)) {
      errors.push('Zip code contains invalid characters');
    }

    if (address.zipCode && address.zipCode.length > 20) {
      errors.push('Zip code must not exceed 20 characters');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate payment method
   */
  static validatePaymentMethod(
    paymentMethod: string,
    amount: number
  ): CheckoutValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate payment method
    const validMethods = ['wallet', 'card', 'bank_transfer'];
    if (!validMethods.includes(paymentMethod)) {
      errors.push(`Invalid payment method: ${paymentMethod}`);
    }

    // Validate amount
    if (amount <= 0) {
      errors.push('Payment amount must be greater than 0');
    }

    if (amount > 999999999) {
      errors.push('Payment amount exceeds maximum limit');
    }

    // Validate amount precision (max 2 decimal places)
    if (!Number.isInteger(amount * 100)) {
      warnings.push('Payment amount has more than 2 decimal places');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate payment for wallet
   */
  static async validateWalletPayment(
    userId: string,
    amount: number
  ): Promise<CheckoutValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        errors.push('User wallet not found');
        return { isValid: false, errors, warnings };
      }

      const balance = parseFloat(wallet.balance.toString());

      if (balance < amount) {
        errors.push(`Insufficient wallet balance. Available: ${balance}, Required: ${amount}`);
      }

      if (wallet.status === 'frozen') {
        errors.push('Wallet is frozen');
      }

      if (wallet.status === 'suspended') {
        errors.push('Wallet is suspended');
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
      };
    } catch (error) {
      errors.push(`Wallet validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { isValid: false, errors, warnings };
    }
  }

  /**
   * Validate shipping method
   */
  static validateShippingMethod(
    shippingMethod: string,
    estimatedDays: number
  ): CheckoutValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate shipping method
    const validMethods = ['standard', 'express', 'overnight'];
    if (!validMethods.includes(shippingMethod)) {
      errors.push(`Invalid shipping method: ${shippingMethod}`);
    }

    // Validate estimated days
    if (estimatedDays < 1) {
      errors.push('Estimated delivery days must be at least 1');
    }

    if (estimatedDays > 30) {
      warnings.push('Estimated delivery is more than 30 days');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate inventory availability
   */
  static async validateInventoryAvailability(
    pinnedProductId: string,
    quantity: number
  ): Promise<CheckoutValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Check if product exists
      const pinnedProduct = await db.query.pinnedProducts.findFirst({
        where: eq(schema.pinnedProducts.id, pinnedProductId as any),
        with: {
          product: true,
        },
      });

      if (!pinnedProduct) {
        errors.push('Product not found');
        return { isValid: false, errors, warnings };
      }

      if (!pinnedProduct.isActive) {
        errors.push('Product is not active');
        return { isValid: false, errors, warnings };
      }

      // Check stock
      const stock = await db.query.warehouseStock.findFirst({
        where: eq(schema.warehouseStock.variantId, pinnedProduct.productId as any),
      });

      if (!stock) {
        errors.push('Product stock information not found');
        return { isValid: false, errors, warnings };
      }

      const availableQty = parseInt(stock.availableQuantity.toString());

      if (availableQty < quantity) {
        errors.push(
          `Insufficient stock. Available: ${availableQty}, Requested: ${quantity}`
        );
      }

      if (availableQty < quantity * 2) {
        warnings.push('Low stock - limited availability');
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
      };
    } catch (error) {
      errors.push(
        `Inventory validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      return { isValid: false, errors, warnings };
    }
  }

  /**
   * Validate multi-business checkout grouping
   */
  static async validateMultiBusinessCheckout(
    checkoutSessionIds: string[],
    userId: string
  ): Promise<CheckoutValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      if (!checkoutSessionIds || checkoutSessionIds.length === 0) {
        errors.push('No checkout sessions provided');
        return { isValid: false, errors, warnings };
      }

      if (checkoutSessionIds.length > 10) {
        errors.push('Cannot process more than 10 checkout sessions at once');
        return { isValid: false, errors, warnings };
      }

      // Validate each session
      for (const sessionId of checkoutSessionIds) {
        const session = await db.query.checkoutSessions.findFirst({
          where: and(
            eq(schema.checkoutSessions.id, sessionId as any),
            eq(schema.checkoutSessions.buyerId, userId as any)
          ),
          with: {
            pinnedProduct: {
              with: {
                session: true,
              },
            },
          },
        });

        if (!session) {
          errors.push(`Checkout session ${sessionId} not found or unauthorized`);
        } else if (session.status !== 'pending') {
          errors.push(`Checkout session ${sessionId} is not in pending status`);
        } else if (session.expiresAt && new Date() > session.expiresAt) {
          errors.push(`Checkout session ${sessionId} has expired`);
        }
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
      };
    } catch (error) {
      errors.push(
        `Multi-business validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      return { isValid: false, errors, warnings };
    }
  }

  /**
   * Validate checkout audit requirements
   */
  static validateAuditRequirements(
    checkoutData: Record<string, any>
  ): CheckoutValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check required audit fields
    if (!checkoutData.userId) {
      errors.push('User ID is required for audit logging');
    }

    if (!checkoutData.checkoutSessionId) {
      errors.push('Checkout session ID is required for audit logging');
    }

    if (!checkoutData.action) {
      errors.push('Action is required for audit logging');
    }

    if (!checkoutData.timestamp) {
      errors.push('Timestamp is required for audit logging');
    }

    // Validate action type
    const validActions = [
      'checkout_initiated',
      'address_added',
      'payment_processed',
      'order_confirmed',
      'checkout_cancelled',
    ];

    if (checkoutData.action && !validActions.includes(checkoutData.action)) {
      warnings.push(`Unknown action type: ${checkoutData.action}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Throw validation error if validation fails
   */
  static throwIfInvalid(result: CheckoutValidationResult, context: string): void {
    if (!result.isValid) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `${context}: ${result.errors.join('; ')}`,
      });
    }
  }
}
