/**
 * Shared Business Domain Types
 * Used by RBAC, Verification, and related systems
 * Defines contracts for permissions, roles, and verification workflows
 */

// ============================================================================
// ROLE DEFINITIONS
// ============================================================================

export enum UserRole {
  USER = "user",
  BUSINESS_OWNER = "business_owner",
  ADMIN = "admin",
  SUPER_ADMIN = "super_admin",
}

export const ROLES = {
  USER: UserRole.USER,
  BUSINESS_OWNER: UserRole.BUSINESS_OWNER,
  ADMIN: UserRole.ADMIN,
  SUPER_ADMIN: UserRole.SUPER_ADMIN,
} as const;

export type RoleType = typeof ROLES[keyof typeof ROLES];

// ============================================================================
// PERMISSION DEFINITIONS
// ============================================================================

export enum PermissionAction {
  // Business Management
  CREATE_BUSINESS = "create_business",
  UPDATE_BUSINESS = "update_business",
  DELETE_BUSINESS = "delete_business",
  VIEW_BUSINESS = "view_business",
  MANAGE_BUSINESS_MEMBERS = "manage_business_members",

  // Verification
  SUBMIT_VERIFICATION = "submit_verification",
  REVIEW_VERIFICATION = "review_verification",
  APPROVE_VERIFICATION = "approve_verification",
  REJECT_VERIFICATION = "reject_verification",
  VIEW_VERIFICATION = "view_verification",

  // Products
  CREATE_PRODUCT = "create_product",
  UPDATE_PRODUCT = "update_product",
  DELETE_PRODUCT = "delete_product",
  VIEW_PRODUCT = "view_product",

  // Orders
  CREATE_ORDER = "create_order",
  UPDATE_ORDER = "update_order",
  VIEW_ORDER = "view_order",
  MANAGE_ORDERS = "manage_orders",

  // Admin
  MANAGE_USERS = "manage_users",
  MANAGE_ADMINS = "manage_admins",
  VIEW_AUDIT_LOG = "view_audit_log",
  MANAGE_SETTINGS = "manage_settings",
}

export const PERMISSIONS = {
  // Business Management
  CREATE_BUSINESS: PermissionAction.CREATE_BUSINESS,
  UPDATE_BUSINESS: PermissionAction.UPDATE_BUSINESS,
  DELETE_BUSINESS: PermissionAction.DELETE_BUSINESS,
  VIEW_BUSINESS: PermissionAction.VIEW_BUSINESS,
  MANAGE_BUSINESS_MEMBERS: PermissionAction.MANAGE_BUSINESS_MEMBERS,

  // Verification
  SUBMIT_VERIFICATION: PermissionAction.SUBMIT_VERIFICATION,
  REVIEW_VERIFICATION: PermissionAction.REVIEW_VERIFICATION,
  APPROVE_VERIFICATION: PermissionAction.APPROVE_VERIFICATION,
  REJECT_VERIFICATION: PermissionAction.REJECT_VERIFICATION,
  VIEW_VERIFICATION: PermissionAction.VIEW_VERIFICATION,

  // Products
  CREATE_PRODUCT: PermissionAction.CREATE_PRODUCT,
  UPDATE_PRODUCT: PermissionAction.UPDATE_PRODUCT,
  DELETE_PRODUCT: PermissionAction.DELETE_PRODUCT,
  VIEW_PRODUCT: PermissionAction.VIEW_PRODUCT,

  // Orders
  CREATE_ORDER: PermissionAction.CREATE_ORDER,
  UPDATE_ORDER: PermissionAction.UPDATE_ORDER,
  VIEW_ORDER: PermissionAction.VIEW_ORDER,
  MANAGE_ORDERS: PermissionAction.MANAGE_ORDERS,

  // Admin
  MANAGE_USERS: PermissionAction.MANAGE_USERS,
  MANAGE_ADMINS: PermissionAction.MANAGE_ADMINS,
  VIEW_AUDIT_LOG: PermissionAction.VIEW_AUDIT_LOG,
  MANAGE_SETTINGS: PermissionAction.MANAGE_SETTINGS,
} as const;

export type PermissionType = typeof PERMISSIONS[keyof typeof PERMISSIONS];

// ============================================================================
// VERIFICATION STATUS TYPES
// ============================================================================

export enum VerificationStatus {
  DRAFT = "draft",
  SUBMITTED = "submitted",
  PENDING_REVIEW = "pending_review",
  APPROVED = "approved",
  REJECTED = "rejected",
  SUSPENDED = "suspended",
}

