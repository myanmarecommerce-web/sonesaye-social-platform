/**
 * Data Governance & Privacy Service
 * EPIC 8 Phase 8 - Privacy, Consent & Governance
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Data Classification
 */
export type DataClassification =
  | 'public'
  | 'internal'
  | 'confidential'
  | 'restricted'
  | 'financial'
  | 'identity'
  | 'communication_content'
  | 'location'
  | 'health'
  | 'government';

/**
 * Consent Record
 */
export interface ConsentRecord {
  id: string;
  userId: string;
  consentType: string;
  status: string;
  purpose?: string;
  grantedAt?: Date;
  withdrawnAt?: Date;
  expiresAt?: Date;
}

/**
 * Access Policy
 */
export interface AccessPolicy {
  id: string;
  assetId: string;
  principalType: string;
  principalId: string;
  decision: string;
  conditions?: Record<string, any>;
  expiresAt?: Date;
}

/**
 * Data Governance Service
 */
export class DataGovernanceService {
  private static consentRecords = new Map<string, ConsentRecord>();
  private static accessPolicies = new Map<string, AccessPolicy>();
  private static dataClassifications = new Map<string, DataClassification>();

  private static readonly VALID_CLASSIFICATIONS: DataClassification[] = [
    'public',
    'internal',
    'confidential',
    'restricted',
    'financial',
    'identity',
    'communication_content',
    'location',
    'health',
    'government',
  ];

  /**
   * Grant consent
   */
  static async grantConsent(
    userId: string,
    consentType: string,
    purpose?: string
  ): Promise<ConsentRecord> {
    try {
      const id = uuidv4();
      const now = new Date();

      const record: ConsentRecord = {
        id,
        userId,
        consentType,
        status: 'granted',
        purpose,
        grantedAt: now,
        expiresAt: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000), // 1 year
      };

      this.consentRecords.set(id, record);

      return record;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to grant consent: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Withdraw consent
   */
  static async withdrawConsent(consentId: string): Promise<ConsentRecord> {
    try {
      const record = this.consentRecords.get(consentId);
      if (!record) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Consent record not found',
        });
      }

      record.status = 'withdrawn';
      record.withdrawnAt = new Date();

      return record;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to withdraw consent: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check consent
   */
  static async checkConsent(userId: string, consentType: string): Promise<boolean> {
    try {
      for (const record of this.consentRecords.values()) {
        if (record.userId === userId && record.consentType === consentType && record.status === 'granted') {
          if (record.expiresAt && record.expiresAt > new Date()) {
            return true;
          }
        }
      }

      return false;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to check consent: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create access policy
   */
  static async createAccessPolicy(
    assetId: string,
    principalType: string,
    principalId: string,
    decision: string
  ): Promise<AccessPolicy> {
    try {
      const id = uuidv4();

      const policy: AccessPolicy = {
        id,
        assetId,
        principalType,
        principalId,
        decision,
      };

      this.accessPolicies.set(id, policy);

      return policy;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create access policy: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Evaluate access
   */
  static async evaluateAccess(assetId: string, principalId: string): Promise<string> {
    try {
      for (const policy of this.accessPolicies.values()) {
        if (policy.assetId === assetId && policy.principalId === principalId) {
          return policy.decision;
        }
      }

      return 'deny';
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to evaluate access: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Classify data
   */
  static async classifyData(assetId: string, classification: DataClassification): Promise<void> {
    try {
      if (!this.VALID_CLASSIFICATIONS.includes(classification)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Invalid classification: ${classification}`,
        });
      }

      this.dataClassifications.set(assetId, classification);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to classify data: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get data classification
   */
  static async getDataClassification(assetId: string): Promise<DataClassification | undefined> {
    try {
      return this.dataClassifications.get(assetId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get data classification: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalConsentRecords: number;
    grantedConsents: number;
    withdrawnConsents: number;
    totalAccessPolicies: number;
    allowPolicies: number;
    denyPolicies: number;
  } {
    let grantedConsents = 0;
    let withdrawnConsents = 0;
    let allowPolicies = 0;
    let denyPolicies = 0;

    for (const record of this.consentRecords.values()) {
      if (record.status === 'granted') {
        grantedConsents++;
      } else if (record.status === 'withdrawn') {
        withdrawnConsents++;
      }
    }

    for (const policy of this.accessPolicies.values()) {
      if (policy.decision === 'allow') {
        allowPolicies++;
      } else if (policy.decision === 'deny') {
        denyPolicies++;
      }
    }

    return {
      totalConsentRecords: this.consentRecords.size,
      grantedConsents,
      withdrawnConsents,
      totalAccessPolicies: this.accessPolicies.size,
      allowPolicies,
      denyPolicies,
    };
  }
}

/**
 * Export singleton instance
 */
export const dataGovernanceService = DataGovernanceService;
