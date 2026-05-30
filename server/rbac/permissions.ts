/**
 * RBAC Permission Registry
 * Defines all granular permissions in the system
 * Follows principle of least privilege and deny-by-default
 */

// ============================================================================
// PERMISSION DEFINITIONS
// ============================================================================

export const PERMISSIONS = {
  // User Management
  MANAGE_USERS: 'manage_users',
  VIEW_USERS: 'view_users',
  DELETE_USERS: 'delete_users',
  SUSPEND_USERS: 'suspend_users',
  ASSIGN_ROLES: 'assign_roles',

  // Business Management
  MANAGE_BUSINESS_PROFILE: 'manage_business_profile',
  VIEW_BUSINESS_PROFILE: 'view_business_profile',
  EDIT_BUSINESS_PROFILE: 'edit_business_profile',
  DELETE_BUSINESS_PROFILE: 'delete_business_profile',
  MANAGE_BUSINESS_SETTINGS: 'manage_business_settings',

  // Verification & KYC
  SUBMIT_VERIFICATION: 'submit_verification',
  VIEW_VERIFICATION_STATUS: 'view_verification_status',
  APPROVE_VERIFICATIONS: 'approve_verifications',
  REJECT_VERIFICATIONS: 'reject_verifications',
  UPLOAD_VERIFICATION_DOCUMENTS: 'upload_verification_documents',
  MANAGE_VERIFICATION_REQUESTS: 'manage_verification_requests',

  // Product Management
  MANAGE_PRODUCTS: 'manage_products',
  CREATE_PRODUCTS: 'create_products',
  EDIT_PRODUCTS: 'edit_products',
  DELETE_PRODUCTS: 'delete_products',
  PUBLISH_PRODUCTS: 'publish_products',
  VIEW_PRODUCTS: 'view_products',

  // Inventory Management
  MANAGE_INVENTORY: 'manage_inventory',
  VIEW_INVENTORY: 'view_inventory',
  UPDATE_STOCK: 'update_stock',
  MANAGE_VARIANTS: 'manage_variants',

  // Order Management
  MANAGE_ORDERS: 'manage_orders',
  VIEW_ORDERS: 'view_orders',
  APPROVE_ORDERS: 'approve_orders',
  CANCEL_ORDERS: 'cancel_orders',
  MANAGE_SHIPMENTS: 'manage_shipments',
  GENERATE_INVOICES: 'generate_invoices',

  // Marketplace Management
  MANAGE_MARKETPLACE: 'manage_marketplace',
  MANAGE_CATEGORIES: 'manage_categories',
  MANAGE_FEATURED_PRODUCTS: 'manage_featured_products',
  VIEW_MARKETPLACE_ANALYTICS: 'view_marketplace_analytics',

  // Advertising
  MANAGE_ADS: 'manage_ads',
  CREATE_ADS: 'create_ads',
  EDIT_ADS: 'edit_ads',
  DELETE_ADS: 'delete_ads',
  APPROVE_ADS: 'approve_ads',
  VIEW_AD_ANALYTICS: 'view_ad_analytics',

  // ERP System
  ACCESS_ERP: 'access_erp',
  MANAGE_ERP_ACCOUNTS: 'manage_erp_accounts',
  VIEW_ERP_REPORTS: 'view_erp_reports',
  MANAGE_ERP_SETTINGS: 'manage_erp_settings',
  EXPORT_ERP_DATA: 'export_erp_data',

  // Content Moderation
  MODERATE_CONTENT: 'moderate_content',
  VIEW_REPORTED_CONTENT: 'view_reported_content',
  APPROVE_CONTENT: 'approve_content',
  REJECT_CONTENT: 'reject_content',
  DELETE_CONTENT: 'delete_content',
  MANAGE_MODERATION_QUEUE: 'manage_moderation_queue',

  // Group Management
  MANAGE_GROUPS: 'manage_groups',
  CREATE_GROUPS: 'create_groups',
  EDIT_GROUPS: 'edit_groups',
  DELETE_GROUPS: 'delete_groups',
  MANAGE_GROUP_MEMBERS: 'manage_group_members',
  MODERATE_GROUP_CONTENT: 'moderate_group_content',

  // Business Team
  MANAGE_TEAM: 'manage_team',
  INVITE_TEAM_MEMBERS: 'invite_team_members',
  REMOVE_TEAM_MEMBERS: 'remove_team_members',
  ASSIGN_TEAM_ROLES: 'assign_team_roles',
  VIEW_TEAM_MEMBERS: 'view_team_members',

  // Analytics & Reporting
  VIEW_ANALYTICS: 'view_analytics',
  VIEW_SALES_ANALYTICS: 'view_sales_analytics',
  VIEW_CUSTOMER_ANALYTICS: 'view_customer_analytics',
  EXPORT_REPORTS: 'export_reports',
  VIEW_AUDIT_LOGS: 'view_audit_logs',

  // System Administration
  MANAGE_SYSTEM_SETTINGS: 'manage_system_settings',
  MANAGE_FEATURE_FLAGS: 'manage_feature_flags',
  VIEW_SYSTEM_LOGS: 'view_system_logs',
  MANAGE_API_KEYS: 'manage_api_keys',
  MANAGE_WEBHOOKS: 'manage_webhooks',

  // Payment & Billing
  MANAGE_PAYMENTS: 'manage_payments',
  VIEW_BILLING: 'view_billing',
  MANAGE_REFUNDS: 'manage_refunds',
  MANAGE_PAYMENT_METHODS: 'manage_payment_methods',

  // Notifications
  MANAGE_NOTIFICATIONS: 'manage_notifications',
  SEND_NOTIFICATIONS: 'send_notifications',
  VIEW_NOTIFICATION_LOGS: 'view_notification_logs',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// ============================================================================
// ROLE DEFINITIONS
// ============================================================================

export const ROLES = {
  USER: 'user',
  CREATOR: 'creator',
  BUSINESS: 'business',
  MODERATOR: 'moderator',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

// ============================================================================
// ROLE-PERMISSION MAPPING
// ============================================================================

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  // User: Basic permissions for regular users
  [ROLES.USER]: [
    PERMISSIONS.VIEW_BUSINESS_PROFILE,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.VIEW_MARKETPLACE_ANALYTICS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.VIEW_ORDERS,
    PERMISSIONS.MANAGE_NOTIFICATIONS,
  ],

  // Creator: Extended permissions for content creators
  [ROLES.CREATOR]: [
    ...ROLE_PERMISSIONS.user,
    PERMISSIONS.CREATE_PRODUCTS,
    PERMISSIONS.EDIT_PRODUCTS,
    PERMISSIONS.PUBLISH_PRODUCTS,
    PERMISSIONS.MANAGE_PRODUCTS,
    PERMISSIONS.VIEW_SALES_ANALYTICS,
    PERMISSIONS.MANAGE_ADS,
    PERMISSIONS.CREATE_ADS,
    PERMISSIONS.EDIT_ADS,
    PERMISSIONS.VIEW_AD_ANALYTICS,
    PERMISSIONS.MANAGE_GROUPS,
    PERMISSIONS.CREATE_GROUPS,
    PERMISSIONS.EDIT_GROUPS,
    PERMISSIONS.MANAGE_GROUP_MEMBERS,
  ],

  // Business: Full business operations
  [ROLES.BUSINESS]: [
    ...ROLE_PERMISSIONS.creator,
    PERMISSIONS.MANAGE_BUSINESS_PROFILE,
    PERMISSIONS.EDIT_BUSINESS_PROFILE,
    PERMISSIONS.MANAGE_BUSINESS_SETTINGS,
    PERMISSIONS.SUBMIT_VERIFICATION,
    PERMISSIONS.VIEW_VERIFICATION_STATUS,
    PERMISSIONS.UPLOAD_VERIFICATION_DOCUMENTS,
    PERMISSIONS.MANAGE_INVENTORY,
    PERMISSIONS.VIEW_INVENTORY,
    PERMISSIONS.UPDATE_STOCK,
    PERMISSIONS.MANAGE_VARIANTS,
    PERMISSIONS.MANAGE_ORDERS,
    PERMISSIONS.APPROVE_ORDERS,
    PERMISSIONS.MANAGE_SHIPMENTS,
    PERMISSIONS.GENERATE_INVOICES,
    PERMISSIONS.ACCESS_ERP,
    PERMISSIONS.MANAGE_ERP_ACCOUNTS,
    PERMISSIONS.VIEW_ERP_REPORTS,
    PERMISSIONS.MANAGE_ERP_SETTINGS,
    PERMISSIONS.EXPORT_ERP_DATA,
    PERMISSIONS.MANAGE_TEAM,
    PERMISSIONS.INVITE_TEAM_MEMBERS,
    PERMISSIONS.REMOVE_TEAM_MEMBERS,
    PERMISSIONS.ASSIGN_TEAM_ROLES,
    PERMISSIONS.VIEW_TEAM_MEMBERS,
    PERMISSIONS.VIEW_CUSTOMER_ANALYTICS,
    PERMISSIONS.EXPORT_REPORTS,
    PERMISSIONS.MANAGE_PAYMENTS,
    PERMISSIONS.VIEW_BILLING,
    PERMISSIONS.MANAGE_PAYMENT_METHODS,
  ],

  // Moderator: Content moderation and user management
  [ROLES.MODERATOR]: [
    PERMISSIONS.VIEW_USERS,
    PERMISSIONS.MODERATE_CONTENT,
    PERMISSIONS.VIEW_REPORTED_CONTENT,
    PERMISSIONS.APPROVE_CONTENT,
    PERMISSIONS.REJECT_CONTENT,
    PERMISSIONS.DELETE_CONTENT,
    PERMISSIONS.MANAGE_MODERATION_QUEUE,
    PERMISSIONS.SUSPEND_USERS,
    PERMISSIONS.MANAGE_GROUPS,
    PERMISSIONS.MODERATE_GROUP_CONTENT,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.VIEW_AUDIT_LOGS,
    PERMISSIONS.MANAGE_NOTIFICATIONS,
    PERMISSIONS.SEND_NOTIFICATIONS,
  ],

  // Admin: Administrative access with restrictions
  [ROLES.ADMIN]: [
    ...ROLE_PERMISSIONS.moderator,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.DELETE_USERS,
    PERMISSIONS.ASSIGN_ROLES,
    PERMISSIONS.MANAGE_MARKETPLACE,
    PERMISSIONS.MANAGE_CATEGORIES,
    PERMISSIONS.MANAGE_FEATURED_PRODUCTS,
    PERMISSIONS.APPROVE_VERIFICATIONS,
    PERMISSIONS.REJECT_VERIFICATIONS,
    PERMISSIONS.MANAGE_VERIFICATION_REQUESTS,
    PERMISSIONS.APPROVE_ADS,
    PERMISSIONS.MANAGE_SYSTEM_SETTINGS,
    PERMISSIONS.MANAGE_FEATURE_FLAGS,
    PERMISSIONS.VIEW_SYSTEM_LOGS,
    PERMISSIONS.MANAGE_API_KEYS,
    PERMISSIONS.MANAGE_WEBHOOKS,
    PERMISSIONS.VIEW_NOTIFICATION_LOGS,
  ],

  // Super Admin: Full system access
  [ROLES.SUPER_ADMIN]: [
    // All permissions
    ...Object.values(PERMISSIONS),
  ],
};

// ============================================================================
// ROLE HIERARCHY
// ============================================================================

export const ROLE_HIERARCHY: Record<Role, number> = {
  [ROLES.USER]: 1,
  [ROLES.CREATOR]: 2,
  [ROLES.BUSINESS]: 3,
  [ROLES.MODERATOR]: 4,
  [ROLES.ADMIN]: 5,
  [ROLES.SUPER_ADMIN]: 6,
};

// ============================================================================
// PERMISSION GROUPS (for easier management)
// ============================================================================

export const PERMISSION_GROUPS = {
  USER_MANAGEMENT: [
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.VIEW_USERS,
    PERMISSIONS.DELETE_USERS,
    PERMISSIONS.SUSPEND_USERS,
    PERMISSIONS.ASSIGN_ROLES,
  ],

  BUSINESS_MANAGEMENT: [
    PERMISSIONS.MANAGE_BUSINESS_PROFILE,
    PERMISSIONS.VIEW_BUSINESS_PROFILE,
    PERMISSIONS.EDIT_BUSINESS_PROFILE,
    PERMISSIONS.DELETE_BUSINESS_PROFILE,
    PERMISSIONS.MANAGE_BUSINESS_SETTINGS,
  ],

  VERIFICATION: [
    PERMISSIONS.SUBMIT_VERIFICATION,
    PERMISSIONS.VIEW_VERIFICATION_STATUS,
    PERMISSIONS.APPROVE_VERIFICATIONS,
    PERMISSIONS.REJECT_VERIFICATIONS,
    PERMISSIONS.UPLOAD_VERIFICATION_DOCUMENTS,
    PERMISSIONS.MANAGE_VERIFICATION_REQUESTS,
  ],

  PRODUCT_MANAGEMENT: [
    PERMISSIONS.MANAGE_PRODUCTS,
    PERMISSIONS.CREATE_PRODUCTS,
    PERMISSIONS.EDIT_PRODUCTS,
    PERMISSIONS.DELETE_PRODUCTS,
    PERMISSIONS.PUBLISH_PRODUCTS,
    PERMISSIONS.VIEW_PRODUCTS,
  ],

  INVENTORY_MANAGEMENT: [
    PERMISSIONS.MANAGE_INVENTORY,
    PERMISSIONS.VIEW_INVENTORY,
    PERMISSIONS.UPDATE_STOCK,
    PERMISSIONS.MANAGE_VARIANTS,
  ],

  ORDER_MANAGEMENT: [
    PERMISSIONS.MANAGE_ORDERS,
    PERMISSIONS.VIEW_ORDERS,
    PERMISSIONS.APPROVE_ORDERS,
    PERMISSIONS.CANCEL_ORDERS,
    PERMISSIONS.MANAGE_SHIPMENTS,
    PERMISSIONS.GENERATE_INVOICES,
  ],

  MARKETPLACE_MANAGEMENT: [
    PERMISSIONS.MANAGE_MARKETPLACE,
    PERMISSIONS.MANAGE_CATEGORIES,
    PERMISSIONS.MANAGE_FEATURED_PRODUCTS,
    PERMISSIONS.VIEW_MARKETPLACE_ANALYTICS,
  ],

  ADVERTISING: [
    PERMISSIONS.MANAGE_ADS,
    PERMISSIONS.CREATE_ADS,
    PERMISSIONS.EDIT_ADS,
    PERMISSIONS.DELETE_ADS,
    PERMISSIONS.APPROVE_ADS,
    PERMISSIONS.VIEW_AD_ANALYTICS,
  ],

  ERP_SYSTEM: [
    PERMISSIONS.ACCESS_ERP,
    PERMISSIONS.MANAGE_ERP_ACCOUNTS,
    PERMISSIONS.VIEW_ERP_REPORTS,
    PERMISSIONS.MANAGE_ERP_SETTINGS,
    PERMISSIONS.EXPORT_ERP_DATA,
  ],

  CONTENT_MODERATION: [
    PERMISSIONS.MODERATE_CONTENT,
    PERMISSIONS.VIEW_REPORTED_CONTENT,
    PERMISSIONS.APPROVE_CONTENT,
    PERMISSIONS.REJECT_CONTENT,
    PERMISSIONS.DELETE_CONTENT,
    PERMISSIONS.MANAGE_MODERATION_QUEUE,
  ],

  GROUP_MANAGEMENT: [
    PERMISSIONS.MANAGE_GROUPS,
    PERMISSIONS.CREATE_GROUPS,
    PERMISSIONS.EDIT_GROUPS,
    PERMISSIONS.DELETE_GROUPS,
    PERMISSIONS.MANAGE_GROUP_MEMBERS,
    PERMISSIONS.MODERATE_GROUP_CONTENT,
  ],

  TEAM_MANAGEMENT: [
    PERMISSIONS.MANAGE_TEAM,
    PERMISSIONS.INVITE_TEAM_MEMBERS,
    PERMISSIONS.REMOVE_TEAM_MEMBERS,
    PERMISSIONS.ASSIGN_TEAM_ROLES,
    PERMISSIONS.VIEW_TEAM_MEMBERS,
  ],

  ANALYTICS: [
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.VIEW_SALES_ANALYTICS,
    PERMISSIONS.VIEW_CUSTOMER_ANALYTICS,
    PERMISSIONS.EXPORT_REPORTS,
    PERMISSIONS.VIEW_AUDIT_LOGS,
  ],

  SYSTEM_ADMINISTRATION: [
    PERMISSIONS.MANAGE_SYSTEM_SETTINGS,
    PERMISSIONS.MANAGE_FEATURE_FLAGS,
    PERMISSIONS.VIEW_SYSTEM_LOGS,
    PERMISSIONS.MANAGE_API_KEYS,
    PERMISSIONS.MANAGE_WEBHOOKS,
  ],

  PAYMENT_BILLING: [
    PERMISSIONS.MANAGE_PAYMENTS,
    PERMISSIONS.VIEW_BILLING,
    PERMISSIONS.MANAGE_REFUNDS,
    PERMISSIONS.MANAGE_PAYMENT_METHODS,
  ],

  NOTIFICATIONS: [
    PERMISSIONS.MANAGE_NOTIFICATIONS,
    PERMISSIONS.SEND_NOTIFICATIONS,
    PERMISSIONS.VIEW_NOTIFICATION_LOGS,
  ],
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  return permissions.includes(permission);
}

/**
 * Check if a role has any of the specified permissions
 */
export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}

