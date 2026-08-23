/**
 * Payment Provider Adapter Interface
 * Base interface for all payment provider implementations
 */

/**
 * Payment initialization request
 */
export interface PaymentInitRequest {
  transactionId: string;
  amount: number;
  currency: string;
  orderId: string;
  userId: string;
  description: string;
  metadata?: Record<string, any>;
  idempotencyKey?: string;
  returnUrl?: string;
  cancelUrl?: string;
}

/**
 * Payment initialization response
 */
export interface PaymentInitResponse {
  success: boolean;
  transactionId: string;
  externalTransactionId?: string;
  paymentUrl?: string;
  redirectUrl?: string;
  status: string;
  message?: string;
  error?: string;
  metadata?: Record<string, any>;
}

/**
 * Payment verification request
 */
export interface PaymentVerifyRequest {
  transactionId: string;
  externalTransactionId?: string;
  externalReference?: string;
  metadata?: Record<string, any>;
}

/**
 * Payment verification response
 */
export interface PaymentVerifyResponse {
  success: boolean;
  transactionId: string;
  status: 'pending' | 'authorized' | 'captured' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  externalTransactionId?: string;
  externalReference?: string;
  message?: string;
  error?: string;
  metadata?: Record<string, any>;
}

/**
 * Refund request
 */
export interface RefundRequest {
  transactionId: string;
  externalTransactionId: string;
  amount: number;
  currency: string;
  reason: string;
  idempotencyKey?: string;
  metadata?: Record<string, any>;
}

/**
 * Refund response
 */
export interface RefundResponse {
  success: boolean;
  transactionId: string;
  refundId: string;
  externalRefundId?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message?: string;
  error?: string;
  metadata?: Record<string, any>;
}

/**
 * Webhook callback payload
 */
export interface WebhookPayload {
  eventId: string;
  eventType: string;
  timestamp: number;
  provider: string;
  transactionId?: string;
  externalTransactionId?: string;
  status?: string;
  amount?: number;
  currency?: string;
  data: Record<string, any>;
}

/**
 * Webhook verification result
 */
export interface WebhookVerificationResult {
  valid: boolean;
  error?: string;
  payload?: WebhookPayload;
}

/**
 * Payment Provider Adapter Interface
 * All payment providers must implement this interface
 */
export interface IPaymentProviderAdapter {
  /**
   * Initialize payment
   */
  initializePayment(request: PaymentInitRequest): Promise<PaymentInitResponse>;

  /**
   * Verify payment status
   */
  verifyPayment(request: PaymentVerifyRequest): Promise<PaymentVerifyResponse>;

  /**
   * Process refund
   */
  processRefund(request: RefundRequest): Promise<RefundResponse>;

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): Promise<WebhookVerificationResult>;

  /**
   * Parse webhook payload
   */
  parseWebhookPayload(payload: any): Promise<WebhookPayload>;

  /**
   * Get provider configuration
   */
  getConfiguration(): {
    name: string;
    provider: string;
    supportedMethods: string[];
    supportedCurrencies: string[];
    minAmount: number;
    maxAmount: number;
  };

  /**
   * Health check
   */
  healthCheck(): Promise<boolean>;
}

/**
 * Base Payment Provider Adapter
 * Abstract base class for provider implementations
 */
export abstract class BasePaymentProviderAdapter implements IPaymentProviderAdapter {
  protected providerId: string;
  protected apiKey: string;
  protected webhookSecret: string;
  protected timeout: number = 30000;

  constructor(providerId: string, apiKey: string, webhookSecret: string) {
    this.providerId = providerId;
    this.apiKey = apiKey;
    this.webhookSecret = webhookSecret;
  }

  abstract initializePayment(request: PaymentInitRequest): Promise<PaymentInitResponse>;
  abstract verifyPayment(request: PaymentVerifyRequest): Promise<PaymentVerifyResponse>;
  abstract processRefund(request: RefundRequest): Promise<RefundResponse>;
  abstract verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): Promise<WebhookVerificationResult>;
  abstract parseWebhookPayload(payload: any): Promise<WebhookPayload>;
  abstract getConfiguration(): {
    name: string;
    provider: string;
    supportedMethods: string[];
    supportedCurrencies: string[];
    minAmount: number;
    maxAmount: number;
  };
  abstract healthCheck(): Promise<boolean>;

  /**
   * Utility: Generate idempotency key
   */
  protected generateIdempotencyKey(transactionId: string): string {
    return `${this.providerId}_${transactionId}_${Date.now()}`;
  }

  /**
   * Utility: Create error response
   */
  protected createErrorResponse(
    transactionId: string,
    error: string
  ): PaymentInitResponse {
    return {
      success: false,
      transactionId,
      status: 'failed',
      error,
    };
  }

  /**
   * Utility: Validate amount
   */
  protected validateAmount(amount: number, min: number, max: number): boolean {
    return amount >= min && amount <= max;
  }

  /**
   * Utility: Validate currency
   */
  protected validateCurrency(currency: string, supported: string[]): boolean {
    return supported.includes(currency);
  }
}
