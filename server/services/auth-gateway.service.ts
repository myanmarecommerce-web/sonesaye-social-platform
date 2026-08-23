/**
 * Authentication Gateway Service
 * Centralized authentication for all platform clients
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Token Validation Result
 */
export interface TokenValidationResult {
  valid: boolean;
  userId?: string;
  identityId?: string;
  trustLevel?: number;
  expiresAt?: Date;
  error?: string;
}

/**
 * Authentication Gateway Service
 */
export class AuthenticationGatewayService {
  private static validTokens = new Map<string, any>();
  private static sessionCache = new Map<string, any>();
  private static deviceRegistry = new Map<string, any>();

  /**
   * Validate JWT token
   */
  static async validateJWT(token: string): Promise<TokenValidationResult> {
    try {
      // In production, verify JWT signature and claims
      if (!token || token.length === 0) {
        return { valid: false, error: 'Invalid token' };
      }

      // Check if token is in cache
      const cached = this.validTokens.get(token);
      if (cached && cached.expiresAt > new Date()) {
        return {
          valid: true,
          userId: cached.userId,
          identityId: cached.identityId,
          trustLevel: cached.trustLevel,
          expiresAt: cached.expiresAt,
        };
      }

      return { valid: false, error: 'Token not found or expired' };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `JWT validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate refresh token
   */
  static async validateRefreshToken(refreshToken: string): Promise<TokenValidationResult> {
    try {
      if (!refreshToken || refreshToken.length === 0) {
        return { valid: false, error: 'Invalid refresh token' };
      }

      // Check if refresh token is valid
      const cached = this.validTokens.get(refreshToken);
      if (cached && cached.expiresAt > new Date()) {
        return {
          valid: true,
          userId: cached.userId,
          identityId: cached.identityId,
          trustLevel: cached.trustLevel,
        };
      }

      return { valid: false, error: 'Refresh token not found or expired' };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Refresh token validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate session
   */
  static async validateSession(sessionId: string): Promise<TokenValidationResult> {
    try {
      if (!sessionId || sessionId.length === 0) {
        return { valid: false, error: 'Invalid session ID' };
      }

      const session = this.sessionCache.get(sessionId);
      if (session && session.expiresAt > new Date()) {
        return {
          valid: true,
          userId: session.userId,
          identityId: session.identityId,
          trustLevel: session.trustLevel,
          expiresAt: session.expiresAt,
        };
      }

      return { valid: false, error: 'Session not found or expired' };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Session validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate device
   */
  static async validateDevice(deviceId: string, userId: string): Promise<boolean> {
    try {
      const key = `${userId}:${deviceId}`;
      const device = this.deviceRegistry.get(key);

      if (!device) {
        return false;
      }

      if (device.isBlocked) {
        return false;
      }

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Device validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Register device
   */
  static async registerDevice(userId: string, deviceId: string, metadata: Record<string, any> = {}): Promise<void> {
    try {
      const key = `${userId}:${deviceId}`;
      this.deviceRegistry.set(key, {
        userId,
        deviceId,
        metadata,
        isBlocked: false,
        registeredAt: new Date(),
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Device registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Block device
   */
  static async blockDevice(userId: string, deviceId: string): Promise<void> {
    try {
      const key = `${userId}:${deviceId}`;
      const device = this.deviceRegistry.get(key);
      if (device) {
        device.isBlocked = true;
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Device blocking failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    cachedTokens: number;
    activeSessions: number;
    registeredDevices: number;
  } {
    const now = new Date();
    let activeSessions = 0;

    for (const session of this.sessionCache.values()) {
      if (session.expiresAt > now) {
        activeSessions++;
      }
    }

    return {
      cachedTokens: this.validTokens.size,
      activeSessions,
      registeredDevices: this.deviceRegistry.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const authenticationGatewayService = AuthenticationGatewayService;
