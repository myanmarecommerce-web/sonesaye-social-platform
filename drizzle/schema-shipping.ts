/**
 * Shipping & Delivery Schema
 * Provider-based architecture supporting multiple shipping providers
 */

import {
  sqliteTable,
  text,
  integer,
  real,
  primaryKey,
  foreignKey,
  index,
  unique,
} from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

/**
 * Shipping Provider Enum
 */
export const shippingProviderEnum = [
  'myanmar_post',
  'kbz_express',
  'royal_express',
  'mgl_express',
  'dhl',
  'fedex',
  'ups',
  'ninja_van',
  'jt_express',
  'flash_express',
  'local_pickup',
  'self_delivery',
] as const;

/**
 * Shipment Status Enum
 */
export const shipmentStatusEnum = [
  'pending',
  'processing',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'failed',
  'cancelled',
  'returned',
] as const;

/**
 * Delivery Status Enum
 */
export const deliveryStatusEnum = [
  'pending',
  'scheduled',
  'in_progress',
  'completed',
  'failed',
  'cancelled',
  'rescheduled',
] as const;

/**
 * Tracking Status Enum
 */
export const trackingStatusEnum = [
  'created',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'failed',
  'returned',
  'lost',
  'damaged',
] as const;

/**
 * Shipping Providers Table
 * Configuration for each supported shipping provider
 */
export const shippingProviders = sqliteTable(
  'shipping_providers',
  {
    id: text('id').primaryKey(),
    provider: text('provider', { enum: shippingProviderEnum }).notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    apiUrl: text('api_url'),
    apiKey: text('api_key'),
    apiSecret: text('api_secret'),
    webhookUrl: text('webhook_url'),
    webhookSecret: text('webhook_secret'),
    supportedRegions: text('supported_regions'), // JSON array
    supportedShippingTypes: text('supported_shipping_types'), // JSON array
    rateCalculationUrl: text('rate_calculation_url'),
    trackingUrl: text('tracking_url'),
    pickupUrl: text('pickup_url'),
    dropoffUrl: text('dropoff_url'),
    minWeight: real('min_weight').default(0), // kg
    maxWeight: real('max_weight').default(100), // kg
    baseFee: integer('base_fee').default(0), // in cents
    perKgFee: real('per_kg_fee').default(0),
    perKmFee: real('per_km_fee').default(0),
    estimatedDeliveryDays: integer('estimated_delivery_days').default(3),
    cutoffTime: text('cutoff_time'), // HH:MM format
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    providerIdx: index('shipping_providers_provider_idx').on(table.provider),
    activeIdx: index('shipping_providers_active_idx').on(table.isActive),
  })
);

/**
 * Shipments Table
 * Main shipment records
 */
export const shipments = sqliteTable(
  'shipments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    businessId: text('business_id'),
    providerId: text('provider_id').notNull(),
    provider: text('provider', { enum: shippingProviderEnum }).notNull(),
    trackingNumber: text('tracking_number').unique(),
    externalTrackingId: text('external_tracking_id'),
    status: text('status', { enum: shipmentStatusEnum }).notNull().default('pending'),
    shippingType: text('shipping_type').notNull(), // standard, express, overnight
    weight: real('weight'), // kg
    dimensions: text('dimensions'), // JSON object {length, width, height}
    pickupAddress: text('pickup_address').notNull(), // JSON object
    deliveryAddress: text('delivery_address').notNull(), // JSON object
    estimatedDeliveryDate: integer('estimated_delivery_date', { mode: 'timestamp' }),
    actualDeliveryDate: integer('actual_delivery_date', { mode: 'timestamp' }),
    pickupDate: integer('pickup_date', { mode: 'timestamp' }),
    cost: integer('cost'), // in cents
    insuranceCost: integer('insurance_cost'), // in cents
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    orderIdIdx: index('shipments_order_id_idx').on(table.orderId),
    userIdIdx: index('shipments_user_id_idx').on(table.userId),
    providerIdx: index('shipments_provider_idx').on(table.provider),
    trackingIdx: index('shipments_tracking_idx').on(table.trackingNumber),
    statusIdx: index('shipments_status_idx').on(table.status),
  })
);

