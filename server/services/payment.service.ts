/**
 * Payment Service Foundation
 * Core payment processing and management
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';
import {
  IPaymentProviderAdapter,
  PaymentInitRequest,
  PaymentVerifyRequest,
  RefundRequest,
  WebhookPayload,
} from './payment-provider.adapter';

/**
 * Payment initialization result
 */
export interface PaymentInitResult {
  transactionId: string;
  status: string;
  paymentUrl?: string;
  redirectUrl?: string;
  externalTransactionId?: string;
  message: string;
}

/**
 * Payment verification result
 */
export interface PaymentVerificationResult {
  transactionId: string;
  status: 'pending' | 'authorized' | 'captured' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  message: string;
}

/**
 * Refund result
 */
export interface RefundResult {
  refundId: string;
  transactionId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  amount: number;
  message: string;
}

/**
 * Payment Service
 */
export class PaymentService {
  private static providers: Map<string, IPaymentProviderAdapter> = new Map();

  /**
   * Register payment provider adapter
   */
  static registerProvider(provider: string, adapter: IPaymentProviderAdapter): void {
    this.providers.set(provider, adapter);
  }

  /**
   * Get payment provider adapter
   */
  static getProvider(provider: string): IPaymentProviderAdapter {
    const adapter = this.providers.get(provider);
    if (!adapter) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: `Payment provider '${provider}' not found`,
      });
    }
    return adapter;
  }

  /**
   * Initialize payment
   */
  static async initializePayment(
    provider: string,
    orderId: string,
    userId: string,
    amount: number,
    currency: string,
    description: string,
    metadata?: Record<string, any>,
    returnUrl?: string,
    cancelUrl?: string
  ): Promise<PaymentInitResult> {
    try {
      const adapter = this.getProvider(provider);
      const transactionId = uuidv4();
      const idempotencyKey = `${provider}_${orderId}_${Date.now()}`;

      const request: PaymentInitRequest = {
        transactionId,
        amount,
        currency,
        orderId,
        userId,
        description,
        metadata,
        idempotencyKey,
        returnUrl,
        cancelUrl,
      };

      const response = await adapter.initializePayment(request);

      if (!response.success) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: response.error || 'Payment initialization failed',
        });
      }

      return {
        transactionId: response.transactionId,
        status: response.status,
        paymentUrl: response.paymentUrl,
        redirectUrl: response.redirectUrl,
        externalTransactionId: response.externalTransactionId,
        message: response.message || 'Payment initialized successfully',
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Payment initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Verify payment
   */
  static async verifyPayment(
    provider: string,
    transactionId: string,
    externalTransactionId?: string,
    externalReference?: string
  ): Promise<PaymentVerificationResult> {
    try {
      const adapter = this.getProvider(provider);

      const request: PaymentVerifyRequest = {
        transactionId,
        externalTransactionId,
        externalReference,
      };

      const response = await adapter.verifyPayment(request);

      if (!response.success) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: response.error || 'Payment verification failed',
        });
      }

      return {
        transactionId: response.transactionId,
        status: response.status,
        amount: response.amount,
        currency: response.currency,
        message: response.message || 'Payment verified successfully',
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Payment verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Process refund
   */
  static async processRefund(
    provider: string,
    transactionId: string,
    externalTransactionId: string,
    amount: number,
    currency: string,
    reason: string
  ): Promise<RefundResult> {
    try {
      const adapter = this.getProvider(provider);
      const refundId = uuidv4();
      const idempotencyKey = `refund_${transactionId}_${Date.now()}`;

      const request: RefundRequest = {
        transactionId,
        externalTransactionId,
        amount,
        currency,
        reason,
        idempotencyKey,
      };

      const response = await adapter.processRefund(request);

      if (!response.success) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: response.error || 'Refund processing failed',
        });
      }

      return {
        refundId: response.refundId,
        transactionId: response.transactionId,
        status: response.status,
        amount: response.amount,
        message: response.message || 'Refund processed successfully',
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Refund processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Verify webhook signature
   */
  static async verifyWebhookSignature(
    provider: string,
    payload: string,
    signature: string,
    secret: string
  ): Promise<boolean> {
    try {
      const adapter = this.getProvider(provider);
      const result = await adapter.verifyWebhookSignature(payload, signature, secret);
      return result.valid;
    } catch (error) {
      console.error(`Webhook verification failed for ${provider}:`, error);
      return false;
    }
  }

  /**
   * Parse webhook payload
   */
  static async parseWebhookPayload(provider: string, payload: any): Promise<WebhookPayload> {
    try {
      const adapter = this.getProvider(provider);
      return await adapter.parseWebhookPayload(payload);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Webhook parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get provider configuration
   */
  static getProviderConfiguration(provider: string) {
    try {
      const adapter = this.getProvider(provider);
      return adapter.getConfiguration();
    } catch (error) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: `Provider configuration not found: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all registered providers
   */
  static getAllProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Check provider health
   */
  static async checkProviderHealth(provider: string): Promise<boolean> {
    try {
      const adapter = this.getProvider(provider);
      return await adapter.healthCheck();
    } catch (error) {
      console.error(`Health check failed for ${provider}:`, error);
      return false;
    }
  }

  /**
   * Check all providers health
   */
  static async checkAllProvidersHealth(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};

    for (const provider of this.providers.keys()) {
      results[provider] = await this.checkProviderHealth(provider);
    }

    return results;
  }
}

/**
 * Export singleton instance
 */
export const paymentService = PaymentService;
