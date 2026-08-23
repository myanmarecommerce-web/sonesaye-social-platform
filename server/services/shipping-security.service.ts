/**
 * Shipping Security Service
 * Address validation, fraud detection, and security controls
 */

import crypto from 'crypto';
import { TRPCError } from '@trpc/server';

/**
 * Address validation result
 */
export interface AddressValidationResult {
  valid: boolean;
  error?: string;
  normalized?: {
    street: string;
    township: string;
    city: string;
    state?: string;
    postalCode?: string;
    country: string;
  };
}

/**
 * Shipping Security Service
 */
export class ShippingSecurityService {
  /**
   * Validate shipping address
   */
  static validateAddress(address: {
    street?: string;
    township?: string;
    city?: string;
    country?: string;
  }): AddressValidationResult {
    if (!address.street || address.street.trim().length === 0) {
      return {
        valid: false,
        error: 'Street address is required',
      };
    }

    if (!address.township || address.township.trim().length === 0) {
      return {
        valid: false,
        error: 'Township is required',
      };
    }

    if (!address.city || address.city.trim().length === 0) {
      return {
        valid: false,
        error: 'City is required',
      };
    }

    if (!address.country || address.country.trim().length === 0) {
      return {
        valid: false,
        error: 'Country is required',
      };
    }

    return {
      valid: true,
      normalized: {
        street: address.street.trim(),
        township: address.township.trim(),
        city: address.city.trim(),
        country: address.country.trim().toUpperCase(),
      },
    };
  }

  /**
   * Validate recipient information
   */
  static validateRecipient(recipient: {
    name?: string;
    phone?: string;
    email?: string;
  }): {
    valid: boolean;
    error?: string;
  } {
    if (!recipient.name || recipient.name.trim().length === 0) {
      return {
        valid: false,
        error: 'Recipient name is required',
      };
    }

    if (!recipient.phone || recipient.phone.trim().length === 0) {
      return {
        valid: false,
        error: 'Recipient phone is required',
      };
    }

    // Basic phone validation (at least 7 digits)
    const phoneDigits = recipient.phone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      return {
        valid: false,
        error: 'Invalid phone number',
      };
    }

    return {
      valid: true,
    };
  }

  /**
   * Validate shipment weight
   */
  static validateWeight(
    weight: number,
    minWeight: number,
    maxWeight: number
  ): {
    valid: boolean;
    error?: string;
  } {
    if (weight <= 0) {
      return {
        valid: false,
        error: 'Weight must be greater than 0',
      };
    }

    if (weight < minWeight) {
      return {
        valid: false,
        error: `Weight below minimum. Minimum: ${minWeight}kg, Provided: ${weight}kg`,
      };
    }

    if (weight > maxWeight) {
      return {
        valid: false,
        error: `Weight exceeds maximum. Maximum: ${maxWeight}kg, Provided: ${weight}kg`,
      };
    }

    return {
      valid: true,
    };
  }

  /**
   * Verify webhook signature
   */
  static verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string,
    algorithm: string = 'sha256'
  ): {
    valid: boolean;
    error?: string;
  } {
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
   * Detect suspicious shipment patterns
   */
  static detectSuspiciousPatterns(
    weight: number,
    cost: number,
    provider: string,
    userId: string,
    fromCity: string,
    toCity: string
  ): {
    isSuspicious: boolean;
    riskLevel: 'low' | 'medium' | 'high';
    reasons: string[];
  } {
    const reasons: string[] = [];
    let riskLevel: 'low' | 'medium' | 'high' = 'low';

    // Check for unusual weight
    if (weight > 50) {
      reasons.push('Unusually heavy shipment');
      if (riskLevel === 'low') riskLevel = 'medium';
    }

    // Check for unusual cost
    if (cost > 10000000) {
      // > 100,000 MMK
      reasons.push('Unusually high shipping cost');
      riskLevel = 'high';
    }

    // Check for missing provider
    if (!provider || provider.length === 0) {
      reasons.push('Invalid provider');
      riskLevel = 'high';
    }

    // Check for missing user
    if (!userId || userId.length === 0) {
      reasons.push('Invalid user ID');
      riskLevel = 'high';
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
    weight: number,
    cost: number,
    isNewUser: boolean,
    isVerifiedAddress: boolean,
    previousShipmentCount: number,
    failedDeliveries: number
  ): number {
    let score = 0;

    // Weight-based scoring
    if (weight > 50) {
      score += 15;
    } else if (weight > 20) {
      score += 5;
    }

    // Cost-based scoring
    if (cost > 10000000) {
      score += 30;
    } else if (cost > 5000000) {
      score += 15;
    }

    // User verification scoring
    if (isNewUser) {
      score += 20;
    }

    if (!isVerifiedAddress) {
      score += 15;
    }

    // Shipment history scoring
    if (previousShipmentCount === 0) {
      score += 10;
    } else if (previousShipmentCount < 3) {
      score += 5;
    }

    // Failed deliveries scoring
    if (failedDeliveries > 0) {
      score += Math.min(failedDeliveries * 10, 25);
    }

    return Math.min(score, 100);
  }

  /**
   * Validate shipment items
   */
  static validateShipmentItems(
    items: Array<{ description?: string; quantity?: number; weight?: number }>
  ): {
    valid: boolean;
    error?: string;
  } {
    if (!items || items.length === 0) {
      return {
        valid: false,
        error: 'Shipment must contain at least one item',
      };
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      if (!item.description || item.description.trim().length === 0) {
        return {
          valid: false,
          error: `Item ${i + 1}: Description is required`,
        };
      }

      if (!item.quantity || item.quantity <= 0) {
        return {
          valid: false,
          error: `Item ${i + 1}: Quantity must be greater than 0`,
        };
      }

      if (item.weight && item.weight <= 0) {
        return {
          valid: false,
          error: `Item ${i + 1}: Weight must be greater than 0`,
        };
      }
    }

    return {
      valid: true,
    };
  }

  /**
   * Sanitize address data
   */
  static sanitizeAddress(address: any): any {
    return {
      street: (address.street || '').trim(),
      ward: (address.ward || '').trim(),
      township: (address.township || '').trim(),
      city: (address.city || '').trim(),
      state: (address.state || '').trim(),
      postalCode: (address.postalCode || '').trim(),
      country: (address.country || 'MM').trim().toUpperCase(),
    };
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

  /**
   * Check authorization for shipment
   */
  static checkShipmentAuthorization(
    userId: string,
    shipmentUserId: string,
    userRole?: string
  ): boolean {
    // User can access their own shipments
    if (userId === shipmentUserId) {
      return true;
    }

    // Admin can access all shipments
    if (userRole === 'admin') {
      return true;
    }

    return false;
  }

  /**
   * Check authorization for address
   */
  static checkAddressAuthorization(userId: string, addressUserId: string, userRole?: string): boolean {
    // User can access their own addresses
    if (userId === addressUserId) {
      return true;
    }

    // Admin can access all addresses
    if (userRole === 'admin') {
      return true;
    }

    return false;
  }
}

/**
 * Export singleton instance
 */
export const shippingSecurityService = ShippingSecurityService;
