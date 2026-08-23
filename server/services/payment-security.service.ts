/**
 * Payment Security Service
 * Signature verification, fraud detection, and security controls
 */

import crypto from 'crypto';
import { TRPCError } from '@trpc/server';

/**
 * Signature verification result
 */
export interface SignatureVerificationResult {
  valid: boolean;
  error?: string;
}

/**
 * Duplicate detection result
 */
export interface DuplicateDetectionResult {
  isDuplicate: boolean;
  existingTransactionId?: string;
  message: string;
}

/**
 * Payment Security Service
 */
export class PaymentSecurityService {
  private static processedIdempotencyKeys: Map<string, { transactionId: string; timestamp: number }> =
    new Map();
  private static readonly IDEMPOTENCY_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Verify HMAC signature
   */
  static verifyHMACSignature(
    payload: string,
    signature: string,
    secret: string,
    algorithm: string = 'sha256'
  ): SignatureVerificationResult {
    try {
      const expectedSignature = crypto
        .createHmac(algorithm, secret)
        .update(payload)
        .digest('hex');

      const isValid = crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
      );

      return {
        valid: isValid,
      };
    } catch (error) {
      return {
        valid: false,
        error: `Signature verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Verify RSA signature
   */
  static verifyRSASignature(
    payload: string,
    signature: string,
    publicKey: string
  ): SignatureVerificationResult {
    try {
      const verifier = crypto.createVerify('sha256');
      verifier.update(payload);
      const isValid = verifier.verify(publicKey, signature, 'hex');

      return {
        valid: isValid,
      };
    } catch (error) {
      return {
        valid: false,
        error: `RSA signature verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Detect duplicate payment using idempotency key
   */
  static detectDuplicatePayment(
    idempotencyKey: string,
    transactionId: string
  ): DuplicateDetectionResult {
    // Clean up expired entries
    this.cleanupExpiredIdempotencyKeys();

    const existing = this.processedIdempotencyKeys.get(idempotencyKey);

    if (existing) {
      return {
        isDuplicate: true,
        existingTransactionId: existing.transactionId,
        message: `Duplicate payment detected. Original transaction: ${existing.transactionId}`,
      };
    }

    // Record new idempotency key
    this.processedIdempotencyKeys.set(idempotencyKey, {
      transactionId,
      timestamp: Date.now(),
    });

    return {
      isDuplicate: false,
      message: 'Payment is unique',
    };
  }

  /**
   * Clean up expired idempotency keys
   */
  private static cleanupExpiredIdempotencyKeys(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, value] of this.processedIdempotencyKeys.entries()) {
      if (now - value.timestamp > this.IDEMPOTENCY_EXPIRY_MS) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.processedIdempotencyKeys.delete(key));
  }

  /**
   * Validate callback signature
   */
  static validateCallbackSignature(
    payload: string,
    signature: string,
    secret: string,
    signatureAlgorithm: 'hmac' | 'rsa' = 'hmac',
    hashAlgorithm: string = 'sha256'
  ): SignatureVerificationResult {
    if (signatureAlgorithm === 'hmac') {
      return this.verifyHMACSignature(payload, signature, secret, hashAlgorithm);
    } else if (signatureAlgorithm === 'rsa') {
      return this.verifyRSASignature(payload, signature, secret);
    }

    return {
      valid: false,
      error: `Unknown signature algorithm: ${signatureAlgorithm}`,
    };
  }

  /**
   * Generate idempotency key
   */
  static generateIdempotencyKey(orderId: string, provider: string, timestamp?: number): string {
    const ts = timestamp || Date.now();
    return `${provider}_${orderId}_${ts}`;
  }

  /**
   * Validate idempotency key format
   */
  static validateIdempotencyKeyFormat(key: string): boolean {
    // Basic validation: should be non-empty and reasonable length
    return key.length > 0 && key.length <= 255;
  }

