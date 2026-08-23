/**
 * Global Identity & Trust Platform Schema
 * Core platform layer for digital identity
 */

import {
  pgTable,
  text,
  varchar,
  integer,
  timestamp,
  boolean,
  decimal,
  index,
  foreignKey,
  unique,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';

/**
 * Identity Type Enum
 */
export const identityTypeEnum = pgEnum('identity_type', [
  'personal',
  'business',
  'creator',
  'organization',
  'government',
  'school',
  'healthcare',
  'ngo',
  'developer',
  'ai_agent',
  'mini_program',
]);

/**
 * Verification Status Enum
 */
export const verificationStatusEnum = pgEnum('verification_status', [
  'unverified',
  'pending',
  'verified',
  'rejected',
  'suspended',
  'expired',
]);

/**
 * Trust Level Enum
 */
export const trustLevelEnum = pgEnum('trust_level', [
  'none',
  'basic',
  'verified',
  'trusted',
  'premium',
  'enterprise',
]);

/**
 * Permission Scope Enum
 */
export const permissionScopeEnum = pgEnum('permission_scope', [
  'global',
  'organization',
  'team',
  'resource',
  'feature',
]);

/**
 * Device Status Enum
 */
export const deviceStatusEnum = pgEnum('device_status', [
  'active',
  'inactive',
  'suspended',
  'blocked',
]);

/**
 * Session Status Enum
 */
export const sessionStatusEnum = pgEnum('session_status', [
  'active',
  'expired',
  'revoked',
  'suspicious',
]);

/**
 * Identities Table
 */
export const identities = pgTable(
  'identities',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    globalId: varchar('global_id', { length: 255 }).notNull().unique(), // Globally unique identifier
    type: identityTypeEnum('type').notNull(),
    userId: varchar('user_id', { length: 36 }),
    businessId: varchar('business_id', { length: 36 }),
    organizationId: varchar('organization_id', { length: 36 }),
    displayName: varchar('display_name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 20 }),
    avatar: varchar('avatar', { length: 500 }),
    bio: text('bio'),
    website: varchar('website', { length: 500 }),
    verificationStatus: verificationStatusEnum('verification_status').default('unverified'),
    trustLevel: trustLevelEnum('trust_level').default('none'),
    isActive: boolean('is_active').default(true),
    isDeleted: boolean('is_deleted').default(false),
    metadata: jsonb('metadata').default('{}'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    globalIdIdx: index('identities_global_id_idx').on(table.globalId),
    typeIdx: index('identities_type_idx').on(table.type),
    emailIdx: index('identities_email_idx').on(table.email),
    userIdIdx: index('identities_user_id_idx').on(table.userId),
    verificationStatusIdx: index('identities_verification_status_idx').on(
      table.verificationStatus
    ),
    trustLevelIdx: index('identities_trust_level_idx').on(table.trustLevel),
  })
);

/**
 * Identity Profiles Table
 */
export const identityProfiles = pgTable(
  'identity_profiles',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull().unique(),
    firstName: varchar('first_name', { length: 100 }),
    lastName: varchar('last_name', { length: 100 }),
    dateOfBirth: timestamp('date_of_birth'),
    gender: varchar('gender', { length: 20 }),
    country: varchar('country', { length: 100 }),
    city: varchar('city', { length: 100 }),
    address: text('address'),
    postalCode: varchar('postal_code', { length: 20 }),
    language: varchar('language', { length: 10 }).default('en'),
    timezone: varchar('timezone', { length: 50 }),
    preferences: jsonb('preferences').default('{}'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    identityIdIdx: index('identity_profiles_identity_id_idx').on(table.identityId),
    countryIdx: index('identity_profiles_country_idx').on(table.country),
  })
);

/**
 * Identity Verifications Table
 */
export const identityVerifications = pgTable(
  'identity_verifications',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull(),
    verificationType: varchar('verification_type', { length: 100 }).notNull(), // email, phone, document, kyc
    status: verificationStatusEnum('status').default('pending'),
    verifiedValue: varchar('verified_value', { length: 255 }),
    verificationCode: varchar('verification_code', { length: 100 }),
    expiresAt: timestamp('expires_at'),
    verifiedAt: timestamp('verified_at'),
    rejectionReason: text('rejection_reason'),
    metadata: jsonb('metadata').default('{}'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    identityIdIdx: index('identity_verifications_identity_id_idx').on(table.identityId),
    verificationTypeIdx: index('identity_verifications_type_idx').on(table.verificationType),
    statusIdx: index('identity_verifications_status_idx').on(table.status),
  })
);

/**
 * Identity Documents Table
 */
