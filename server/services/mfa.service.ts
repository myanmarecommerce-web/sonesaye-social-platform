/**
 * Multi-Factor Authentication Service
 * SPRINT S1 - Security Hardening
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * MFA Method Type
 */
export type MFAMethod = 'totp' | 'sms' | 'email' | 'backup_codes';

/**
 * MFA Challenge
 */
export interface MFAChallenge {
  id: string;
  userId: string;
  method: MFAMethod;
  code: string;
  expiresAt: Date;
  attempts: number;
  maxAttempts: number;
}

/**
 * Multi-Factor Authentication Service
 */
export class MFAService {
  private static challenges = new Map<string, MFAChallenge>();
  private static userMFAMethods = new Map<string, MFAMethod[]>();
  private static backupCodes = new Map<string, string[]>();

  /**
   * Enable MFA for user
   */
  static async enableMFA(userId: string, method: MFAMethod): Promise<{ secret?: string; codes?: string[] }> {
    try {
      const methods = this.userMFAMethods.get(userId) || [];

      if (!methods.includes(method)) {
        methods.push(method);
        this.userMFAMethods.set(userId, methods);
      }

      if (method === 'backup_codes') {
        const codes = this.generateBackupCodes(10);
        this.backupCodes.set(userId, codes);
        return { codes };
      }

      if (method === 'totp') {
        return { secret: this.generateTOTPSecret() };
      }

      return {};
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to enable MFA: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create MFA challenge
   */
  static async createChallenge(userId: string, method: MFAMethod): Promise<MFAChallenge> {
    try {
      const methods = this.userMFAMethods.get(userId) || [];

      if (!methods.includes(method)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'MFA method not enabled for user',
        });
      }

      const id = uuidv4();
      const code = this.generateCode(method);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      const challenge: MFAChallenge = {
        id,
        userId,
        method,
        code,
        expiresAt,
        attempts: 0,
        maxAttempts: 5,
      };

      this.challenges.set(id, challenge);

      return challenge;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create MFA challenge: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Verify MFA code
   */
  static async verifyCode(challengeId: string, code: string): Promise<boolean> {
    try {
      const challenge = this.challenges.get(challengeId);

      if (!challenge) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Challenge not found',
        });
      }

      if (challenge.expiresAt < new Date()) {
        this.challenges.delete(challengeId);
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Challenge expired',
        });
      }

      if (challenge.attempts >= challenge.maxAttempts) {
        this.challenges.delete(challengeId);
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Too many attempts',
        });
      }

      challenge.attempts++;

      if (challenge.code === code) {
        this.challenges.delete(challengeId);
        return true;
      }

      return false;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to verify code: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get user MFA methods
   */
  static async getUserMFAMethods(userId: string): Promise<MFAMethod[]> {
    try {
      return this.userMFAMethods.get(userId) || [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get MFA methods: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Disable MFA for user
   */
  static async disableMFA(userId: string, method: MFAMethod): Promise<void> {
    try {
      const methods = this.userMFAMethods.get(userId) || [];
      const index = methods.indexOf(method);

      if (index > -1) {
        methods.splice(index, 1);
        this.userMFAMethods.set(userId, methods);
      }

      if (method === 'backup_codes') {
        this.backupCodes.delete(userId);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to disable MFA: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Generate TOTP secret
   */
  private static generateTOTPSecret(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let secret = '';

    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return secret;
  }

  /**
   * Generate backup codes
   */
  private static generateBackupCodes(count: number): string[] {
    const codes: string[] = [];

    for (let i = 0; i < count; i++) {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      codes.push(code);
    }

    return codes;
  }

  /**
   * Generate MFA code
   */
  private static generateCode(method: MFAMethod): string {
    if (method === 'totp') {
      return Math.floor(Math.random() * 1000000)
        .toString()
        .padStart(6, '0');
    }

    if (method === 'sms' || method === 'email') {
      return Math.floor(Math.random() * 1000000)
        .toString()
        .padStart(6, '0');
    }

    return '';
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    activeChallenges: number;
    usersWithMFA: number;
    backupCodesIssued: number;
  } {
    return {
      activeChallenges: this.challenges.size,
      usersWithMFA: this.userMFAMethods.size,
      backupCodesIssued: this.backupCodes.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const mfaService = MFAService;