  /**
   * Detect fraud patterns
   */
  static detectFraudPatterns(
    amount: number,
    currency: string,
    provider: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): {
    isSuspicious: boolean;
    riskLevel: 'low' | 'medium' | 'high';
    reasons: string[];
  } {
    const reasons: string[] = [];
    let riskLevel: 'low' | 'medium' | 'high' = 'low';

    // Check for unusual amounts
    if (amount > 100000000) {
      // > 1,000,000 MMK
      reasons.push('Unusually large transaction amount');
      riskLevel = 'high';
    } else if (amount > 50000000) {
      // > 500,000 MMK
      reasons.push('Large transaction amount');
      if (riskLevel === 'low') riskLevel = 'medium';
    }

    // Check for suspicious patterns
    if (!provider || provider.length === 0) {
      reasons.push('Invalid provider');
      riskLevel = 'high';
    }

    if (!userId || userId.length === 0) {
      reasons.push('Invalid user ID');
      riskLevel = 'high';
    }

    // Check for missing security headers
    if (!ipAddress) {
      reasons.push('Missing IP address');
      if (riskLevel === 'low') riskLevel = 'medium';
    }

    if (!userAgent) {
      reasons.push('Missing user agent');
      if (riskLevel === 'low') riskLevel = 'medium';
    }

    return {
      isSuspicious: reasons.length > 0,
      riskLevel,
      reasons,
    };
  }

  /**
   * Calculate fraud risk score (0-100)
   */
  static calculateFraudRiskScore(
    amount: number,
    isNewUser: boolean,
    isVerifiedUser: boolean,
    previousTransactionCount: number,
    failedAttempts: number
  ): number {
    let score = 0;

    // Amount-based scoring
    if (amount > 100000000) {
      score += 30;
    } else if (amount > 50000000) {
      score += 15;
    }

    // User verification scoring
    if (isNewUser) {
      score += 20;
    }

    if (!isVerifiedUser) {
      score += 15;
    }

    // Transaction history scoring
    if (previousTransactionCount === 0) {
      score += 10;
    } else if (previousTransactionCount < 3) {
      score += 5;
    }

    // Failed attempts scoring
    if (failedAttempts > 0) {
      score += Math.min(failedAttempts * 10, 25);
    }

    return Math.min(score, 100);
  }

  /**
   * Validate payment amount
   */
  static validatePaymentAmount(
    amount: number,
    minAmount: number,
    maxAmount: number
  ): {
    valid: boolean;
    error?: string;
  } {
    if (amount < minAmount) {
      return {
        valid: false,
        error: `Amount below minimum. Minimum: ${minAmount}, Requested: ${amount}`,
      };
    }

    if (amount > maxAmount) {
      return {
        valid: false,
        error: `Amount exceeds maximum. Maximum: ${maxAmount}, Requested: ${amount}`,
      };
    }

    if (amount <= 0) {
      return {
        valid: false,
        error: 'Amount must be greater than 0',
      };
    }

    return {
      valid: true,
    };
  }

  /**
   * Validate currency
   */
  static validateCurrency(currency: string, supportedCurrencies: string[]): boolean {
    return supportedCurrencies.includes(currency.toUpperCase());
  }

  /**
   * Sanitize metadata
   */
  static sanitizeMetadata(metadata: Record<string, any>): Record<string, any> {
    const sanitized: Record<string, any> = {};
    const allowedKeys = [
      'orderId',
      'userId',
      'businessId',
      'description',
      'customField1',
      'customField2',
    ];

    for (const key of allowedKeys) {
      if (key in metadata) {
        sanitized[key] = metadata[key];
      }
    }

    return sanitized;
  }

  /**
   * Validate webhook payload structure
   */
  static validateWebhookPayload(payload: any): {
    valid: boolean;
    error?: string;
  } {
    if (!payload) {
      return {
        valid: false,
        error: 'Webhook payload is empty',
      };
    }

    if (!payload.eventId) {
      return {
        valid: false,
        error: 'Missing eventId in webhook payload',
      };
    }

    if (!payload.eventType) {
      return {
        valid: false,
        error: 'Missing eventType in webhook payload',
      };
    }

    if (!payload.timestamp) {
      return {
        valid: false,
        error: 'Missing timestamp in webhook payload',
      };
    }

    // Check for timestamp freshness (within 5 minutes)
    const now = Date.now();
    const payloadTime = payload.timestamp * 1000; // Convert to milliseconds if needed
    const timeDiff = Math.abs(now - payloadTime);

    if (timeDiff > 5 * 60 * 1000) {
      return {
        valid: false,
        error: 'Webhook timestamp is too old',
      };
    }

    return {
      valid: true,
    };
  }
}

/**
 * Export singleton instance
 */
export const paymentSecurityService = PaymentSecurityService;
