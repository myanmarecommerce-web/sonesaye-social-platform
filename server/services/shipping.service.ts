/**
 * Shipping Service Foundation
 * Core shipping operations and management
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';
import {
  IShippingProviderAdapter,
  ShippingRateRequest,
  ShipmentCreationRequest,
  TrackingResponse,
  CancellationRequest,
  WebhookPayload,
} from './shipping-provider.adapter';

/**
 * Shipping rate result
 */
export interface ShippingRateResult {
  provider: string;
  type: string;
  cost: number;
  estimatedDays: number;
  currency: string;
}

/**
 * Shipment creation result
 */
export interface ShipmentCreationResult {
  shipmentId: string;
  trackingNumber: string;
  provider: string;
  estimatedDeliveryDate?: number;
  cost: number;
  status: string;
}

/**
 * Tracking result
 */
export interface TrackingResult {
  trackingNumber: string;
  status: string;
  currentLocation?: {
    city: string;
    state?: string;
    country: string;
  };
  estimatedDeliveryDate?: number;
  updates: Array<{
    status: string;
    location?: string;
    description: string;
    timestamp: number;
  }>;
}

/**
 * Shipping Service
 */
export class ShippingService {
  private static providers: Map<string, IShippingProviderAdapter> = new Map();

  /**
   * Register shipping provider adapter
   */
  static registerProvider(provider: string, adapter: IShippingProviderAdapter): void {
    this.providers.set(provider, adapter);
  }

  /**
   * Get shipping provider adapter
   */
  static getProvider(provider: string): IShippingProviderAdapter {
    const adapter = this.providers.get(provider);
    if (!adapter) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: `Shipping provider '${provider}' not found`,
      });
    }
    return adapter;
  }

  /**
   * Calculate shipping rates
   */
  static async calculateRates(
    provider: string,
    fromPostalCode: string,
    toPostalCode: string,
    weight: number,
    dimensions?: { length: number; width: number; height: number },
    shippingType?: 'standard' | 'express' | 'overnight'
  ): Promise<ShippingRateResult[]> {
    try {
      const adapter = this.getProvider(provider);

      const request: ShippingRateRequest = {
        fromPostalCode,
        toPostalCode,
        weight,
        dimensions,
        shippingType,
      };

      const response = await adapter.calculateRates(request);

      if (!response.success) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: response.error || 'Rate calculation failed',
        });
      }

      return response.rates.map(rate => ({
        ...rate,
        provider,
      }));
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Rate calculation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create shipment
   */
  static async createShipment(
    provider: string,
    orderId: string,
    pickupAddress: any,
    deliveryAddress: any,
    items: any[],
    weight: number,
    shippingType: string
  ): Promise<ShipmentCreationResult> {
    try {
      const adapter = this.getProvider(provider);
      const shipmentId = uuidv4();

      const request: ShipmentCreationRequest = {
        shipmentId,
        orderId,
        pickupAddress,
        deliveryAddress,
        items,
        weight,
        shippingType,
      };

      const response = await adapter.createShipment(request);

      if (!response.success) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: response.error || 'Shipment creation failed',
        });
      }

      return {
        shipmentId: response.shipmentId,
        trackingNumber: response.trackingNumber,
        provider,
        estimatedDeliveryDate: response.estimatedDeliveryDate,
        cost: response.cost,
        status: 'created',
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Shipment creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get tracking information
   */
  static async getTracking(provider: string, trackingNumber: string): Promise<TrackingResult> {
    try {
      const adapter = this.getProvider(provider);
      const response = await adapter.getTracking(trackingNumber);

      if (!response.success) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: response.error || 'Tracking retrieval failed',
        });
      }

      return {
        trackingNumber: response.trackingNumber,
        status: response.status,
        currentLocation: response.currentLocation,
        estimatedDeliveryDate: response.estimatedDeliveryDate,
        updates: response.updates.map((u) => ({
          status: u.status,
          location: u.location ? `${u.location.city}, ${u.location.country}` : undefined,
          description: u.description,
          timestamp: u.timestamp,
        })),
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Tracking retrieval failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Cancel shipment
   */
  static async cancelShipment(
    provider: string,
    trackingNumber: string,
    reason: string
  ): Promise<{ status: string; message: string }> {
    try {
      const adapter = this.getProvider(provider);

      const request: CancellationRequest = {
        trackingNumber,
        reason,
      };

      const response = await adapter.cancelShipment(request);

      if (!response.success) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: response.error || 'Shipment cancellation failed',
        });
      }

      return {
        status: response.status,
        message: response.message || 'Shipment cancelled successfully',
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Shipment cancellation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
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

  /**
   * Get available providers
   */
  static getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}

/**
 * Export singleton instance
 */
export const shippingService = ShippingService;
