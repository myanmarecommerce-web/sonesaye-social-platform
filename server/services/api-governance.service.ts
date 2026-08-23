/**
 * API Governance Service
 * Version management, lifecycle, and request/response validation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * API Version
 */
export interface APIVersion {
  id: string;
  version: string;
  status: string;
  releaseDate: Date;
  deprecationDate?: Date;
  sunsetDate?: Date;
}

/**
 * API Governance Service
 */
export class APIGovernanceService {
  private static versions = new Map<string, APIVersion>();
  private static requestLimits = {
    maxSize: 10 * 1024 * 1024, // 10MB
    maxHeaders: 100,
  };
  private static responseLimits = {
    maxSize: 50 * 1024 * 1024, // 50MB
  };

  /**
   * Register API version
   */
  static async registerAPIVersion(
    version: string,
    status: string = 'active',
    deprecationDate?: Date,
    sunsetDate?: Date
  ): Promise<APIVersion> {
    try {
      const id = uuidv4();
      const apiVersion: APIVersion = {
        id,
        version,
        status,
        releaseDate: new Date(),
        deprecationDate,
        sunsetDate,
      };

      this.versions.set(version, apiVersion);

      return apiVersion;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register API version: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get API version
   */
  static async getAPIVersion(version: string): Promise<APIVersion | undefined> {
    try {
      return this.versions.get(version);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get API version: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate request size
   */
  static async validateRequestSize(size: number): Promise<boolean> {
    try {
      return size <= this.requestLimits.maxSize;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to validate request size: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate response size
   */
  static async validateResponseSize(size: number): Promise<boolean> {
    try {
      return size <= this.responseLimits.maxSize;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to validate response size: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate request headers
   */
  static async validateRequestHeaders(headerCount: number): Promise<boolean> {
    try {
      return headerCount <= this.requestLimits.maxHeaders;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to validate request headers: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check if version is deprecated
   */
  static async isVersionDeprecated(version: string): Promise<boolean> {
    try {
      const apiVersion = this.versions.get(version);
      if (!apiVersion) return false;

      if (!apiVersion.deprecationDate) return false;

      return new Date() >= apiVersion.deprecationDate;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to check version deprecation: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check if version is sunset
   */
  static async isVersionSunset(version: string): Promise<boolean> {
    try {
      const apiVersion = this.versions.get(version);
      if (!apiVersion) return false;

      if (!apiVersion.sunsetDate) return false;

      return new Date() >= apiVersion.sunsetDate;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to check version sunset: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all versions
   */
  static async getAllVersions(): Promise<APIVersion[]> {
    try {
      return Array.from(this.versions.values());
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get versions: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalVersions: number;
    activeVersions: number;
    deprecatedVersions: number;
    maxRequestSize: number;
    maxResponseSize: number;
  } {
    let activeVersions = 0;
    let deprecatedVersions = 0;

    for (const version of this.versions.values()) {
      if (version.status === 'active') activeVersions++;
      if (version.deprecationDate && new Date() >= version.deprecationDate) deprecatedVersions++;
    }

    return {
      totalVersions: this.versions.size,
      activeVersions,
      deprecatedVersions,
      maxRequestSize: this.requestLimits.maxSize,
      maxResponseSize: this.responseLimits.maxSize,
    };
  }
}

/**
 * Export singleton instance
 */
export const apiGovernanceService = APIGovernanceService;
