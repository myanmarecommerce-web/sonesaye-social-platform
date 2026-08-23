/**
 * Developer Platform Schema
 * Complete developer account, project, and mini program management
 */

import { sql } from 'drizzle-orm';
import { index, integer, text, timestamp, varchar, boolean, decimal, mysqlTable, mysqlEnum } from 'drizzle-orm/mysql-core';

/**
 * Developer Account Status Enum
 */
export const developerAccountStatusEnum = mysqlEnum('developer_account_status', [
  'active',
  'suspended',
  'banned',
  'pending_verification',
  'inactive',
]);

/**
 * Developer Account Role Enum
 */
export const developerAccountRoleEnum = mysqlEnum('developer_account_role', [
  'owner',
  'admin',
  'developer',
  'viewer',
]);

/**
 * Mini Program Status Enum
 */
export const miniProgramStatusEnum = mysqlEnum('mini_program_status', [
  'draft',
  'in_review',
  'approved',
  'published',
  'suspended',
  'rejected',
  'archived',
]);

/**
 * SDK Version Status Enum
 */
export const sdkVersionStatusEnum = mysqlEnum('sdk_version_status', [
  'draft',
  'beta',
  'stable',
  'deprecated',
  'archived',
]);

/**
 * Permission Type Enum
 */
export const permissionTypeEnum = mysqlEnum('permission_type', [
  'identity',
  'profile',
  'marketplace',
  'payment',
  'wallet',
  'notification',
  'location',
  'camera',
  'storage',
  'file_access',
]);

/**
 * Developer Accounts Table
 */
export const developerAccounts = mysqlTable(
  'developer_accounts',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    organizationId: varchar('organization_id', { length: 36 }),
    displayName: varchar('display_name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    status: developerAccountStatusEnum('status').default('pending_verification'),
    role: developerAccountRoleEnum('role').default('developer'),
    verificationStatus: varchar('verification_status', { length: 50 }).default('pending'),
    verifiedAt: timestamp('verified_at'),
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    userIdIdx: index('developer_accounts_user_id_idx').on(table.userId),
    organizationIdIdx: index('developer_accounts_organization_id_idx').on(table.organizationId),
    emailIdx: index('developer_accounts_email_idx').on(table.email),
    statusIdx: index('developer_accounts_status_idx').on(table.status),
  })
);

/**
 * Developer Organizations Table
 */
export const developerOrganizations = mysqlTable(
  'developer_organizations',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    website: varchar('website', { length: 255 }),
    logo: varchar('logo', { length: 500 }),
    status: varchar('status', { length: 50 }).default('active'),
    verificationStatus: varchar('verification_status', { length: 50 }).default('pending'),
    verifiedAt: timestamp('verified_at'),
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    nameIdx: index('developer_organizations_name_idx').on(table.name),
    statusIdx: index('developer_organizations_status_idx').on(table.status),
  })
);

/**
 * Developer Projects Table
 */
export const developerProjects = mysqlTable(
  'developer_projects',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    organizationId: varchar('organization_id', { length: 36 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    type: varchar('type', { length: 50 }).notNull(), // 'mini_program', 'sdk', 'integration'
    status: varchar('status', { length: 50 }).default('active'),
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    organizationIdIdx: index('developer_projects_organization_id_idx').on(table.organizationId),
    typeIdx: index('developer_projects_type_idx').on(table.type),
    statusIdx: index('developer_projects_status_idx').on(table.status),
  })
);

/**
 * Mini Programs Table
 */