/**
 * Shipment Items Table
 * Individual items in a shipment
 */
export const shipmentItems = sqliteTable(
  'shipment_items',
  {
    id: text('id').primaryKey(),
    shipmentId: text('shipment_id').notNull(),
    orderId: text('order_id').notNull(),
    productId: text('product_id').notNull(),
    variantId: text('variant_id'),
    quantity: integer('quantity').notNull(),
    weight: real('weight'), // kg
    description: text('description'),
    sku: text('sku'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    shipmentIdIdx: index('shipment_items_shipment_id_idx').on(table.shipmentId),
    orderIdIdx: index('shipment_items_order_id_idx').on(table.orderId),
  })
);

/**
 * Tracking Events Table
 * Real-time tracking updates
 */
export const trackingEvents = sqliteTable(
  'tracking_events',
  {
    id: text('id').primaryKey(),
    shipmentId: text('shipment_id').notNull(),
    trackingNumber: text('tracking_number'),
    status: text('status', { enum: trackingStatusEnum }).notNull(),
    location: text('location'), // JSON object {city, state, country, coordinates}
    description: text('description'),
    timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
    externalEventId: text('external_event_id'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    shipmentIdIdx: index('tracking_events_shipment_id_idx').on(table.shipmentId),
    trackingIdx: index('tracking_events_tracking_idx').on(table.trackingNumber),
    statusIdx: index('tracking_events_status_idx').on(table.status),
  })
);

/**
 * Deliveries Table
 * Delivery attempts and results
 */
export const deliveries = sqliteTable(
  'deliveries',
  {
    id: text('id').primaryKey(),
    shipmentId: text('shipment_id').notNull(),
    orderId: text('order_id').notNull(),
    userId: text('user_id').notNull(),
    status: text('status', { enum: deliveryStatusEnum }).notNull().default('pending'),
    scheduledDate: integer('scheduled_date', { mode: 'timestamp' }),
    actualDate: integer('actual_date', { mode: 'timestamp' }),
    attemptNumber: integer('attempt_number').default(1),
    recipientName: text('recipient_name'),
    recipientPhone: text('recipient_phone'),
    recipientEmail: text('recipient_email'),
    deliveryNotes: text('delivery_notes'),
    signatureRequired: integer('signature_required', { mode: 'boolean' }).default(false),
    photoProof: text('photo_proof'), // URL
    failureReason: text('failure_reason'),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    shipmentIdIdx: index('deliveries_shipment_id_idx').on(table.shipmentId),
    orderIdIdx: index('deliveries_order_id_idx').on(table.orderId),
    userIdIdx: index('deliveries_user_id_idx').on(table.userId),
    statusIdx: index('deliveries_status_idx').on(table.status),
  })
);

/**
 * Shipping Rates Table
 * Cached shipping rates for quick lookup
 */
export const shippingRates = sqliteTable(
  'shipping_rates',
  {
    id: text('id').primaryKey(),
    providerId: text('provider_id').notNull(),
    provider: text('provider', { enum: shippingProviderEnum }).notNull(),
    shippingType: text('shipping_type').notNull(), // standard, express, overnight
    fromRegion: text('from_region').notNull(),
    toRegion: text('to_region').notNull(),
    minWeight: real('min_weight').default(0), // kg
    maxWeight: real('max_weight').default(100), // kg
    baseFee: integer('base_fee').notNull(), // in cents
    perKgFee: real('per_kg_fee').default(0),
    perKmFee: real('per_km_fee').default(0),
    estimatedDays: integer('estimated_days'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    validFrom: integer('valid_from', { mode: 'timestamp' }),
    validUntil: integer('valid_until', { mode: 'timestamp' }),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    providerIdx: index('shipping_rates_provider_idx').on(table.provider),
    routeIdx: index('shipping_rates_route_idx').on(table.fromRegion, table.toRegion),
    activeIdx: index('shipping_rates_active_idx').on(table.isActive),
  })
);

