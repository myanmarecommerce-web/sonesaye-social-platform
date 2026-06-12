/**
 * Payment Processor Service
 * Abstraction layer for payment processing across multiple gateways
 * Supports: Wallet, Stripe, PayPal, Bank Transfer
 */

import { TRPCError } from '@trpc/server';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq } from 'drizzle-orm';

export interface PaymentRequest {
  checkoutSessionId: string;
  amount: number;
  currency: string;
  paymentMethod: 'wallet' | 'card' | 'bank_transfer';
  paymentGateway?: string;
  userId: string;
  metadata?: Record<string, any>;
}

export interface PaymentResult {
  success: boolean;
  transactionId: string;
  status: 'pending' | 'succeeded' | 'failed';
  message?: string;
  gatewayResponse?: Record<string, any>;
}

/**
 * Payment Processor Service
 */
export class PaymentProcessorService {
  /**
   * Process payment based on method
   */
  static async processPayment(request: PaymentRequest): Promise<PaymentResult> {
    try {
      let result: PaymentResult;

      switch (request.paymentMethod) {
        case 'wallet':
          result = await this.processWalletPayment(request);
          break;
        case 'card':
          result = await this.processCardPayment(request);
          break;
        case 'bank_transfer':
          result = await this.processBankTransferPayment(request);
          break;
        default:
          throw new Error(`Unsupported payment method: ${request.paymentMethod}`);
      }

      // Record payment transaction
      await this.recordPaymentTransaction(request, result);

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Payment processing failed';
      console.error('[PaymentProcessor] Error:', errorMessage);

      return {
        success: false,
        transactionId: '',
        status: 'failed',
        message: errorMessage,
      };
    }
  }

  /**
   * Process wallet payment
   */
  private static async processWalletPayment(request: PaymentRequest): Promise<PaymentResult> {
    // Get wallet account
    const wallet = await db.query.walletAccounts.findFirst({
      where: eq(schema.walletAccounts.userId, request.userId),
    });

    if (!wallet) {
      throw new Error('Wallet not found');
    }

    if (wallet.status !== 'active') {
      throw new Error('Wallet is not active');
    }

    // Check balance
    const balance = parseFloat(wallet.balance.toString());
    if (balance < request.amount) {
      throw new Error('Insufficient wallet balance');
    }

    // Deduct from wallet
    const newBalance = balance - request.amount;
    await db
      .update(schema.walletAccounts)
      .set({
        balance: newBalance.toString(),
        updatedAt: new Date(),
      })
      .where(eq(schema.walletAccounts.id, wallet.id));

    // Record transaction
    await db.insert(schema.walletTransactions).values({
      walletId: wallet.id,
      type: 'debit',
      amount: request.amount.toString(),
      balanceBefore: balance.toString(),
      balanceAfter: newBalance.toString(),
      description: `Payment for checkout ${request.checkoutSessionId}`,
      relatedOrderId: request.checkoutSessionId,
      status: 'completed',
    });

    return {
      success: true,
      transactionId: `WALLET-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      status: 'succeeded',
      message: 'Wallet payment successful',
    };
  }

  /**
   * Process card payment (Stripe integration)
   */
  private static async processCardPayment(request: PaymentRequest): Promise<PaymentResult> {
    // TODO: Integrate with Stripe API
    // For now, return pending status
    console.log('[PaymentProcessor] Card payment request:', {
      amount: request.amount,
      gateway: request.paymentGateway || 'stripe',
    });

    return {
      success: true,
      transactionId: `CARD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      status: 'pending',
      message: 'Card payment initiated. Awaiting gateway confirmation.',
    };
  }

