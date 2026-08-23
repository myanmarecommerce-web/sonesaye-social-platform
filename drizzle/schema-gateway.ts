/**
 * API Gateway & Platform Edge Schema
 * Enterprise gateway for all platform services
 */

import {
  pgTable,
  text,
  varchar,
  integer,
  timestamp,
  boolean,
  index,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';

/**
 * Service Status Enum
 */
export const serviceStatusEnum = pgEnum('service_status', [
  'healthy',
  'degraded',
  'unhealthy',
  'offline',
  'maintenance',
]);

/**
 * Route Type Enum
 */
export const routeTypeEnum = pgEnum('route_type', [
  'static',
  'dynamic',
  'version',
  'region',
  'language',
  'ai',
  'mini_program',
  'fallback',
]);

/**
 * Gateway Services Table
 */
export const gatewayServices = pgTable(
  'gateway_services',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    displayName: varchar('display_name', { length: 255 }),
    description: text('description'),
    baseUrl: varchar('base_url', { length: 500 }).notNull(),
    status: serviceStatusEnum('status').default('offline'),
    version: varchar('version', { length: 50 }).default('1.0.0'),
    region: varchar('region', { length: 50 }).default('global'),
    priority: integer('priority').default(100),
    isPublic: boolean('is_public').default(false),
    metadata: jsonb('metadata').default('{}'),
    registeredAt: timestamp('registered_at').defaultNow(),
    lastHealthCheck: timestamp('last_health_check'),
    isDeleted: boolean('is_deleted').default(false),
  },
  (table) => ({
    nameIdx: index('gateway_services_name_idx').on(table.name),
    statusIdx: index('gateway_services_status_idx').on(table.status),
    regionIdx: index('gateway_services_region_idx').on(table.region),
  })
);

/**
 * Gateway Routes Table
 */
export const gatewayRoutes = pgTable(
  'gateway_routes',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    path: varchar('path', { length: 500 }).notNull(),
    routeType: routeTypeEnum('route_type').default('static'),
    serviceId: varchar('service_id', { length: 36 }).notNull(),
    method: varchar('method', { length: 10 }).default('*'),
    version: varchar('version', { length: 50 }),
    region: varchar('region', { length: 50 }),
    language: varchar('language', { length: 10 }),
    priority: integer('priority').default(100),
    isActive: boolean('is_active').default(true),
    metadata: jsonb('metadata').default('{}'),
    createdAt: timestamp('created_at').defaultNow(),
    isDeleted: boolean('is_deleted').default(false),
  },
  (table) => ({
    pathIdx: index('gateway_routes_path_idx').on(table.path),
    serviceIdIdx: index('gateway_routes_service_id_idx').on(table.serviceId),
    routeTypeIdx: index('gateway_routes_route_type_idx').on(table.routeType),
  })
);

/**
 * Gateway Health Table
 */
export const gatewayHealth = pgTable(
  'gateway_health',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    serviceId: varchar('service_id', { length: 36 }).notNull(),
    status: serviceStatusEnum('status').default('healthy'),
    responseTime: integer('response_time'),
    errorCount: integer('error_count').default(0),
    successCount: integer('success_count').default(0),
    lastError: text('last_error'),
    checkedAt: timestamp('checked_at').defaultNow(),
  },
  (table) => ({
    serviceIdIdx: index('gateway_health_service_id_idx').on(table.serviceId),
    statusIdx: index('gateway_health_status_idx').on(table.status),
  })
);

/**
 * Gateway Regions Table
 */
export const gatewayRegions = pgTable(
  'gateway_regions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    code: varchar('code', { length: 10 }).notNull().unique(),
    description: text('description'),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    nameIdx: index('gateway_regions_name_idx').on(table.name),
    codeIdx: index('gateway_regions_code_idx').on(table.code),
  })
);

/**
 * Gateway Versions Table
 */
export const gatewayVersions = pgTable(
  'gateway_versions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    version: varchar('version', { length: 50 }).notNull().unique(),
    description: text('description'),
    isActive: boolean('is_active').default(true),
    releaseDate: timestamp('release_date'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    versionIdx: index('gateway_versions_version_idx').on(table.version),
  })
);

/**
 * Gateway Audit Logs Table
 */
export const gatewayAuditLogs = pgTable(
  'gateway_audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    action: varchar('action', { length: 100 }).notNull(),
    serviceId: varchar('service_id', { length: 36 }),
    routeId: varchar('route_id', { length: 36 }),
    details: text('details'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    actionIdx: index('gateway_audit_logs_action_idx').on(table.action),
    serviceIdIdx: index('gateway_audit_logs_service_id_idx').on(table.serviceId),
  })
);
