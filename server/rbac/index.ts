/**
 * RBAC Module Exports
 * Centralized access to all RBAC functionality
 */

// Permissions
export {
  PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  ROLE_HIERARCHY,
  PERMISSION_GROUPS,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  getRolePermissions,
  isRoleHigherOrEqual,
  isRoleHigher,
  getRoleLevel,
  isPermissionInGroup,
  getRolePermissionGroups,
  type Permission,
  type Role,
} from './permissions';

// Middleware
export {
  AuthorizationError,
  InsufficientPermissionError,
  RoleHierarchyError,
  OwnershipError,
  requireAuth,
  requirePermission,
  requireAnyPermission,
  requireAllPermissions,
  requireRole,
  requireOwnership,
  requireBusinessOwnerOrAdmin,
  requireBusinessTeamMember,
  canPerform,
  canPerformAny,
  canPerformAll,
  hasRole,
  ownsResource,
  logAuthorizationSuccess,
  logAuthorizationFailure,
  enrichAuthContext,
  type AuthContext,
} from './middleware';

// Audit
export {
  logAuditEvent,
  logPermissionChange,
  logRoleAssignment,
  logVerificationAction,
  logBusinessAction,
  logTeamMemberAction,
  logProductAction,
  logOrderAction,
  logInvoiceGeneration,
  logERPAccess,
  logSettingsChange,
  logAdminAction,
  logSecurityEvent,
  getUserAuditLogs,
  getBusinessAuditLogs,
  getAuditLogsByAction,
  getAuditLogsByDateRange,
  type AuditAction,
  type AuditLogEntry,
} from './audit';