  /**
   * Process bank transfer payment
   */
  private static async processBankTransferPayment(request: PaymentRequest): Promise<PaymentResult> {
    // Generate bank transfer reference
    const bankReference = `BANK-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    return {
      success: true,
      transactionId: bankReference,
      status: 'pending',
      message: 'Bank transfer initiated. Please complete the transfer.',
      gatewayResponse: {
        bankReference,
        amount: request.amount,
        currency: request.currency,
        instructions: 'Transfer instructions will be sent to customer',
      },
    };
  }

  /**
   * Record payment transaction in database
   */
  private static async recordPaymentTransaction(
    request: PaymentRequest,
    result: PaymentResult
  ): Promise<void> {
    if (!result.transactionId) {
      return;
    }

    try {
      await db.insert(schema.paymentTransactions).values({
        checkoutSessionId: request.checkoutSessionId as any,
        gateway: request.paymentGateway || request.paymentMethod,
        gatewayTransactionId: result.transactionId,
        amount: request.amount.toString(),
        currency: request.currency,
        status: result.status,
        gatewayResponse: result.gatewayResponse ? JSON.stringify(result.gatewayResponse) : null,
      });
    } catch (error) {
      console.error('[PaymentProcessor] Failed to record transaction:', error);
    }
  }

  /**
   * Refund payment
   */
  static async refundPayment(
    paymentTransactionId: string,
    reason: string
  ): Promise<PaymentResult> {
    try {
      const transaction = await db.query.paymentTransactions.findFirst({
        where: eq(schema.paymentTransactions.id, paymentTransactionId as any),
      });

      if (!transaction) {
        throw new Error('Payment transaction not found');
      }

      if (transaction.status !== 'succeeded') {
        throw new Error('Only succeeded payments can be refunded');
      }

      // Handle refund based on gateway
      let refundResult: PaymentResult;

      if (transaction.gateway === 'wallet') {
        refundResult = await this.refundWalletPayment(transaction, reason);
      } else {
        // TODO: Implement gateway-specific refund logic
        refundResult = {
          success: true,
          transactionId: `REFUND-${Date.now()}`,
          status: 'succeeded',
          message: 'Refund initiated',
        };
      }

      // Update transaction status
      if (refundResult.success) {
        await db
          .update(schema.paymentTransactions)
          .set({
            status: 'refunded',
            updatedAt: new Date(),
          })
          .where(eq(schema.paymentTransactions.id, paymentTransactionId as any));
      }

      return refundResult;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Refund processing failed';
      console.error('[PaymentProcessor] Refund error:', errorMessage);

      return {
        success: false,
        transactionId: '',
        status: 'failed',
        message: errorMessage,
      };
    }
  }

  /**
   * Refund wallet payment
   */
  private static async refundWalletPayment(
    transaction: any,
    reason: string
  ): Promise<PaymentResult> {
    // Get checkout session to find wallet
    const checkoutSession = await db.query.checkoutSessions.findFirst({
      where: eq(schema.checkoutSessions.id, transaction.checkoutSessionId),
    });

    if (!checkoutSession) {
      throw new Error('Checkout session not found');
    }

    // Get wallet
    const wallet = await db.query.walletAccounts.findFirst({
      where: eq(schema.walletAccounts.userId, checkoutSession.buyerId),
    });

    if (!wallet) {
      throw new Error('Wallet not found');
    }

    // Add refund amount to wallet
    const refundAmount = parseFloat(transaction.amount.toString());
    const currentBalance = parseFloat(wallet.balance.toString());
    const newBalance = currentBalance + refundAmount;

    await db
      .update(schema.walletAccounts)
      .set({
        balance: newBalance.toString(),
        updatedAt: new Date(),
      })
      .where(eq(schema.walletAccounts.id, wallet.id));

    // Record refund transaction
    await db.insert(schema.walletTransactions).values({
      walletId: wallet.id,
      type: 'refund',
      amount: refundAmount.toString(),
      balanceBefore: currentBalance.toString(),
      balanceAfter: newBalance.toString(),
      description: `Refund: ${reason}`,
      relatedOrderId: checkoutSession.id,
      status: 'completed',
    });

    return {
      success: true,
      transactionId: `REFUND-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      status: 'succeeded',
      message: 'Refund successful',
    };
  }

  /**
   * Get payment status
   */
  static async getPaymentStatus(transactionId: string): Promise<PaymentResult> {
    const transaction = await db.query.paymentTransactions.findFirst({
      where: eq(schema.paymentTransactions.id, transactionId as any),
    });

    if (!transaction) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Payment transaction not found',
      });
    }

    return {
      success: transaction.status === 'succeeded',
      transactionId: transaction.gatewayTransactionId,
      status: transaction.status as any,
      gatewayResponse: transaction.gatewayResponse ? JSON.parse(transaction.gatewayResponse) : undefined,
    };
  }
}