export const miniPrograms = mysqlTable(
  'mini_programs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    projectId: varchar('project_id', { length: 36 }).notNull(),
    organizationId: varchar('organization_id', { length: 36 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    icon: varchar('icon', { length: 500 }),
    category: varchar('category', { length: 100 }),
    status: miniProgramStatusEnum('status').default('draft'),
    version: varchar('version', { length: 50 }).default('1.0.0'),
    manifest: text('manifest'), // JSON
    permissions: text('permissions'), // JSON array
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
    publishedAt: timestamp('published_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    projectIdIdx: index('mini_programs_project_id_idx').on(table.projectId),
    organizationIdIdx: index('mini_programs_organization_id_idx').on(table.organizationId),
    statusIdx: index('mini_programs_status_idx').on(table.status),
    categoryIdx: index('mini_programs_category_idx').on(table.category),
  })
);

/**
 * SDK Versions Table
 */
export const sdkVersions = mysqlTable(
  'sdk_versions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    projectId: varchar('project_id', { length: 36 }).notNull(),
    version: varchar('version', { length: 50 }).notNull(),
    status: sdkVersionStatusEnum('status').default('draft'),
    downloadUrl: varchar('download_url', { length: 500 }),
    documentationUrl: varchar('documentation_url', { length: 500 }),
    changelog: text('changelog'),
    features: text('features'), // JSON array
    requirements: text('requirements'), // JSON
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
    releasedAt: timestamp('released_at'),
    deprecatedAt: timestamp('deprecated_at'),
  },
  (table) => ({
    projectIdIdx: index('sdk_versions_project_id_idx').on(table.projectId),
    versionIdx: index('sdk_versions_version_idx').on(table.version),
    statusIdx: index('sdk_versions_status_idx').on(table.status),
  })
);

/**
 * API Credentials Table
 */
export const apiCredentials = mysqlTable(
  'api_credentials',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    projectId: varchar('project_id', { length: 36 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    apiKey: varchar('api_key', { length: 255 }).notNull(),
    apiSecret: varchar('api_secret', { length: 255 }).notNull(),
    environment: varchar('environment', { length: 50 }).default('development'),
    status: varchar('status', { length: 50 }).default('active'),
    lastUsedAt: timestamp('last_used_at'),
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    projectIdIdx: index('api_credentials_project_id_idx').on(table.projectId),
    apiKeyIdx: index('api_credentials_api_key_idx').on(table.apiKey),
    environmentIdx: index('api_credentials_environment_idx').on(table.environment),
  })
);

/**
 * Developer Permissions Table
 */
export const developerPermissions = mysqlTable(
  'developer_permissions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    miniProgramId: varchar('mini_program_id', { length: 36 }).notNull(),
    permissionType: permissionTypeEnum('permission_type').notNull(),
    status: varchar('status', { length: 50 }).default('pending'),
    requestedAt: timestamp('requested_at').default(sql`CURRENT_TIMESTAMP`),
    approvedAt: timestamp('approved_at'),
    deniedAt: timestamp('denied_at'),
    denialReason: text('denial_reason'),
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
  },
  (table) => ({
    miniProgramIdIdx: index('developer_permissions_mini_program_id_idx').on(table.miniProgramId),
    permissionTypeIdx: index('developer_permissions_permission_type_idx').on(table.permissionType),
    statusIdx: index('developer_permissions_status_idx').on(table.status),
  })
);

/**
 * Developer Audit Logs Table
 */
export const developerAuditLogs = mysqlTable(
  'developer_audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    developerId: varchar('developer_id', { length: 36 }).notNull(),
    projectId: varchar('project_id', { length: 36 }),
    action: varchar('action', { length: 100 }).notNull(),
    resourceType: varchar('resource_type', { length: 100 }).notNull(),
    resourceId: varchar('resource_id', { length: 36 }),
    details: text('details'), // JSON
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: varchar('user_agent', { length: 500 }),
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    developerIdIdx: index('developer_audit_logs_developer_id_idx').on(table.developerId),
    projectIdIdx: index('developer_audit_logs_project_id_idx').on(table.projectId),
    actionIdx: index('developer_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('developer_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Developer Usage Statistics Table
 */
export const developerUsageStatistics = mysqlTable(
  'developer_usage_statistics',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    projectId: varchar('project_id', { length: 36 }).notNull(),
    date: varchar('date', { length: 10 }).notNull(), // YYYY-MM-DD
    apiCallsCount: integer('api_calls_count').default(0),
    errorCount: integer('error_count').default(0),
    averageLatency: decimal('average_latency', { precision: 10, scale: 2 }).default('0'),
    bandwidthUsed: decimal('bandwidth_used', { precision: 20, scale: 2 }).default('0'),
    createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').onUpdateNow(),
  },
  (table) => ({
    projectIdIdx: index('developer_usage_statistics_project_id_idx').on(table.projectId),
    dateIdx: index('developer_usage_statistics_date_idx').on(table.date),
  })
);
