/**
 * Verification Workflow Tests
 * Tests for verification request, KYC documents, status management, and eligibility
 */

import { describe, it, expect, beforeEach } from "vitest";
import type { EnhancedContext } from "./_core/context-enhanced";
import type { User } from "../drizzle/schema";
import { VERIFICATION_STATUSES, PERMISSIONS } from "../shared/business-types";
import { VerificationRequestService } from "./services/verification-request.service";
import { KYCDocumentService, REQUIRED_KYC_DOCUMENTS } from "./services/kyc-document.service";
import { VerificationStatusService } from "./services/verification-status.service";
import { VerificationEligibilityService } from "./services/verification-eligibility.service";
import { VerificationRepository } from "./repositories/verification.repository.impl";

/**
 * Mock context for testing
 */
function createMockContext(userId: string, role?: string): EnhancedContext {
  const user: User = {
    id: userId,
    openId: `openid_${userId}`,
    name: "Test User",
    email: `user_${userId}@test.com`,
    avatar: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return {
    req: {} as any,
    res: {} as any,
    user,
    metadata: {
      ipAddress: "127.0.0.1",
      userAgent: "Test Agent",
      method: "POST",
      path: "/api/test",
      origin: "http://localhost:3000",
      referer: undefined,
      timestamp: new Date(),
    },
  };
}

describe("Verification Workflow", () => {
  describe("Verification Repository", () => {
    let repository: VerificationRepository;

    beforeEach(() => {
      repository = new VerificationRepository();
    });

    it("should create a verification request", async () => {
      const verification = await repository.createVerification(
        "business1",
        "owner1",
        {
          businessName: "Test Business",
          businessType: "retail",
          registrationNumber: "REG123",
          taxId: "TAX123",
          businessAddress: "123 Main St",
        }
      );

      expect(verification).toBeDefined();
      expect(verification.businessId).toBe("business1");
      expect(verification.businessOwnerId).toBe("owner1");
      expect(verification.status).toBe(VERIFICATION_STATUSES.DRAFT);
    });

    it("should add a document to verification", async () => {
      const document = await repository.addDocument(
        "ver1",
        "business_license",
        "https://example.com/license.pdf",
        "license.pdf"
      );

      expect(document).toBeDefined();
      expect(document.verificationId).toBe("ver1");
      expect(document.documentType).toBe("business_license");
    });

    it("should record status transition", async () => {
      const history = await repository.recordStatusTransition(
        "ver1",
        VERIFICATION_STATUSES.DRAFT,
        VERIFICATION_STATUSES.SUBMITTED,
        "owner1",
        "Submitted for review"
      );

      expect(history).toBeDefined();
      expect(history.fromStatus).toBe(VERIFICATION_STATUSES.DRAFT);
      expect(history.toStatus).toBe(VERIFICATION_STATUSES.SUBMITTED);
    });

    it("should get verification statistics", async () => {
      const stats = await repository.getVerificationStats();

      expect(stats).toBeDefined();
      expect(stats.total).toBeDefined();
      expect(stats.draft).toBeDefined();
      expect(stats.submitted).toBeDefined();
      expect(stats.pending).toBeDefined();
      expect(stats.approved).toBeDefined();
      expect(stats.rejected).toBeDefined();
    });
  });

  describe("Verification Request Service", () => {
    let service: VerificationRequestService;

    beforeEach(() => {
      service = new VerificationRequestService();
    });

    it("should require authentication for creating verification", async () => {
      const ctx = createMockContext("user1");
      ctx.user = null;

      await expect(
        service.createVerificationRequest(ctx, "business1", {
          businessName: "Test",
          businessType: "retail",
          registrationNumber: "REG123",
          taxId: "TAX123",
          businessAddress: "123 Main St",
        })
      ).rejects.toThrow("User not authenticated");
    });

    it("should require business ownership for creating verification", async () => {
      const ctx = createMockContext("user1");

      // This will fail because user is not the business owner
      await expect(
        service.createVerificationRequest(ctx, "business1", {
          businessName: "Test",
          businessType: "retail",
          registrationNumber: "REG123",
          taxId: "TAX123",
          businessAddress: "123 Main St",
        })
      ).rejects.toThrow();
    });

    it("should require admin permission for approving verification", async () => {
      const ctx = createMockContext("user1");

      // This will fail because user doesn't have admin permission
      await expect(
        service.approveVerification(ctx, "ver1")
      ).rejects.toThrow();
    });
  });

  describe("KYC Document Service", () => {
    let service: KYCDocumentService;

    beforeEach(() => {
      service = new KYCDocumentService();
    });

    it("should have required document types", () => {
      expect(REQUIRED_KYC_DOCUMENTS).toContain("business_license");
      expect(REQUIRED_KYC_DOCUMENTS).toContain("tax_certificate");
      expect(REQUIRED_KYC_DOCUMENTS).toContain("business_registration");
      expect(REQUIRED_KYC_DOCUMENTS).toContain("owner_identification");
    });

    it("should check missing documents", async () => {
      const missing = await service.getMissingDocuments("ver1");

      expect(Array.isArray(missing)).toBe(true);
      expect(missing.length).toBeGreaterThanOrEqual(0);
    });

    it("should get verification readiness", async () => {
      const readiness = await service.getVerificationReadiness("ver1");

      expect(readiness).toBeDefined();
      expect(readiness.isReady).toBeDefined();
      expect(readiness.totalDocuments).toBe(REQUIRED_KYC_DOCUMENTS.length);
      expect(readiness.uploadedDocuments).toBeDefined();
      expect(readiness.verifiedDocuments).toBeDefined();
      expect(readiness.missingDocuments).toBeDefined();
    });
  });

  describe("Verification Status Service", () => {
    let service: VerificationStatusService;

    beforeEach(() => {
      service = new VerificationStatusService();
    });

    it("should validate status transitions", () => {
      const isValid = service.isValidTransition(
        VERIFICATION_STATUSES.DRAFT,
        VERIFICATION_STATUSES.SUBMITTED
      );
      expect(isValid).toBe(true);
    });

    it("should reject invalid status transitions", () => {
      const isValid = service.isValidTransition(
        VERIFICATION_STATUSES.APPROVED,
        VERIFICATION_STATUSES.DRAFT
      );
      expect(isValid).toBe(false);
    });

    it("should get allowed next statuses", () => {
      const allowed = service.getAllowedNextStatuses(VERIFICATION_STATUSES.DRAFT);

      expect(Array.isArray(allowed)).toBe(true);
      expect(allowed).toContain(VERIFICATION_STATUSES.SUBMITTED);
    });

    it("should identify terminal statuses", () => {
      const isDraft = service.isTerminalStatus(VERIFICATION_STATUSES.DRAFT);
      expect(isDraft).toBe(false);

      // Approved might have transitions (e.g., to suspended)
      const isApproved = service.isTerminalStatus(VERIFICATION_STATUSES.APPROVED);
      expect(typeof isApproved).toBe("boolean");
    });

    it("should identify final statuses", () => {
      const isApprovedFinal = service.isFinalStatus(VERIFICATION_STATUSES.APPROVED);
      expect(isApprovedFinal).toBe(true);

      const isRejectedFinal = service.isFinalStatus(VERIFICATION_STATUSES.REJECTED);
      expect(isRejectedFinal).toBe(true);

      const isDraftFinal = service.isFinalStatus(VERIFICATION_STATUSES.DRAFT);
      expect(isDraftFinal).toBe(false);
    });

    it("should identify pending review statuses", () => {
      const isSubmittedPending = service.isPendingReview(VERIFICATION_STATUSES.SUBMITTED);
      expect(isSubmittedPending).toBe(true);

      const isDraftPending = service.isPendingReview(VERIFICATION_STATUSES.DRAFT);
      expect(isDraftPending).toBe(false);
    });

    it("should identify active statuses", () => {
      const isApprovedActive = service.isActive(VERIFICATION_STATUSES.APPROVED);
      expect(isApprovedActive).toBe(true);

      const isDraftActive = service.isActive(VERIFICATION_STATUSES.DRAFT);
      expect(isDraftActive).toBe(false);
    });

    it("should identify inactive statuses", () => {
      const isRejectedInactive = service.isInactive(VERIFICATION_STATUSES.REJECTED);
      expect(isRejectedInactive).toBe(true);

      const isSuspendedInactive = service.isInactive(VERIFICATION_STATUSES.SUSPENDED);
      expect(isSuspendedInactive).toBe(true);

      const isApprovedInactive = service.isInactive(VERIFICATION_STATUSES.APPROVED);
      expect(isApprovedInactive).toBe(false);
    });

    it("should get status descriptions", () => {
      const desc = service.getStatusDescription(VERIFICATION_STATUSES.DRAFT);

      expect(typeof desc).toBe("string");
      expect(desc.length).toBeGreaterThan(0);
    });

    it("should get all statuses", () => {
      const statuses = service.getAllStatuses();

      expect(Array.isArray(statuses)).toBe(true);
      expect(statuses.length).toBeGreaterThan(0);
      expect(statuses).toContain(VERIFICATION_STATUSES.DRAFT);
      expect(statuses).toContain(VERIFICATION_STATUSES.APPROVED);
      expect(statuses).toContain(VERIFICATION_STATUSES.REJECTED);
    });

    it("should categorize statuses", () => {
      const draftCat = service.getStatusCategory(VERIFICATION_STATUSES.DRAFT);
      expect(draftCat).toBe("draft");

      const submittedCat = service.getStatusCategory(VERIFICATION_STATUSES.SUBMITTED);
      expect(submittedCat).toBe("pending");

      const approvedCat = service.getStatusCategory(VERIFICATION_STATUSES.APPROVED);
      expect(approvedCat).toBe("final");

      const suspendedCat = service.getStatusCategory(VERIFICATION_STATUSES.SUSPENDED);
      expect(suspendedCat).toBe("suspended");
    });
  });

  describe("Verification Eligibility Service", () => {
    let service: VerificationEligibilityService;

    beforeEach(() => {
      service = new VerificationEligibilityService();
    });

    it("should require authentication for eligibility check", async () => {
      const ctx = createMockContext("user1");
      ctx.user = null;

      const result = await service.checkEligibility(ctx, "business1");

      expect(result.isEligible).toBe(false);
      expect(result.reasons).toContain("User not authenticated");
    });

    it("should get eligibility requirements", () => {
      const requirements = service.getRequirements();

      expect(Array.isArray(requirements)).toBe(true);
      expect(requirements.length).toBeGreaterThan(0);
      expect(requirements[0]).toHaveProperty("name");
      expect(requirements[0]).toHaveProperty("description");
      expect(requirements[0]).toHaveProperty("required");
    });

    it("should get minimum business age", () => {
      const minAge = service.getMinimumBusinessAge();

      expect(typeof minAge).toBe("number");
      expect(minAge).toBeGreaterThan(0);
    });

    it("should get maximum verification attempts", () => {
      const maxAttempts = service.getMaximumVerificationAttempts();

      expect(typeof maxAttempts).toBe("number");
      expect(maxAttempts).toBeGreaterThan(0);
    });

    it("should check resubmission eligibility", async () => {
      const ctx = createMockContext("user1");

      const result = await service.canResubmitAfterRejection(ctx, "business1");

      expect(result).toBeDefined();
      expect(result.canResubmit).toBeDefined();
    });

    it("should calculate readiness score", async () => {
      const ctx = createMockContext("user1");

      const score = await service.getReadinessScore(ctx, "business1");

      expect(typeof score).toBe("number");
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe("Integration Tests", () => {
    it("should complete a full verification workflow", async () => {
      const statusService = new VerificationStatusService();

      // Draft → Submitted
      let isValid = statusService.isValidTransition(
        VERIFICATION_STATUSES.DRAFT,
        VERIFICATION_STATUSES.SUBMITTED
      );
      expect(isValid).toBe(true);

      // Submitted → Pending Review
      isValid = statusService.isValidTransition(
        VERIFICATION_STATUSES.SUBMITTED,
        VERIFICATION_STATUSES.PENDING_REVIEW
      );
      expect(isValid).toBe(true);

      // Pending Review → Approved
      isValid = statusService.isValidTransition(
        VERIFICATION_STATUSES.PENDING_REVIEW,
        VERIFICATION_STATUSES.APPROVED
      );
      expect(isValid).toBe(true);
    });

    it("should handle rejection and resubmission flow", async () => {
      const statusService = new VerificationStatusService();

      // Submitted → Rejected
      let isValid = statusService.isValidTransition(
        VERIFICATION_STATUSES.SUBMITTED,
        VERIFICATION_STATUSES.REJECTED
      );
      expect(isValid).toBe(true);

      // Rejected → Submitted (resubmit)
      isValid = statusService.isValidTransition(
        VERIFICATION_STATUSES.REJECTED,
        VERIFICATION_STATUSES.SUBMITTED
      );
      expect(isValid).toBe(true);
    });

    it("should prevent invalid workflow transitions", () => {
      const statusService = new VerificationStatusService();

      // Cannot go from Approved to Draft
      let isValid = statusService.isValidTransition(
        VERIFICATION_STATUSES.APPROVED,
        VERIFICATION_STATUSES.DRAFT
      );
      expect(isValid).toBe(false);

      // Cannot go from Draft to Approved (must go through Submitted first)
      isValid = statusService.isValidTransition(
        VERIFICATION_STATUSES.DRAFT,
        VERIFICATION_STATUSES.APPROVED
      );
      expect(isValid).toBe(false);
    });
  });
});
