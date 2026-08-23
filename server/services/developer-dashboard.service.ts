/**
 * Developer Dashboard Service
 * Project management, environment management, API credentials, SDK versions
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Project Statistics
 */
export interface ProjectStatistics {
  projectId: string;
  totalBuilds: number;
  successfulBuilds: number;
  failedBuilds: number;
  totalDeployments: number;
  activeUsers: number;
  apiCallsToday: number;
  errorRate: number;
  averageLatency: number;
}

/**
 * Developer Dashboard Service
 */
export class DeveloperDashboardService {
  private static projectStats = new Map<string, ProjectStatistics>();
  private static environments = new Map<string, Record<string, any>>();
  private static apiCredentials = new Map<string, Record<string, any>>();

  /**
   * Get project statistics
   */
  static async getProjectStatistics(projectId: string): Promise<ProjectStatistics | undefined> {
    try {
      return this.projectStats.get(projectId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get project statistics: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create environment
   */
  static async createEnvironment(
    projectId: string,
    name: string,
    type: string
  ): Promise<Record<string, any>> {
    try {
      const id = uuidv4();
      const environment = {
        id,
        projectId,
        name,
        type,
        variables: {},
        createdAt: new Date(),
      };

      this.environments.set(id, environment);

      return environment;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create environment: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get environments
   */
  static async getEnvironments(projectId: string): Promise<Record<string, any>[]> {
    try {
      const envs: Record<string, any>[] = [];

      for (const env of this.environments.values()) {
        if (env.projectId === projectId) {
          envs.push(env);
        }
      }

      return envs;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get environments: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create API credential
   */
  static async createAPICredential(
    projectId: string,
    name: string,
    permissions: string[]
  ): Promise<Record<string, any>> {
    try {
      const id = uuidv4();
      const key = `sk_${uuidv4().replace(/-/g, '')}`;
      const secret = `secret_${uuidv4().replace(/-/g, '')}`;

      const credential = {
        id,
        projectId,
        name,
        key,
        secret,
        permissions,
        active: true,
        createdAt: new Date(),
      };

      this.apiCredentials.set(id, credential);

      return credential;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create API credential: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get API credentials
   */
  static async getAPICredentials(projectId: string): Promise<Record<string, any>[]> {
    try {
      const credentials: Record<string, any>[] = [];

      for (const cred of this.apiCredentials.values()) {
        if (cred.projectId === projectId) {
          credentials.push(cred);
        }
      }

      return credentials;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get API credentials: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Revoke API credential
   */
  static async revokeAPICredential(credentialId: string): Promise<boolean> {
    try {
      const credential = this.apiCredentials.get(credentialId);
      if (!credential) return false;

      credential.active = false;

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to revoke API credential: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalProjects: number;
    totalEnvironments: number;
    totalCredentials: number;
  } {
    return {
      totalProjects: this.projectStats.size,
      totalEnvironments: this.environments.size,
      totalCredentials: this.apiCredentials.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const developerDashboardService = DeveloperDashboardService;
