/**
 * Developer Console Service
 * Project management, API keys, environment, build history, and analytics
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Build Record
 */
export interface BuildRecord {
  id: string;
  projectId: string;
  version: string;
  status: string;
  buildTime: number;
  createdAt: Date;
}

/**
 * Developer Console Service
 */
export class DeveloperConsoleService {
  private static buildHistory = new Map<string, BuildRecord[]>();
  private static projectAnalytics = new Map<string, Record<string, any>>();

  /**
   * Create build record
   */
  static async createBuildRecord(
    projectId: string,
    version: string,
    buildTime: number
  ): Promise<BuildRecord> {
    try {
      const id = uuidv4();
      const now = new Date();

      const record: BuildRecord = {
        id,
        projectId,
        version,
        status: 'success',
        buildTime,
        createdAt: now,
      };

      if (!this.buildHistory.has(projectId)) {
        this.buildHistory.set(projectId, []);
      }

      this.buildHistory.get(projectId)!.push(record);

      return record;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create build record: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get build history
   */
  static async getBuildHistory(projectId: string, limit: number = 10): Promise<BuildRecord[]> {
    try {
      const history = this.buildHistory.get(projectId) || [];

      return history.slice(-limit).reverse();
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get build history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get project analytics
   */
  static async getProjectAnalytics(projectId: string): Promise<Record<string, any>> {
    try {
      return this.projectAnalytics.get(projectId) || {
        apiCalls: 0,
        errors: 0,
        averageLatency: 0,
        bandwidth: 0,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get project analytics: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update project analytics
   */
  static async updateProjectAnalytics(
    projectId: string,
    analytics: Record<string, any>
  ): Promise<Record<string, any>> {
    try {
      this.projectAnalytics.set(projectId, analytics);

      return analytics;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update project analytics: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalBuilds: number;
    projectsWithBuilds: number;
  } {
    let totalBuilds = 0;

    for (const builds of this.buildHistory.values()) {
      totalBuilds += builds.length;
    }

    return {
      totalBuilds,
      projectsWithBuilds: this.buildHistory.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const developerConsoleService = DeveloperConsoleService;