export const VERIFICATION_STATUSES = {
  DRAFT: VerificationStatus.DRAFT,
  SUBMITTED: VerificationStatus.SUBMITTED,
  PENDING_REVIEW: VerificationStatus.PENDING_REVIEW,
  APPROVED: VerificationStatus.APPROVED,
  REJECTED: VerificationStatus.REJECTED,
  SUSPENDED: VerificationStatus.SUSPENDED,
} as const;

export type VerificationStatusType = typeof VERIFICATION_STATUSES[keyof typeof VERIFICATION_STATUSES];

// ============================================================================
// VERIFICATION REQUEST TYPES
// ============================================================================

export interface VerificationRequest {
  id: string;
  businessId: string;
  userId: string;
  status: VerificationStatusType;
  requestType: string;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface VerificationDocument {
  id: string;
  verificationRequestId: string;
  documentType: string;
  documentUrl: string;
  status: "pending" | "verified" | "rejected";
  uploadedAt: Date;
  verifiedAt: Date | null;
  verifiedBy: string | null;
}

// ============================================================================
// AUDIT EVENT TYPES
// ============================================================================

export enum AuditAction {
  // Permission events
  PERMISSION_DENIED = "permission_denied",
  PERMISSION_GRANTED = "permission_granted",

  // Role events
  ROLE_DENIED = "role_denied",
  ROLE_ASSIGNED = "role_assigned",
  ROLE_REVOKED = "role_revoked",

  // Verification events
  VERIFICATION_SUBMITTED = "verification_submitted",
  VERIFICATION_APPROVED = "verification_approved",
  VERIFICATION_REJECTED = "verification_rejected",
  VERIFICATION_SUSPENDED = "verification_suspended",

  // Business events
  BUSINESS_CREATED = "business_created",
  BUSINESS_UPDATED = "business_updated",
  BUSINESS_DELETED = "business_deleted",

  // Team events
  TEAM_MEMBER_ADDED = "team_member_added",
  TEAM_MEMBER_REMOVED = "team_member_removed",
  TEAM_ROLE_CHANGED = "team_role_changed",

  // Product events
  PRODUCT_CREATED = "product_created",
  PRODUCT_UPDATED = "product_updated",
  PRODUCT_DELETED = "product_deleted",

  // Order events
  ORDER_APPROVED = "order_approved",
  ORDER_REJECTED = "order_rejected",

  // Document events
  DOCUMENT_UPLOADED = "document_uploaded",
  DOCUMENT_VERIFIED = "document_verified",

