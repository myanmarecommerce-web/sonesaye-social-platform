/**
 * Developer Permission Framework Service
 * Permission system for mini programs and applications
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Permission Request
 */
export interface PermissionRequest {
  id: string;
  miniProgramId: string;
  permissionType: string;
  status: string;
  requestedAt: Date;
  approvedAt?: Date;
  deniedAt?: Date;
  denialReason?: string;
}

/**
 * Developer Permission Framework Service
 */
export class DeveloperPermissionFrameworkService {
  private static permissionRequests = new Map<string, PermissionRequest>();

  private static readonly PERMISSION_TYPES = [
    'identity',
    'profile',
    'marketplace',
    'payment',
    'wallet',
    'notification',
    'location',
    'camera',
    'storage',
    'file_access',
  ];

  /**
   * Request permission
   */
  static async requestPermission(miniProgramId: string, permissionType: string): Promise<PermissionRequest> {
    try {
      if (!this.PERMISSION_TYPES.includes(permissionType)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Invalid permission type: ${permissionType}`,
        });
      }

      const id = uuidv4();
      const now = new Date();

      const request: PermissionRequest = {
        id,
        miniProgramId,
        permissionType,
        status: 'pending',
        requestedAt: now,
      };

      this.permissionRequests.set(id, request);

      return request;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to request permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Approve permission
   */
  static async approvePermission(id: string): Promise<PermissionRequest | undefined> {
    try {
      const request = this.permissionRequests.get(id);
      if (!request) return undefined;

      request.status = 'approved';
      request.approvedAt = new Date();

      return request;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to approve permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Deny permission
   */
  static async denyPermission(id: string, reason: string): Promise<PermissionRequest | undefined> {
    try {
      const request = this.permissionRequests.get(id);
      if (!request) return undefined;

      request.status = 'denied';
      request.deniedAt = new Date();
      request.denialReason = reason;

      return request;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to deny permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get permission request
   */
  static async getPermissionRequest(id: string): Promise<PermissionRequest | undefined> {
    try {
      return this.permissionRequests.get(id);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get permission request: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get permission requests by mini program
   */
  static async getPermissionRequestsByMiniProgram(miniProgramId: string): Promise<PermissionRequest[]> {
    try {
      const requests: PermissionRequest[] = [];

      for (const request of this.permissionRequests.values()) {
        if (request.miniProgramId === miniProgramId) {
          requests.push(request);
        }
      }

      return requests;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get permission requests: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get pending permission requests
   */
  static async getPendingPermissionRequests(): Promise<PermissionRequest[]> {
    try {
      const requests: PermissionRequest[] = [];

      for (const request of this.permissionRequests.values()) {
        if (request.status === 'pending') {
          requests.push(request);
        }
      }

      return requests;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get pending permission requests: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRequests: number;
    approvedRequests: number;
    deniedRequests: number;
    pendingRequests: number;
  } {
    let approvedRequests = 0;
    let deniedRequests = 0;
    let pendingRequests = 0;

    for (const request of this.permissionRequests.values()) {
      if (request.status === 'approved') approvedRequests++;
      if (request.status === 'denied') deniedRequests++;
      if (request.status === 'pending') pendingRequests++;
    }

    return {
      totalRequests: this.permissionRequests.size,
      approvedRequests,
      deniedRequests,
      pendingRequests,
    };
  }
}

/**
 * Export singleton instance
 */
export const developerPermissionFrameworkService = DeveloperPermissionFrameworkService;
