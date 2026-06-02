/**
 * Ownership Service
 * Checks resource ownership and business membership
 * Prevents unauthorized access to resources
 */

import type { EnhancedContext } from "../_core/context-enhanced";
import { getAuditService } from "./audit.service";

/**
 * Ownership Check Result
 */
export interface OwnershipCheckResult {
  isOwner: boolean;
  reason?: string;
}

/**
 * Ownership Service
 * Enforces ownership and membership rules
 */
export class OwnershipService {
  private auditService = getAuditService();

  /**
   * Check if a user owns a business
   */
  async isBusinessOwner(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<OwnershipCheckResult> {
    if (!ctx.user) {
      return {
        isOwner: false,
        reason: "User not authenticated",
      };
    }

    // TODO: Query business_members table
    // For now, return false
    return {
      isOwner: false,
      reason: "Business owner check not yet implemented",
    };
  }

  /**
   * Check if a user is a member of a business
   */
  async isBusinessMember(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<OwnershipCheckResult> {
    if (!ctx.user) {
      return {
        isOwner: false,
        reason: "User not authenticated",
      };
    }

    // TODO: Query business_members table
    // For now, return false
    return {
      isOwner: false,
      reason: "Business member check not yet implemented",
    };
  }

  /**
   * Check if a user owns a resource
   */
  async isResourceOwner(
    ctx: EnhancedContext,
    resourceType: string,
    resourceId: string
  ): Promise<OwnershipCheckResult> {
    if (!ctx.user) {
      return {
        isOwner: false,
        reason: "User not authenticated",
      };
    }

    // TODO: Check resource ownership based on type
    // For now, return false
    return {
      isOwner: false,
      reason: "Resource ownership check not yet implemented",
    };
  }

  /**
   * Assert that a user owns a business
   * Throws error if not owner
   */
  async assertBusinessOwner(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<void> {
    const result = await this.isBusinessOwner(ctx, businessId);

    if (!result.isOwner) {
      if (ctx.user) {
        // Log security event
        await this.auditService.logSecurityEvent(ctx, "unauthorized_business_access", {
          userId: ctx.user.id,
          businessId,
        });
      }

      throw new Error(`Not authorized to access business: ${businessId}`);
    }
  }

  /**
   * Assert that a user is a member of a business
   * Throws error if not member
   */
  async assertBusinessMember(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<void> {
    const result = await this.isBusinessMember(ctx, businessId);

    if (!result.isOwner) {
      if (ctx.user) {
        // Log security event
        await this.auditService.logSecurityEvent(ctx, "unauthorized_business_access", {
          userId: ctx.user.id,
          businessId,
        });
      }

      throw new Error(`Not a member of business: ${businessId}`);
    }
  }

  /**
   * Assert that a user owns a resource
   * Throws error if not owner
   */
  async assertResourceOwner(
    ctx: EnhancedContext,
    resourceType: string,
    resourceId: string
  ): Promise<void> {
    const result = await this.isResourceOwner(ctx, resourceType, resourceId);

    if (!result.isOwner) {
      if (ctx.user) {
        // Log security event
        await this.auditService.logSecurityEvent(ctx, "unauthorized_resource_access", {
          userId: ctx.user.id,
          resourceType,
          resourceId,
        });
      }

      throw new Error(`Not authorized to access ${resourceType}: ${resourceId}`);
    }
  }

  /**
   * Get all businesses a user owns or is a member of
   */
  async getUserBusinesses(ctx: EnhancedContext): Promise<string[]> {
    if (!ctx.user) {
      return [];
    }

    // TODO: Query business_members table
    // For now, return empty array
    return [];
  }
}

/**
 * Singleton instance
 */
let ownershipService: OwnershipService | null = null;

/**
 * Get or create ownership service instance
 */
export function getOwnershipService(): OwnershipService {
  if (!ownershipService) {
    ownershipService = new OwnershipService();
  }
  return ownershipService;
}

/**
 * Helper to check if user owns a business
 */
export async function isBusinessOwner(
  ctx: EnhancedContext,
  businessId: string
): Promise<boolean> {
  const service = getOwnershipService();
  const result = await service.isBusinessOwner(ctx, businessId);
  return result.isOwner;
}

/**
 * Helper to assert user owns a business
 */
export async function assertBusinessOwner(
  ctx: EnhancedContext,
  businessId: string
): Promise<void> {
  const service = getOwnershipService();
  return service.assertBusinessOwner(ctx, businessId);
}
