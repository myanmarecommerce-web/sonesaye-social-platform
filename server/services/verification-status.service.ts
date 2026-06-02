/**
 * Verification Status Management Service
 * Manages verification status transitions and validation
 * Enforces valid status transitions
 */

import type { VerificationStatus } from "../../shared/business-types";
import { VERIFICATION_STATUSES } from "../../shared/business-types";

/**
 * Valid status transitions
 */
const VALID_TRANSITIONS: Record<VerificationStatus, VerificationStatus[]> = {
  [VERIFICATION_STATUSES.DRAFT]: [VERIFICATION_STATUSES.SUBMITTED],
  [VERIFICATION_STATUSES.SUBMITTED]: [
    VERIFICATION_STATUSES.PENDING_REVIEW,
    VERIFICATION_STATUSES.REJECTED,
  ],
  [VERIFICATION_STATUSES.PENDING_REVIEW]: [
    VERIFICATION_STATUSES.APPROVED,
    VERIFICATION_STATUSES.REJECTED,
    VERIFICATION_STATUSES.SUSPENDED,
  ],
  [VERIFICATION_STATUSES.APPROVED]: [VERIFICATION_STATUSES.SUSPENDED],
  [VERIFICATION_STATUSES.REJECTED]: [VERIFICATION_STATUSES.SUBMITTED],
  [VERIFICATION_STATUSES.SUSPENDED]: [
    VERIFICATION_STATUSES.APPROVED,
    VERIFICATION_STATUSES.REJECTED,
  ],
};

/**
 * Status descriptions
 */
const STATUS_DESCRIPTIONS: Record<VerificationStatus, string> = {
  [VERIFICATION_STATUSES.DRAFT]: "Verification is being prepared",
  [VERIFICATION_STATUSES.SUBMITTED]: "Verification has been submitted for review",
  [VERIFICATION_STATUSES.PENDING_REVIEW]: "Verification is under review",
  [VERIFICATION_STATUSES.APPROVED]: "Verification has been approved",
  [VERIFICATION_STATUSES.REJECTED]: "Verification has been rejected",
  [VERIFICATION_STATUSES.SUSPENDED]: "Verification has been suspended",
};

/**
 * Verification Status Management Service
 * Manages status transitions and validation
 */
export class VerificationStatusService {
  /**
   * Check if a status transition is valid
   */
  isValidTransition(fromStatus: VerificationStatus, toStatus: VerificationStatus): boolean {
    const allowedTransitions = VALID_TRANSITIONS[fromStatus] || [];
    return allowedTransitions.includes(toStatus);
  }

  /**
   * Get allowed next statuses
   */
  getAllowedNextStatuses(currentStatus: VerificationStatus): VerificationStatus[] {
    return VALID_TRANSITIONS[currentStatus] || [];
  }

  /**
   * Get status description
   */
  getStatusDescription(status: VerificationStatus): string {
    return STATUS_DESCRIPTIONS[status] || "Unknown status";
  }

  /**
   * Check if status is terminal (no further transitions possible)
   */
  isTerminalStatus(status: VerificationStatus): boolean {
    const allowedTransitions = VALID_TRANSITIONS[status] || [];
    return allowedTransitions.length === 0;
  }

  /**
   * Check if status is final (verification process complete)
   */
  isFinalStatus(status: VerificationStatus): boolean {
    return (
      status === VERIFICATION_STATUSES.APPROVED ||
      status === VERIFICATION_STATUSES.REJECTED
    );
  }

  /**
   * Check if status is pending review
   */
  isPendingReview(status: VerificationStatus): boolean {
    return (
      status === VERIFICATION_STATUSES.SUBMITTED ||
      status === VERIFICATION_STATUSES.PENDING_REVIEW
    );
  }

  /**
   * Check if status is active/approved
   */
  isActive(status: VerificationStatus): boolean {
    return status === VERIFICATION_STATUSES.APPROVED;
  }

  /**
   * Check if status is inactive
   */
  isInactive(status: VerificationStatus): boolean {
    return (
      status === VERIFICATION_STATUSES.REJECTED ||
      status === VERIFICATION_STATUSES.SUSPENDED
    );
  }

  /**
   * Get all possible statuses
   */
  getAllStatuses(): VerificationStatus[] {
    return Object.values(VERIFICATION_STATUSES);
  }

  /**
   * Get status category
   */
  getStatusCategory(status: VerificationStatus): "draft" | "pending" | "final" | "suspended" {
    switch (status) {
      case VERIFICATION_STATUSES.DRAFT:
        return "draft";
      case VERIFICATION_STATUSES.SUBMITTED:
      case VERIFICATION_STATUSES.PENDING_REVIEW:
        return "pending";
      case VERIFICATION_STATUSES.APPROVED:
      case VERIFICATION_STATUSES.REJECTED:
        return "final";
      case VERIFICATION_STATUSES.SUSPENDED:
        return "suspended";
      default:
        return "draft";
    }
  }
}

/**
 * Singleton instance
 */
let verificationStatusService: VerificationStatusService | null = null;

/**
 * Get or create verification status service instance
 */
export function getVerificationStatusService(): VerificationStatusService {
  if (!verificationStatusService) {
    verificationStatusService = new VerificationStatusService();
  }
  return verificationStatusService;
}

/**
 * Helper to check if transition is valid
 */
export function isValidTransition(
  fromStatus: VerificationStatus,
  toStatus: VerificationStatus
): boolean {
  const service = getVerificationStatusService();
  return service.isValidTransition(fromStatus, toStatus);
}

/**
 * Helper to get allowed next statuses
 */
export function getAllowedNextStatuses(currentStatus: VerificationStatus): VerificationStatus[] {
  const service = getVerificationStatusService();
  return service.getAllowedNextStatuses(currentStatus);
}
