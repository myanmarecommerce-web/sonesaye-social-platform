/**
 * Global Identity Service
 * Core service for digital identity management
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Identity
 */
export interface Identity {
  id: string;
  globalId: string;
  type: string;
  displayName: string;
  email: string;
  verificationStatus: string;
  trustLevel: string;
  isActive: boolean;
  createdAt: number;
}

/**
 * Identity Service
 */
export class IdentityService {
  private static identities = new Map<string, Identity>();
  private static globalIdMap = new Map<string, string>(); // globalId -> id mapping

  /**
   * Create identity
   */
  static async createIdentity(
    type: string,
    displayName: string,
    email: string,
    userId?: string,
    businessId?: string,
    organizationId?: string
  ): Promise<Identity> {
    try {
      // Check if email already exists
      for (const identity of this.identities.values()) {
        if (identity.email === email) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: 'Email already registered',
          });
        }
      }

      const id = uuidv4();
      const globalId = this.generateGlobalId(type);

      const identity: Identity = {
        id,
        globalId,
        type,
        displayName,
        email,
        verificationStatus: 'unverified',
        trustLevel: 'none',
        isActive: true,
        createdAt: Date.now(),
      };

      this.identities.set(id, identity);
      this.globalIdMap.set(globalId, id);

      return identity;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create identity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get identity by ID
   */
  static async getIdentity(identityId: string): Promise<Identity | null> {
    try {
      return this.identities.get(identityId) || null;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get identity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get identity by global ID
   */
  static async getIdentityByGlobalId(globalId: string): Promise<Identity | null> {
    try {
      const id = this.globalIdMap.get(globalId);
      if (!id) return null;
      return this.identities.get(id) || null;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get identity by global ID: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get identity by email
   */
  static async getIdentityByEmail(email: string): Promise<Identity | null> {
    try {
      for (const identity of this.identities.values()) {
        if (identity.email === email) {
          return identity;
        }
      }
      return null;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get identity by email: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update identity
   */
  static async updateIdentity(
    identityId: string,
    updates: Partial<Identity>
  ): Promise<Identity> {
    try {
      const identity = this.identities.get(identityId);
      if (!identity) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Identity not found',
        });
      }

      const updated = { ...identity, ...updates };
      this.identities.set(identityId, updated);

      return updated;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update identity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Verify identity
   */
  static async verifyIdentity(
    identityId: string,
    verificationType: string
  ): Promise<void> {
    try {
      const identity = this.identities.get(identityId);
      if (!identity) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Identity not found',
        });
      }

      // Update verification status
      identity.verificationStatus = 'verified';
      this.identities.set(identityId, identity);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to verify identity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Set trust level
   */
  static async setTrustLevel(identityId: string, trustLevel: string): Promise<void> {
    try {
      const identity = this.identities.get(identityId);
      if (!identity) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Identity not found',
        });
      }

      identity.trustLevel = trustLevel;
      this.identities.set(identityId, identity);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to set trust level: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Deactivate identity
   */
  static async deactivateIdentity(identityId: string): Promise<void> {
    try {
      const identity = this.identities.get(identityId);
      if (!identity) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Identity not found',
        });
      }

      identity.isActive = false;
      this.identities.set(identityId, identity);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to deactivate identity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Generate global ID
   */
  private static generateGlobalId(type: string): string {
    const prefix = type.substring(0, 3).toUpperCase();
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 9);
    return `${prefix}_${timestamp}_${random}`;
  }

  /**
   * Get identities by type
   */
  static async getIdentitiesByType(type: string): Promise<Identity[]> {
    try {
      const results: Identity[] = [];
      for (const identity of this.identities.values()) {
        if (identity.type === type) {
          results.push(identity);
        }
      }
      return results;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get identities by type: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get verified identities
   */
  static async getVerifiedIdentities(): Promise<Identity[]> {
    try {
      const results: Identity[] = [];
      for (const identity of this.identities.values()) {
        if (identity.verificationStatus === 'verified') {
          results.push(identity);
        }
      }
      return results;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get verified identities: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalIdentities: number;
    verifiedCount: number;
    trustedCount: number;
    activeCount: number;
  } {
    let verifiedCount = 0;
    let trustedCount = 0;
    let activeCount = 0;

    for (const identity of this.identities.values()) {
      if (identity.verificationStatus === 'verified') verifiedCount++;
      if (identity.trustLevel !== 'none') trustedCount++;
      if (identity.isActive) activeCount++;
    }

    return {
      totalIdentities: this.identities.size,
      verifiedCount,
      trustedCount,
      activeCount,
    };
  }
}

/**
 * Export singleton instance
 */
export const identityService = IdentityService;