  // Admin events
  ADMIN_ACTION = "admin_action",
  SECURITY_EVENT = "security_event",
  SETTINGS_CHANGED = "settings_changed",
}

export const AUDIT_ACTIONS = {
  // Permission events
  PERMISSION_DENIED: AuditAction.PERMISSION_DENIED,
  PERMISSION_GRANTED: AuditAction.PERMISSION_GRANTED,

  // Role events
  ROLE_DENIED: AuditAction.ROLE_DENIED,
  ROLE_ASSIGNED: AuditAction.ROLE_ASSIGNED,
  ROLE_REVOKED: AuditAction.ROLE_REVOKED,

  // Verification events
  VERIFICATION_SUBMITTED: AuditAction.VERIFICATION_SUBMITTED,
  VERIFICATION_APPROVED: AuditAction.VERIFICATION_APPROVED,
  VERIFICATION_REJECTED: AuditAction.VERIFICATION_REJECTED,
  VERIFICATION_SUSPENDED: AuditAction.VERIFICATION_SUSPENDED,

  // Business events
  BUSINESS_CREATED: AuditAction.BUSINESS_CREATED,
  BUSINESS_UPDATED: AuditAction.BUSINESS_UPDATED,
  BUSINESS_DELETED: AuditAction.BUSINESS_DELETED,

  // Team events
  TEAM_MEMBER_ADDED: AuditAction.TEAM_MEMBER_ADDED,
  TEAM_MEMBER_REMOVED: AuditAction.TEAM_MEMBER_REMOVED,
  TEAM_ROLE_CHANGED: AuditAction.TEAM_ROLE_CHANGED,

  // Product events
  PRODUCT_CREATED: AuditAction.PRODUCT_CREATED,
  PRODUCT_UPDATED: AuditAction.PRODUCT_UPDATED,
  PRODUCT_DELETED: AuditAction.PRODUCT_DELETED,

  // Order events
  ORDER_APPROVED: AuditAction.ORDER_APPROVED,
  ORDER_REJECTED: AuditAction.ORDER_REJECTED,

  // Document events
  DOCUMENT_UPLOADED: AuditAction.DOCUMENT_UPLOADED,
  DOCUMENT_VERIFIED: AuditAction.DOCUMENT_VERIFIED,

  // Admin events
  ADMIN_ACTION: AuditAction.ADMIN_ACTION,
  SECURITY_EVENT: AuditAction.SECURITY_EVENT,
  SETTINGS_CHANGED: AuditAction.SETTINGS_CHANGED,
} as const;

export type AuditActionType = typeof AUDIT_ACTIONS[keyof typeof AUDIT_ACTIONS];

// ============================================================================
// AUDIT LOG ENTRY TYPES
// ============================================================================

export interface AuditLogEntry {
  id: string;
  userId: string;
  businessId?: string;
  action: AuditActionType;
  entityType: string;
  entityId: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface AuditLogFilter {
  userId?: string;
  businessId?: string;
  action?: AuditActionType;
  entityType?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

// ============================================================================
// PERMISSION MATRIX (Role -> Permissions)
// ============================================================================

export const ROLE_PERMISSIONS: Record<RoleType, PermissionType[]> = {
  [ROLES.USER]: [
    PERMISSIONS.CREATE_BUSINESS,
    PERMISSIONS.SUBMIT_VERIFICATION,
    PERMISSIONS.CREATE_PRODUCT,
    PERMISSIONS.CREATE_ORDER,
    PERMISSIONS.VIEW_PRODUCT,
    PERMISSIONS.VIEW_ORDER,
  ],
  [ROLES.BUSINESS_OWNER]: [
    PERMISSIONS.CREATE_BUSINESS,
    PERMISSIONS.UPDATE_BUSINESS,
    PERMISSIONS.VIEW_BUSINESS,
    PERMISSIONS.MANAGE_BUSINESS_MEMBERS,
    PERMISSIONS.SUBMIT_VERIFICATION,
    PERMISSIONS.VIEW_VERIFICATION,
    PERMISSIONS.CREATE_PRODUCT,
    PERMISSIONS.UPDATE_PRODUCT,
    PERMISSIONS.DELETE_PRODUCT,
    PERMISSIONS.VIEW_PRODUCT,
    PERMISSIONS.CREATE_ORDER,
    PERMISSIONS.UPDATE_ORDER,
    PERMISSIONS.VIEW_ORDER,
    PERMISSIONS.MANAGE_ORDERS,
  ],
  [ROLES.ADMIN]: [
    PERMISSIONS.VIEW_BUSINESS,
    PERMISSIONS.REVIEW_VERIFICATION,
    PERMISSIONS.APPROVE_VERIFICATION,
    PERMISSIONS.REJECT_VERIFICATION,
    PERMISSIONS.VIEW_VERIFICATION,
    PERMISSIONS.VIEW_PRODUCT,
    PERMISSIONS.VIEW_ORDER,
    PERMISSIONS.MANAGE_ORDERS,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.VIEW_AUDIT_LOG,
    PERMISSIONS.MANAGE_SETTINGS,
  ],
  [ROLES.SUPER_ADMIN]: [
    // Super admin has all permissions
    PERMISSIONS.CREATE_BUSINESS,
    PERMISSIONS.UPDATE_BUSINESS,
    PERMISSIONS.DELETE_BUSINESS,
    PERMISSIONS.VIEW_BUSINESS,
    PERMISSIONS.MANAGE_BUSINESS_MEMBERS,
    PERMISSIONS.SUBMIT_VERIFICATION,
    PERMISSIONS.REVIEW_VERIFICATION,
    PERMISSIONS.APPROVE_VERIFICATION,
    PERMISSIONS.REJECT_VERIFICATION,
    PERMISSIONS.VIEW_VERIFICATION,
    PERMISSIONS.CREATE_PRODUCT,
    PERMISSIONS.UPDATE_PRODUCT,
    PERMISSIONS.DELETE_PRODUCT,
    PERMISSIONS.VIEW_PRODUCT,
    PERMISSIONS.CREATE_ORDER,
    PERMISSIONS.UPDATE_ORDER,
    PERMISSIONS.VIEW_ORDER,
    PERMISSIONS.MANAGE_ORDERS,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.MANAGE_ADMINS,
    PERMISSIONS.VIEW_AUDIT_LOG,
    PERMISSIONS.MANAGE_SETTINGS,
  ],
};

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: RoleType, permission: PermissionType): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  return permissions.includes(permission);
}

/**
 * Check if a role has any of the specified permissions
 */
export function hasAnyPermission(role: RoleType, permissions: PermissionType[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}

/**
 * Check if a role has all of the specified permissions
 */
export function hasAllPermissions(role: RoleType, permissions: PermissionType[]): boolean {
  return permissions.every((permission) => hasPermission(role, permission));
}
