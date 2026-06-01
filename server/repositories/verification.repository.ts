/**
 * Verification Repository
 * Defines the interface for verification operations
 * Implementations will handle persistence to database
 */

import type {
  VerificationRequest,
  VerificationDocument,
  VerificationStatusType,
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
  { from: "draft", to: "submitted", allowedRoles: ["business_owner", "admin"] },

  // Submitted -> Pending Review
  { from: "submitted", to: "pending_review", allowedRoles: ["admin"] },

  // Pending Review -> Approved
  { from: "pending_review", to: "approved", allowedRoles: ["admin"] },

  // Pending Review -> Rejected
  {
    from: "pending_review",
    to: "rejected",
    allowedRoles: ["admin"],
    requiresReason: true,
  },

  // Rejected -> Draft (resubmit)
  { from: "rejected", to: "draft", allowedRoles: ["business_owner"] },

  // Approved -> Suspended
  { from: "approved", to: "suspended", allowedRoles: ["admin"], requiresReason: true },

  // Suspended -> Approved (reinstate)
  { from: "suspended", to: "approved", allowedRoles: ["admin"] },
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
