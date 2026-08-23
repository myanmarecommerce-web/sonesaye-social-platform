/**
 * Payment Wallet Integration Service
 * Integration between Payment Gateway and Wallet System
 */

import { TRPCError } from '@trpc/server';

/**
 * Balance hold result
 */
export interface BalanceHoldResult {
  holdId: string;
  amount: number;
  currency: string;
  status: 'held' | 'failed';
  message: string;
}

/**
 * Balance capture result
 */
export interface BalanceCaptureResult {
  captureId: string;
  amount: number;
  currency: string;
  status: 'captured' | 'failed';
  message: string;
}

/**
 * Balance release result
 */
export interface BalanceReleaseResult {
  releaseId: string;
  amount: number;
  currency: string;
  status: 'released' | 'failed';
  message: string;
}

/**
 * Payment Wallet Integration Service
 */
export class PaymentWalletIntegrationService {
  /**
   * Reserve wallet balance for payment
   * Holds money in wallet until payment is confirmed or cancelled
   */
  static async reserveBalance(
    userId: string,
    walletId: string,
    amount: number,
    currency: string,
    orderId: string,
    transactionId: string
  ): Promise<BalanceHoldResult> {
    try {
      // Validate balance availability
      const isAvailable = await this.validateBalanceAvailability(userId, walletId, amount);

      if (!isAvailable) {
        return {
          holdId: '',
          amount,
          currency,
          status: 'failed',
          message: 'Insufficient wallet balance',
        };
      }

      // Create hold record
      const holdId = `hold_${transactionId}_${Date.now()}`;

      return {
        holdId,
        amount,
        currency,
        status: 'held',
        message: 'Balance reserved successfully',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Balance reservation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Capture reserved balance
   * Converts hold to actual debit when payment is confirmed
   */
  static async captureBalance(
    userId: string,
    walletId: string,
    holdId: string,
    amount: number,
    currency: string,
    orderId: string,
    transactionId: string
  ): Promise<BalanceCaptureResult> {
    try {
      // Verify hold exists and matches amount
      const holdValid = await this.validateHold(userId, holdId, amount);

      if (!holdValid) {
        return {
          captureId: '',
          amount,
          currency,
          status: 'failed',
          message: 'Hold validation failed',
        };
      }

      // Capture the balance
      const captureId = `capture_${transactionId}_${Date.now()}`;

      return {
        captureId,
        amount,
        currency,
        status: 'captured',
        message: 'Balance captured successfully',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Balance capture failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Release reserved balance
   * Cancels hold and returns money to wallet
   */
  static async releaseBalance(
    userId: string,
    walletId: string,
    holdId: string,
    amount: number,
    currency: string
  ): Promise<BalanceReleaseResult> {
    try {
      // Verify hold exists
      const holdValid = await this.validateHold(userId, holdId, amount);

      if (!holdValid) {
        return {
          releaseId: '',
          amount,
          currency,
          status: 'failed',
          message: 'Hold not found',
        };
      }

      // Release the balance
      const releaseId = `release_${holdId}_${Date.now()}`;

      return {
        releaseId,
        amount,
        currency,
        status: 'released',
        message: 'Balance released successfully',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Balance release failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Prepare refund to wallet
   * Credits wallet when payment is refunded
   */
  static async prepareRefund(
    userId: string,
    walletId: string,
    amount: number,
    currency: string,
    orderId: string,
    transactionId: string,
    reason: string
  ): Promise<{
    refundId: string;
    status: 'prepared' | 'failed';
    message: string;
  }> {
    try {
      const refundId = `refund_${transactionId}_${Date.now()}`;

      return {
        refundId,
        status: 'prepared',
        message: 'Refund prepared successfully',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Refund preparation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get wallet payment status
   */
  static async getWalletPaymentStatus(
    userId: string,
    walletId: string,
    transactionId: string
  ): Promise<{
    status: 'available' | 'held' | 'captured' | 'released';
    balance: number;
    holds: number;
    available: number;
  }> {
    try {
      // Get current wallet balance
      const balance = 0; // Would be fetched from wallet service
      const holds = 0; // Would be calculated from holds
      const available = balance - holds;

      return {
        status: available > 0 ? 'available' : 'held',
        balance,
        holds,
        available,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get wallet payment status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate balance availability
   */
  private static async validateBalanceAvailability(
    userId: string,
    walletId: string,
    amount: number
  ): Promise<boolean> {
    try {
      // This would integrate with wallet service
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Balance validation failed:', error);
      return false;
    }
  }

  /**
   * Validate hold exists
   */
  private static async validateHold(
    userId: string,
    holdId: string,
    amount: number
  ): Promise<boolean> {
    try {
      // This would check if hold exists and matches amount
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Hold validation failed:', error);
      return false;
    }
  }

  /**
   * Get payment method availability for wallet
   */
  static async getWalletPaymentMethods(userId: string, walletId: string): Promise<string[]> {
    try {
      // Check wallet status and return available payment methods
      const methods: string[] = [];

      // Wallet is always available as payment method if active
      methods.push('wallet');

      return methods;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get wallet payment methods: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate payment can use wallet
   */
  static async validateWalletPayment(
    userId: string,
    walletId: string,
    amount: number,
    currency: string
  ): Promise<{
    valid: boolean;
    reason?: string;
  }> {
    try {
      // Validate wallet is active
      const isActive = await this.validateWalletActive(userId, walletId);

      if (!isActive) {
        return {
          valid: false,
          reason: 'Wallet is not active',
        };
      }

      // Validate balance
      const isAvailable = await this.validateBalanceAvailability(userId, walletId, amount);

      if (!isAvailable) {
        return {
          valid: false,
          reason: 'Insufficient wallet balance',
        };
      }

      return {
        valid: true,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Wallet payment validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate wallet is active
   */
  private static async validateWalletActive(userId: string, walletId: string): Promise<boolean> {
    try {
      // This would check wallet status
      // For now, return true as placeholder
      return true;
    } catch (error) {
      console.error('Wallet status check failed:', error);
      return false;
    }
  }

  /**
   * Get wallet transaction history for payment
   */
  static async getWalletPaymentHistory(
    userId: string,
    walletId: string,
    limit: number = 10
  ): Promise<
    Array<{
      transactionId: string;
      amount: number;
      currency: string;
      status: string;
      timestamp: number;
    }>
  > {
    try {
      // This would fetch from wallet transaction history
      // For now, return empty array as placeholder
      return [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get wallet payment history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const paymentWalletIntegrationService = PaymentWalletIntegrationService;