/**
 * Check if a role has all of the specified permissions
 */
export function hasAllPermissions(role: Role, permissions: Permission[]): boolean {
  return permissions.every((permission) => hasPermission(role, permission));
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role];
}

/**
 * Check if a role is higher or equal in hierarchy
 */
export function isRoleHigherOrEqual(role: Role, targetRole: Role): boolean {
  return ROLE_HIERARCHY[role] >= ROLE_HIERARCHY[targetRole];
}

/**
 * Check if a role is higher in hierarchy
 */
export function isRoleHigher(role: Role, targetRole: Role): boolean {
  return ROLE_HIERARCHY[role] > ROLE_HIERARCHY[targetRole];
}

/**
 * Get the role hierarchy level
 */
export function getRoleLevel(role: Role): number {
  return ROLE_HIERARCHY[role];
}

/**
 * Check if a permission belongs to a specific group
 */
export function isPermissionInGroup(
  permission: Permission,
  group: keyof typeof PERMISSION_GROUPS,
): boolean {
  return PERMISSION_GROUPS[group].includes(permission);
}

/**
 * Get all permission groups for a role
 */
export function getRolePermissionGroups(role: Role): (keyof typeof PERMISSION_GROUPS)[] {
  const rolePerms = ROLE_PERMISSIONS[role];
  return Object.entries(PERMISSION_GROUPS)
    .filter(([_, perms]) => perms.some((p) => rolePerms.includes(p)))
    .map(([group]) => group as keyof typeof PERMISSION_GROUPS);
}
