/**
 * Shipping Provider Adapter Interface
 * Base interface for all shipping provider implementations
 */

/**
 * Shipping rate request
 */
export interface ShippingRateRequest {
  fromPostalCode: string;
  toPostalCode: string;
  weight: number; // kg
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  shippingType?: 'standard' | 'express' | 'overnight';
}

/**
 * Shipping rate response
 */
export interface ShippingRateResponse {
  success: boolean;
  provider: string;
  rates: Array<{
    type: string;
    cost: number; // in cents
    estimatedDays: number;
    currency: string;
  }>;
  error?: string;
}

/**
 * Shipment creation request
 */
export interface ShipmentCreationRequest {
  shipmentId: string;
  orderId: string;
  trackingNumber?: string;
  pickupAddress: {
    name: string;
    phone: string;
    street: string;
    township: string;
    city: string;
    country: string;
  };
  deliveryAddress: {
    name: string;
    phone: string;
    street: string;
    township: string;
    city: string;
    country: string;
  };
  items: Array<{
    description: string;
    quantity: number;
    weight: number;
  }>;
  weight: number;
  shippingType: string;
  metadata?: Record<string, any>;
}

/**
 * Shipment creation response
 */
export interface ShipmentCreationResponse {
  success: boolean;
  shipmentId: string;
  trackingNumber: string;
  externalTrackingId?: string;
  estimatedDeliveryDate?: number;
  cost: number;
  message?: string;
  error?: string;
}

/**
 * Tracking update
 */
export interface TrackingUpdate {
  trackingNumber: string;
  status: string;
  location?: {
    city: string;
    state?: string;
    country: string;
  };
  description: string;
  timestamp: number;
  externalEventId?: string;
}

/**
 * Tracking response
 */
export interface TrackingResponse {
  success: boolean;
  trackingNumber: string;
  status: string;
  updates: TrackingUpdate[];
  currentLocation?: {
    city: string;
    state?: string;
    country: string;
  };
  estimatedDeliveryDate?: number;
  error?: string;
}

/**
 * Cancellation request
 */
export interface CancellationRequest {
  trackingNumber: string;
  reason: string;
  metadata?: Record<string, any>;
}

/**
 * Cancellation response
 */
export interface CancellationResponse {
  success: boolean;
  trackingNumber: string;
  status: string;
  message?: string;
  error?: string;
}

/**
 * Webhook payload
 */
export interface WebhookPayload {
  eventId: string;
  eventType: string;
  timestamp: number;
  provider: string;
  trackingNumber?: string;
  status?: string;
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
 * Shipping Provider Adapter Interface
 */
export interface IShippingProviderAdapter {
  /**
   * Calculate shipping rates
   */
  calculateRates(request: ShippingRateRequest): Promise<ShippingRateResponse>;

  /**
   * Create shipment
   */
  createShipment(request: ShipmentCreationRequest): Promise<ShipmentCreationResponse>;

  /**
   * Get tracking information
   */
  getTracking(trackingNumber: string): Promise<TrackingResponse>;

  /**
   * Cancel shipment
   */
  cancelShipment(request: CancellationRequest): Promise<CancellationResponse>;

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
    supportedRegions: string[];
    supportedShippingTypes: string[];
    minWeight: number;
    maxWeight: number;
  };

  /**
   * Health check
   */
  healthCheck(): Promise<boolean>;
}

/**
 * Base Shipping Provider Adapter
 */
export abstract class BaseShippingProviderAdapter implements IShippingProviderAdapter {
  protected providerId: string;
  protected apiKey: string;
  protected webhookSecret: string;
  protected timeout: number = 30000;

  constructor(providerId: string, apiKey: string, webhookSecret: string) {
    this.providerId = providerId;
    this.apiKey = apiKey;
    this.webhookSecret = webhookSecret;
  }

  abstract calculateRates(request: ShippingRateRequest): Promise<ShippingRateResponse>;
  abstract createShipment(request: ShipmentCreationRequest): Promise<ShipmentCreationResponse>;
  abstract getTracking(trackingNumber: string): Promise<TrackingResponse>;
  abstract cancelShipment(request: CancellationRequest): Promise<CancellationResponse>;
  abstract verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): Promise<WebhookVerificationResult>;
  abstract parseWebhookPayload(payload: any): Promise<WebhookPayload>;
  abstract getConfiguration(): {
    name: string;
    provider: string;
    supportedRegions: string[];
    supportedShippingTypes: string[];
    minWeight: number;
    maxWeight: number;
  };
  abstract healthCheck(): Promise<boolean>;

  /**
   * Utility: Calculate shipping cost
   */
  protected calculateCost(
    baseFee: number,
    weight: number,
    perKgFee: number,
    distance?: number,
    perKmFee?: number
  ): number {
    let cost = baseFee;
    cost += weight * perKgFee;
    if (distance && perKmFee) {
      cost += distance * perKmFee;
    }
    return Math.round(cost);
  }

  /**
   * Utility: Estimate delivery date
   */
  protected estimateDeliveryDate(estimatedDays: number): number {
    const date = new Date();
    date.setDate(date.getDate() + estimatedDays);
    // Skip weekends
    while (date.getDay() === 0 || date.getDay() === 6) {
      date.setDate(date.getDate() + 1);
    }
    return date.getTime();
  }

  /**
   * Utility: Validate address
   */
  protected validateAddress(address: {
    name: string;
    phone: string;
    street: string;
    township: string;
    city: string;
    country: string;
  }): boolean {
    return !!(address.name && address.phone && address.street && address.township && address.city);
  }

  /**
   * Utility: Create error response
   */
  protected createErrorResponse(error: string): ShippingRateResponse {
    return {
      success: false,
      provider: this.providerId,
      rates: [],
      error,
    };
  }
}
