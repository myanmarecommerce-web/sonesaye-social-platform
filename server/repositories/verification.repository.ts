/**
 * Verification Repository
 * Defines the interface for verification operations
 * Implementations will handle persistence to database
 */

import {
  type VerificationRequest,
  type VerificationDocument,
  type VerificationStatusType,
  VerificationStatus,
} from "../../shared/business-types";

/**
 * Verification Repository Interface
 * Defines all verification-related operations
 */
export interface IVerificationRepository {
  // Verification Request operations
  createRequest(data: CreateVerificationRequest): Promise<VerificationRequest>;
  getRequestById(id: string): Promise<VerificationRequest | undefined>;
  getRequestsByBusiness(businessId: string): Promise<VerificationRequest[]>;
  getRequestsByUser(userId: string): Promise<VerificationRequest[]>;
  getRequestsByStatus(status: VerificationStatusType): Promise<VerificationRequest[]>;
  updateRequestStatus(
    id: string,
    status: VerificationStatusType,
    reviewedBy?: string,
    rejectionReason?: string
  ): Promise<VerificationRequest>;

  // Verification Document operations
  createDocument(data: CreateVerificationDocument): Promise<VerificationDocument>;
  getDocumentById(id: string): Promise<VerificationDocument | undefined>;
  getDocumentsByRequest(requestId: string): Promise<VerificationDocument[]>;
  updateDocumentStatus(
    id: string,
    status: "pending" | "verified" | "rejected",
    verifiedBy?: string
  ): Promise<VerificationDocument>;

  // Batch operations
  getRequestsForReview(limit?: number, offset?: number): Promise<VerificationRequest[]>;
  countRequestsByStatus(status: VerificationStatusType): Promise<number>;
}

/**
 * Create Verification Request Input
 */
export interface CreateVerificationRequest {
  businessId: string;
  userId: string;
  requestType: string;
}

/**
 * Create Verification Document Input
 */
export interface CreateVerificationDocument {
  verificationRequestId: string;
  documentType: string;
  documentUrl: string;
}

/**
 * Verification Status Transition
 * Defines valid state transitions
 */
export interface VerificationStatusTransition {
  from: VerificationStatusType;
  to: VerificationStatusType;
  allowedRoles?: string[];
  requiresReason?: boolean;
}

/**
 * Valid verification status transitions
 */
export const VALID_STATUS_TRANSITIONS: VerificationStatusTransition[] = [
  // Draft -> Submitted
  { from: VerificationStatus.DRAFT, to: VerificationStatus.SUBMITTED, allowedRoles: ["business_owner", "admin"] },

  // Submitted -> Pending Review
  { from: VerificationStatus.SUBMITTED, to: VerificationStatus.PENDING_REVIEW, allowedRoles: ["admin"] },

  // Pending Review -> Approved
  { from: VerificationStatus.PENDING_REVIEW, to: VerificationStatus.APPROVED, allowedRoles: ["admin"] },

  // Pending Review -> Rejected
  {
    from: VerificationStatus.PENDING_REVIEW,
    to: VerificationStatus.REJECTED,
    allowedRoles: ["admin"],
    requiresReason: true,
  },

  // Rejected -> Draft (resubmit)
  { from: VerificationStatus.REJECTED, to: VerificationStatus.DRAFT, allowedRoles: ["business_owner"] },

  // Approved -> Suspended
  { from: VerificationStatus.APPROVED, to: VerificationStatus.SUSPENDED, allowedRoles: ["admin"], requiresReason: true },

  // Suspended -> Approved (reinstate)
  { from: VerificationStatus.SUSPENDED, to: VerificationStatus.APPROVED, allowedRoles: ["admin"] },
];

/**
 * Check if a status transition is valid
 */
export function isValidStatusTransition(
  from: VerificationStatusType,
  to: VerificationStatusType,
  userRole?: string
): boolean {
  const transition = VALID_STATUS_TRANSITIONS.find((t) => t.from === from && t.to === to);

  if (!transition) {
    return false;
  }

  if (transition.allowedRoles && userRole) {
    return transition.allowedRoles.includes(userRole);
  }

  return true;
}

/**
 * Get valid next statuses for a given status
 */
export function getValidNextStatuses(
  currentStatus: VerificationStatusType,
  userRole?: string
): VerificationStatusType[] {
  return VALID_STATUS_TRANSITIONS.filter((t) => {
    if (t.from !== currentStatus) return false;
    if (t.allowedRoles && userRole) {
      return t.allowedRoles.includes(userRole);
    }
    return true;
  }).map((t) => t.to);
}
