/**
 * Verification Request Service
 * Manages verification request lifecycle with RBAC enforcement
 * Handles submission, review, and status transitions
 */

import type { EnhancedContext } from "../_core/context-enhanced";
import type { VerificationStatus } from "../../shared/business-types";
import { VERIFICATION_STATUSES, PERMISSIONS } from "../../shared/business-types";
import { getVerificationRepository } from "../repositories/verification.repository.impl";
import { getPermissionService } from "./permission.service";
import { getOwnershipService } from "./ownership.service";
import { getAuditService } from "./audit.service";

/**
 * Verification Request Service
 * Enforces RBAC for all verification operations
 */
export class VerificationRequestService {
  private verificationRepository = getVerificationRepository();
  private permissionService = getPermissionService();
  private ownershipService = getOwnershipService();
  private auditService = getAuditService();

  /**
   * Create a new verification request
   * Only business owners can create verification requests
   */
  async createVerificationRequest(
    ctx: EnhancedContext,
    businessId: string,
    verificationData: {
      businessName: string;
      businessType: string;
      registrationNumber: string;
      taxId: string;
      businessAddress: string;
    }
  ) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Check business ownership
    await this.ownershipService.assertBusinessOwner(ctx, businessId);

    // Check permission
    await this.permissionService.assertPermission(
      ctx,
      PERMISSIONS.SUBMIT_VERIFICATION,
      businessId
    );

    // Create verification request
    const verification = await this.verificationRepository.createVerification(
      businessId,
      ctx.user.id,
      verificationData
    );

    // Log audit event
    await this.auditService.logVerificationSubmitted(ctx, verification.id, businessId);

    return verification;
  }

  /**
   * Submit verification for review
   * Only business owners can submit their own verification
   */
  async submitVerification(ctx: EnhancedContext, verificationId: string) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Get verification
    const verification = await this.verificationRepository.getVerification(verificationId);
    if (!verification) {
      throw new Error("Verification not found");
    }

    // Check business ownership
    await this.ownershipService.assertBusinessOwner(ctx, verification.businessId);

    // Check permission
    await this.permissionService.assertPermission(
      ctx,
      PERMISSIONS.SUBMIT_VERIFICATION,
      verification.businessId
    );

    // Check status transition validity
    if (verification.status !== VERIFICATION_STATUSES.DRAFT) {
      throw new Error(
        `Cannot submit verification in ${verification.status} status`
      );
    }

    // Submit verification
    const updated = await this.verificationRepository.submitVerification(verificationId);

    // Record status transition
    await this.verificationRepository.recordStatusTransition(
      verificationId,
      VERIFICATION_STATUSES.DRAFT,
      VERIFICATION_STATUSES.SUBMITTED,
      ctx.user.id,
      "Submitted for review"
    );

    // Log audit event
    await this.auditService.logVerificationSubmitted(ctx, verificationId, verification.businessId);

    return updated;
  }

  /**
   * Approve verification
   * Only admins can approve verifications
   */
  async approveVerification(ctx: EnhancedContext, verificationId: string) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Check admin permission
    await this.permissionService.assertPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    // Get verification
    const verification = await this.verificationRepository.getVerification(verificationId);
    if (!verification) {
      throw new Error("Verification not found");
    }

    // Check status transition validity
    if (verification.status !== VERIFICATION_STATUSES.SUBMITTED) {
      throw new Error(
        `Cannot approve verification in ${verification.status} status`
      );
    }

    // Approve verification
    const updated = await this.verificationRepository.approveVerification(
      verificationId,
      ctx.user.id
    );

    // Record status transition
    await this.verificationRepository.recordStatusTransition(
      verificationId,
      VERIFICATION_STATUSES.SUBMITTED,
      VERIFICATION_STATUSES.APPROVED,
      ctx.user.id,
      "Approved by admin"
    );

    // Log audit event
    await this.auditService.logVerificationApproved(
      ctx,
      verificationId,
      verification.businessId
    );

    return updated;
  }

  /**
   * Reject verification
   * Only admins can reject verifications
   */
  async rejectVerification(
    ctx: EnhancedContext,
    verificationId: string,
    reason: string
  ) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Check admin permission
    await this.permissionService.assertPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    // Get verification
    const verification = await this.verificationRepository.getVerification(verificationId);
    if (!verification) {
      throw new Error("Verification not found");
    }

    // Check status transition validity
    if (verification.status !== VERIFICATION_STATUSES.SUBMITTED) {
      throw new Error(
        `Cannot reject verification in ${verification.status} status`
      );
    }

    // Reject verification
    const updated = await this.verificationRepository.rejectVerification(
      verificationId,
      ctx.user.id,
      reason
    );

    // Record status transition
    await this.verificationRepository.recordStatusTransition(
      verificationId,
      VERIFICATION_STATUSES.SUBMITTED,
      VERIFICATION_STATUSES.REJECTED,
      ctx.user.id,
      reason
    );

    // Log audit event
    await this.auditService.logVerificationRejected(
      ctx,
      verificationId,
      verification.businessId,
      reason
    );

    return updated;
  }

  /**
   * Get verification request
   * Business owners can view their own, admins can view all
   */
  async getVerification(ctx: EnhancedContext, verificationId: string) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Get verification
    const verification = await this.verificationRepository.getVerification(verificationId);
    if (!verification) {
      throw new Error("Verification not found");
    }

    // Check access: owner or admin
    const isOwner = verification.businessOwnerId === ctx.user.id;
    const isAdmin = await this.permissionService.checkPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    if (!isOwner && !isAdmin.allowed) {
      throw new Error("Not authorized to view this verification");
    }

    return verification;
  }

  /**
   * Get business verification
   * Business owners can view their own, admins can view all
   */
  async getBusinessVerification(ctx: EnhancedContext, businessId: string) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Check access: owner or admin
    const isOwner = await this.ownershipService.isBusinessOwner(ctx, businessId);
    const isAdmin = await this.permissionService.checkPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    if (!isOwner.isOwner && !isAdmin.allowed) {
      throw new Error("Not authorized to view this verification");
    }

    // Get verification
    const verification = await this.verificationRepository.getBusinessVerification(businessId);
    return verification;
  }

  /**
   * Get pending verifications for review
   * Only admins can view pending verifications
   */
  async getPendingVerifications(
    ctx: EnhancedContext,
    limit: number = 10,
    offset: number = 0
  ) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Check admin permission
    await this.permissionService.assertPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    // Get pending verifications
    return this.verificationRepository.getPendingVerifications(limit, offset);
  }

  /**
   * Get verification statistics
   * Only admins can view statistics
   */
  async getVerificationStats(ctx: EnhancedContext) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Check admin permission
    await this.permissionService.assertPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    // Get statistics
    return this.verificationRepository.getVerificationStats();
  }
}

/**
 * Singleton instance
 */
let verificationRequestService: VerificationRequestService | null = null;

/**
 * Get or create verification request service instance
 */
export function getVerificationRequestService(): VerificationRequestService {
  if (!verificationRequestService) {
    verificationRequestService = new VerificationRequestService();
  }
  return verificationRequestService;
}