/**
 * Shipping Addresses Table
 * Saved shipping addresses
 */
export const shippingAddresses = sqliteTable(
  'shipping_addresses',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    label: text('label').notNull(), // Home, Office, etc.
    fullName: text('full_name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    street: text('street').notNull(),
    ward: text('ward'),
    township: text('township').notNull(),
    city: text('city').notNull(),
    state: text('state'),
    postalCode: text('postal_code'),
    country: text('country').notNull().default('MM'),
    coordinates: text('coordinates'), // JSON object {lat, lng}
    isDefault: integer('is_default', { mode: 'boolean' }).default(false),
    isActive: integer('is_active', { mode: 'boolean' }).default(true),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    userIdIdx: index('shipping_addresses_user_id_idx').on(table.userId),
    defaultIdx: index('shipping_addresses_default_idx').on(table.isDefault),
  })
);

/**
 * Warehouse Locations Table
 * Business warehouse/pickup locations
 */
export const warehouseLocations = sqliteTable(
  'warehouse_locations',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id').notNull(),
    name: text('name').notNull(),
    type: text('type').notNull(), // warehouse, pickup_point, distribution_center
    street: text('street').notNull(),
    ward: text('ward'),
    township: text('township').notNull(),
    city: text('city').notNull(),
    state: text('state'),
    postalCode: text('postal_code'),
    country: text('country').notNull().default('MM'),
    coordinates: text('coordinates'), // JSON object {lat, lng}
    phone: text('phone'),
    email: text('email'),
    operatingHours: text('operating_hours'), // JSON object
    isActive: integer('is_active', { mode: 'boolean' }).default(true),
    metadata: text('metadata'), // JSON object
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    businessIdIdx: index('warehouse_locations_business_id_idx').on(table.businessId),
    typeIdx: index('warehouse_locations_type_idx').on(table.type),
  })
);

/**
 * Shipping Audit Logs Table
 * Comprehensive audit trail
 */
export const shippingAuditLogs = sqliteTable(
  'shipping_audit_logs',
  {
    id: text('id').primaryKey(),
    shipmentId: text('shipment_id'),
    deliveryId: text('delivery_id'),
    action: text('action').notNull(), // shipment_created, tracking_updated, delivery_completed, etc.
    actor: text('actor').notNull(), // system, user, provider, admin
    actorId: text('actor_id'),
    details: text('details'), // JSON object
    severity: text('severity').notNull().default('info'), // info, warning, error, critical
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => ({
    shipmentIdIdx: index('shipping_audit_logs_shipment_id_idx').on(table.shipmentId),
    actionIdx: index('shipping_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('shipping_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Relations
 */
export const shipmentsRelations = relations(shipments, ({ many }) => ({
  items: many(shipmentItems),
  trackingEvents: many(trackingEvents),
  deliveries: many(deliveries),
  auditLogs: many(shippingAuditLogs),
}));

export const shipmentItemsRelations = relations(shipmentItems, ({ one }) => ({
  shipment: one(shipments, {
    fields: [shipmentItems.shipmentId],
    references: [shipments.id],
  }),
}));

export const trackingEventsRelations = relations(trackingEvents, ({ one }) => ({
  shipment: one(shipments, {
    fields: [trackingEvents.shipmentId],
    references: [shipments.id],
  }),
}));

export const deliveriesRelations = relations(deliveries, ({ one }) => ({
  shipment: one(shipments, {
    fields: [deliveries.shipmentId],
    references: [shipments.id],
  }),
}));

export const shippingAuditLogsRelations = relations(shippingAuditLogs, ({ one }) => ({
  shipment: one(shipments, {
    fields: [shippingAuditLogs.shipmentId],
    references: [shipments.id],
  }),
}));