export const identityDocuments = pgTable(
  'identity_documents',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull(),
    documentType: varchar('document_type', { length: 100 }).notNull(), // passport, id_card, license, business_license
    documentNumber: varchar('document_number', { length: 100 }).notNull(),
    issuingCountry: varchar('issuing_country', { length: 100 }),
    issuingAuthority: varchar('issuing_authority', { length: 255 }),
    issuedAt: timestamp('issued_at'),
    expiresAt: timestamp('expires_at'),
    isVerified: boolean('is_verified').default(false),
    verifiedAt: timestamp('verified_at'),
    metadata: jsonb('metadata').default('{}'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    identityIdIdx: index('identity_documents_identity_id_idx').on(table.identityId),
    documentTypeIdx: index('identity_documents_type_idx').on(table.documentType),
    documentNumberIdx: index('identity_documents_number_idx').on(table.documentNumber),
  })
);

/**
 * Identity Roles Table
 */
export const identityRoles = pgTable(
  'identity_roles',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull(),
    roleName: varchar('role_name', { length: 100 }).notNull(),
    roleScope: permissionScopeEnum('role_scope').default('global'),
    organizationId: varchar('organization_id', { length: 36 }),
    teamId: varchar('team_id', { length: 36 }),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    identityIdIdx: index('identity_roles_identity_id_idx').on(table.identityId),
    roleNameIdx: index('identity_roles_name_idx').on(table.roleName),
    organizationIdIdx: index('identity_roles_organization_id_idx').on(table.organizationId),
  })
);

/**
 * Identity Permissions Table
 */
export const identityPermissions = pgTable(
  'identity_permissions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull(),
    permissionName: varchar('permission_name', { length: 255 }).notNull(),
    permissionScope: permissionScopeEnum('permission_scope').default('global'),
    resourceId: varchar('resource_id', { length: 36 }),
    isGranted: boolean('is_granted').default(true),
    grantedAt: timestamp('granted_at').defaultNow(),
    expiresAt: timestamp('expires_at'),
    grantedBy: varchar('granted_by', { length: 36 }),
  },
  (table) => ({
    identityIdIdx: index('identity_permissions_identity_id_idx').on(table.identityId),
    permissionNameIdx: index('identity_permissions_name_idx').on(table.permissionName),
    resourceIdIdx: index('identity_permissions_resource_id_idx').on(table.resourceId),
  })
);

/**
 * Identity Sessions Table
 */
export const identitySessions = pgTable(
  'identity_sessions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull(),
    deviceId: varchar('device_id', { length: 36 }).notNull(),
    sessionToken: varchar('session_token', { length: 500 }).notNull().unique(),
    status: sessionStatusEnum('status').default('active'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    lastActivityAt: timestamp('last_activity_at').defaultNow(),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    identityIdIdx: index('identity_sessions_identity_id_idx').on(table.identityId),
    deviceIdIdx: index('identity_sessions_device_id_idx').on(table.deviceId),
    sessionTokenIdx: index('identity_sessions_token_idx').on(table.sessionToken),
    statusIdx: index('identity_sessions_status_idx').on(table.status),
  })
);

/**
 * Identity Devices Table
 */
export const identityDevices = pgTable(
  'identity_devices',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull(),
    deviceName: varchar('device_name', { length: 255 }).notNull(),
    deviceType: varchar('device_type', { length: 50 }), // mobile, desktop, tablet
    osType: varchar('os_type', { length: 50 }),
    osVersion: varchar('os_version', { length: 50 }),
    browserType: varchar('browser_type', { length: 50 }),
    browserVersion: varchar('browser_version', { length: 50 }),
    deviceFingerprint: varchar('device_fingerprint', { length: 255 }).unique(),
    status: deviceStatusEnum('status').default('active'),
    isTrusted: boolean('is_trusted').default(false),
    lastSeenAt: timestamp('last_seen_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    identityIdIdx: index('identity_devices_identity_id_idx').on(table.identityId),
    deviceFingerprintIdx: index('identity_devices_fingerprint_idx').on(table.deviceFingerprint),
    statusIdx: index('identity_devices_status_idx').on(table.status),
  })
);

/**
 * Trusted Relationships Table
 */
export const trustedRelationships = pgTable(
  'trusted_relationships',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    fromIdentityId: varchar('from_identity_id', { length: 36 }).notNull(),
    toIdentityId: varchar('to_identity_id', { length: 36 }).notNull(),
    relationshipType: varchar('relationship_type', { length: 100 }).notNull(), // follows, trusts, verified_by
    trustScore: decimal('trust_score', { precision: 5, scale: 2 }).default('0'),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    fromIdentityIdIdx: index('trusted_relationships_from_idx').on(table.fromIdentityId),
    toIdentityIdIdx: index('trusted_relationships_to_idx').on(table.toIdentityId),
    relationshipTypeIdx: index('trusted_relationships_type_idx').on(table.relationshipType),
  })
);

/**
 * Identity Audit Logs Table
 */
export const identityAuditLogs = pgTable(
  'identity_audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    identityId: varchar('identity_id', { length: 36 }).notNull(),
    action: varchar('action', { length: 100 }).notNull(),
    details: text('details'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    riskScore: integer('risk_score').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    identityIdIdx: index('identity_audit_logs_identity_id_idx').on(table.identityId),
    actionIdx: index('identity_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('identity_audit_logs_created_at_idx').on(table.createdAt),
  })
);
