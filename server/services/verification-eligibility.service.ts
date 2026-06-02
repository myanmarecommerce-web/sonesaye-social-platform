/**
 * Verification Eligibility Service
 * Validates business eligibility for verification
 * Enforces eligibility requirements and constraints
 */

import type { EnhancedContext } from "../_core/context-enhanced";
import { getVerificationRepository } from "../repositories/verification.repository.impl";
import { getOwnershipService } from "./ownership.service";

/**
 * Eligibility check result
 */
export interface EligibilityCheckResult {
  isEligible: boolean;
  reasons: string[];
  warnings: string[];
}

/**
 * Verification Eligibility Service
 * Checks business eligibility for verification
 */
export class VerificationEligibilityService {
  private verificationRepository = getVerificationRepository();
  private ownershipService = getOwnershipService();

  /**
   * Check if a business is eligible for verification
   */
  async checkEligibility(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<EligibilityCheckResult> {
    const reasons: string[] = [];
    const warnings: string[] = [];

    if (!ctx.user) {
      reasons.push("User not authenticated");
      return { isEligible: false, reasons, warnings };
    }

    // Check business ownership
    const isOwner = await this.ownershipService.isBusinessOwner(ctx, businessId);
    if (!isOwner.isOwner) {
      reasons.push("User is not the business owner");
    }

    // Check if business already has a verification
    const existingVerification = await this.verificationRepository.getBusinessVerification(
      businessId
    );
    if (existingVerification) {
      if (existingVerification.status === "approved") {
        reasons.push("Business already has an approved verification");
      } else if (existingVerification.status === "submitted" || existingVerification.status === "pending_review") {
        warnings.push("Business already has a pending verification");
      }
    }

    // TODO: Add more eligibility checks
    // - Business age (minimum days in system)
    // - Business profile completeness
    // - Account standing (no violations)
    // - Payment method on file
    // - etc.

    return {
      isEligible: reasons.length === 0,
      reasons,
      warnings,
    };
  }

  /**
   * Check if a business can submit verification
   */
  async canSubmitVerification(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<boolean> {
    const eligibility = await this.checkEligibility(ctx, businessId);
    return eligibility.isEligible;
  }

  /**
   * Get eligibility requirements
   */
  getRequirements(): {
    name: string;
    description: string;
    required: boolean;
  }[] {
    return [
      {
        name: "Business Ownership",
        description: "You must be the owner of the business",
        required: true,
      },
      {
        name: "No Active Verification",
        description: "Business must not have an active or pending verification",
        required: true,
      },
      {
        name: "Complete Profile",
        description: "Business profile must be complete",
        required: true,
      },
      {
        name: "Account Standing",
        description: "Account must be in good standing",
        required: true,
      },
      {
        name: "Valid Documents",
        description: "All required KYC documents must be valid",
        required: true,
      },
    ];
  }

  /**
   * Get minimum business age in days
   */
  getMinimumBusinessAge(): number {
    return 30; // 30 days
  }

  /**
   * Get maximum verification attempts
   */
  getMaximumVerificationAttempts(): number {
    return 3; // Maximum 3 attempts
  }

  /**
   * Check if business can resubmit after rejection
   */
  async canResubmitAfterRejection(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<{
    canResubmit: boolean;
    reason?: string;
    daysUntilResubmit?: number;
  }> {
    if (!ctx.user) {
      return { canResubmit: false, reason: "User not authenticated" };
    }

    // Check business ownership
    const isOwner = await this.ownershipService.isBusinessOwner(ctx, businessId);
    if (!isOwner.isOwner) {
      return { canResubmit: false, reason: "User is not the business owner" };
    }

    // Get current verification
    const verification = await this.verificationRepository.getBusinessVerification(businessId);
    if (!verification) {
      return { canResubmit: false, reason: "No verification found" };
    }

    if (verification.status !== "rejected") {
      return { canResubmit: false, reason: "Verification is not in rejected status" };
    }

    // TODO: Check resubmission cooldown period
    // For now, allow immediate resubmission
    return { canResubmit: true };
  }

  /**
   * Get verification readiness score (0-100)
   */
  async getReadinessScore(
    ctx: EnhancedContext,
    businessId: string
  ): Promise<number> {
    let score = 0;

    if (!ctx.user) {
      return score;
    }

    // Check business ownership (25 points)
    const isOwner = await this.ownershipService.isBusinessOwner(ctx, businessId);
    if (isOwner.isOwner) {
      score += 25;
    }

    // Check no active verification (25 points)
    const verification = await this.verificationRepository.getBusinessVerification(businessId);
    if (!verification || verification.status === "rejected" || verification.status === "draft") {
      score += 25;
    }

    // TODO: Add more scoring criteria
    // - Profile completeness (15 points)
    // - Account standing (15 points)
    // - Document readiness (20 points)

    return Math.min(score, 100);
  }
}

/**
 * Singleton instance
 */
let verificationEligibilityService: VerificationEligibilityService | null = null;

/**
 * Get or create verification eligibility service instance
 */
export function getVerificationEligibilityService(): VerificationEligibilityService {
  if (!verificationEligibilityService) {
    verificationEligibilityService = new VerificationEligibilityService();
  }
  return verificationEligibilityService;
}

/**
 * Helper to check eligibility
 */
export async function checkVerificationEligibility(
  ctx: EnhancedContext,
  businessId: string
): Promise<EligibilityCheckResult> {
  const service = getVerificationEligibilityService();
  return service.checkEligibility(ctx, businessId);
}
