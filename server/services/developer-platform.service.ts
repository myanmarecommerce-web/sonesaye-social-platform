/**
 * Developer Platform Service
 * Core developer account and project management
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Developer Account
 */
export interface DeveloperAccount {
  id: string;
  userId: string;
  organizationId?: string;
  displayName: string;
  email: string;
  status: string;
  role: string;
  verificationStatus: string;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Developer Project
 */
export interface DeveloperProject {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  type: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Developer Platform Service
 */
export class DeveloperPlatformService {
  private static developers = new Map<string, DeveloperAccount>();
  private static projects = new Map<string, DeveloperProject>();

  /**
   * Create developer account
   */
  static async createDeveloperAccount(
    userId: string,
    displayName: string,
    email: string,
    organizationId?: string
  ): Promise<DeveloperAccount> {
    try {
      const id = uuidv4();
      const now = new Date();

      const account: DeveloperAccount = {
        id,
        userId,
        organizationId,
        displayName,
        email,
        status: 'pending_verification',
        role: 'developer',
        verificationStatus: 'pending',
        createdAt: now,
        updatedAt: now,
      };

      this.developers.set(id, account);

      return account;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create developer account: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get developer account
   */
  static async getDeveloperAccount(id: string): Promise<DeveloperAccount | undefined> {
    try {
      return this.developers.get(id);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get developer account: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Verify developer account
   */
  static async verifyDeveloperAccount(id: string): Promise<DeveloperAccount | undefined> {
    try {
      const account = this.developers.get(id);
      if (!account) return undefined;

      account.status = 'active';
      account.verificationStatus = 'verified';
      account.verifiedAt = new Date();
      account.updatedAt = new Date();

      return account;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to verify developer account: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create project
   */
  static async createProject(
    organizationId: string,
    name: string,
    description: string,
    type: string
  ): Promise<DeveloperProject> {
    try {
      const id = uuidv4();
      const now = new Date();

      const project: DeveloperProject = {
        id,
        organizationId,
        name,
        description,
        type,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };

      this.projects.set(id, project);

      return project;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create project: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get project
   */
  static async getProject(id: string): Promise<DeveloperProject | undefined> {
    try {
      return this.projects.get(id);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get project: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get projects by organization
   */
  static async getProjectsByOrganization(organizationId: string): Promise<DeveloperProject[]> {
    try {
      const projects: DeveloperProject[] = [];

      for (const project of this.projects.values()) {
        if (project.organizationId === organizationId) {
          projects.push(project);
        }
      }

      return projects;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get projects: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalDevelopers: number;
    activeDevelopers: number;
    totalProjects: number;
  } {
    let activeDevelopers = 0;

    for (const dev of this.developers.values()) {
      if (dev.status === 'active') activeDevelopers++;
    }

    return {
      totalDevelopers: this.developers.size,
      activeDevelopers,
      totalProjects: this.projects.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const developerPlatformService = DeveloperPlatformService;
