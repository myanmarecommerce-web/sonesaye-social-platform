/**
 * KYC Document Service
 * Manages Know-Your-Customer document uploads and verification
 * Enforces document requirements and validation
 */

import type { EnhancedContext } from "../_core/context-enhanced";
import { PERMISSIONS, AUDIT_ACTIONS } from "../../shared/business-types";
import { getVerificationRepository } from "../repositories/verification.repository.impl";
import { getPermissionService } from "./permission.service";
import { getOwnershipService } from "./ownership.service";
import { getAuditService } from "./audit.service";

/**
 * Required KYC document types
 */
export const REQUIRED_KYC_DOCUMENTS = [
  "business_license",
  "tax_certificate",
  "business_registration",
  "owner_identification",
];

/**
 * KYC Document Service
 * Manages document uploads and verification
 */
export class KYCDocumentService {
  private verificationRepository = getVerificationRepository();
  private permissionService = getPermissionService();
  private ownershipService = getOwnershipService();
  private auditService = getAuditService();

  /**
   * Upload a KYC document
   * Business owners can upload documents for their verification
   */
  async uploadDocument(
    ctx: EnhancedContext,
    verificationId: string,
    documentType: string,
    documentUrl: string,
    fileName: string
  ) {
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

    // Validate document type
    if (!REQUIRED_KYC_DOCUMENTS.includes(documentType)) {
      throw new Error(`Invalid document type: ${documentType}`);
    }

    // Add document
    const document = await this.verificationRepository.addDocument(
      verificationId,
      documentType,
      documentUrl,
      fileName
    );

    // Log audit event
    await this.auditService.logEvent(
      ctx,
      AUDIT_ACTIONS.DOCUMENT_UPLOADED,
      "kyc_document",
      document.id,
      {
        verificationId,
        documentType,
        fileName,
      }
    );

    return document;
  }

  /**
   * Get documents for a verification
   * Business owners can view their own, admins can view all
   */
  async getVerificationDocuments(ctx: EnhancedContext, verificationId: string) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Get verification
    const verification = await this.verificationRepository.getVerification(verificationId);
    if (!verification) {
      throw new Error("Verification not found");
    }

    // Check access: owner or admin
    const isOwner = verification.userId === ctx.user.id;
    const isAdmin = await this.permissionService.checkPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    if (!isOwner && !isAdmin.allowed) {
      throw new Error("Not authorized to view these documents");
    }

    // Get documents
    return this.verificationRepository.getVerificationDocuments(verificationId);
  }

  /**
   * Verify a document
   * Only admins can verify documents
   */
  async verifyDocument(ctx: EnhancedContext, documentId: string) {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    // Check admin permission
    await this.permissionService.assertPermission(
      ctx,
      PERMISSIONS.APPROVE_VERIFICATION
    );

    // Verify document
    const document = await this.verificationRepository.verifyDocument(documentId, ctx.user.id);

    // Log audit event
    await this.auditService.logEvent(
      ctx,
      AUDIT_ACTIONS.DOCUMENT_VERIFIED,
      "kyc_document",
      documentId,
      {
        verificationId: document.verificationRequestId,
        documentType: document.documentType,
      }
    );

    return document;
  }

  /**
   * Check if all required documents are uploaded
   */
  async hasAllRequiredDocuments(verificationId: string): Promise<boolean> {
    const documents = await this.verificationRepository.getVerificationDocuments(verificationId);
    const uploadedTypes = new Set(documents.map((d) => d.documentType));

    return REQUIRED_KYC_DOCUMENTS.every((type) => uploadedTypes.has(type));
  }

  /**
   * Get missing required documents
   */
  async getMissingDocuments(verificationId: string): Promise<string[]> {
    const documents = await this.verificationRepository.getVerificationDocuments(verificationId);
    const uploadedTypes = new Set(documents.map((d) => d.documentType));

    return REQUIRED_KYC_DOCUMENTS.filter((type) => !uploadedTypes.has(type));
  }

  /**
   * Check if all documents are verified
   */
  async areAllDocumentsVerified(verificationId: string): Promise<boolean> {
    const documents = await this.verificationRepository.getVerificationDocuments(verificationId);

    if (documents.length === 0) {
      return false;
    }

    return documents.every((d) => d.verifiedAt !== null);
  }

  /**
   * Get verification readiness
   */
  async getVerificationReadiness(verificationId: string): Promise<{
    isReady: boolean;
    totalDocuments: number;
    uploadedDocuments: number;
    verifiedDocuments: number;
    missingDocuments: string[];
  }> {
    const documents = await this.verificationRepository.getVerificationDocuments(verificationId);
    const missingDocuments = await this.getMissingDocuments(verificationId);

    const uploadedCount = documents.length;
    const verifiedCount = documents.filter((d) => d.verifiedAt !== null).length;

    return {
      isReady: missingDocuments.length === 0 && verifiedCount === uploadedCount,
      totalDocuments: REQUIRED_KYC_DOCUMENTS.length,
      uploadedDocuments: uploadedCount,
      verifiedDocuments: verifiedCount,
      missingDocuments,
    };
  }
}

/**
 * Singleton instance
 */
let kycDocumentService: KYCDocumentService | null = null;

/**
 * Get or create KYC document service instance
 */
export function getKYCDocumentService(): KYCDocumentService {
  if (!kycDocumentService) {
    kycDocumentService = new KYCDocumentService();
  }
  return kycDocumentService;
}
