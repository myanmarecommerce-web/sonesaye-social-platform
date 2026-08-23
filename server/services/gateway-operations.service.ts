/**
 * Gateway Operations Service
 * Configuration management, feature flags, and operational diagnostics
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Feature Flag
 */
export interface FeatureFlag {
  id: string;
  name: string;
  enabled: boolean;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Configuration
 */
export interface Configuration {
  id: string;
  key: string;
  value: any;
  environment: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Gateway Operations Service
 */
export class GatewayOperationsService {
  private static featureFlags = new Map<string, FeatureFlag>();
  private static configurations = new Map<string, Configuration>();
  private static operationalEvents: any[] = [];

  /**
   * Create feature flag
   */
  static async createFeatureFlag(name: string, enabled: boolean, description?: string): Promise<FeatureFlag> {
    try {
      const id = uuidv4();
      const now = new Date();
      const flag: FeatureFlag = {
        id,
        name,
        enabled,
        description,
        createdAt: now,
        updatedAt: now,
      };

      this.featureFlags.set(name, flag);

      return flag;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create feature flag: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get feature flag
   */
  static async getFeatureFlag(name: string): Promise<FeatureFlag | undefined> {
    try {
      return this.featureFlags.get(name);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get feature flag: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Toggle feature flag
   */
  static async toggleFeatureFlag(name: string): Promise<FeatureFlag | undefined> {
    try {
      const flag = this.featureFlags.get(name);
      if (!flag) return undefined;

      flag.enabled = !flag.enabled;
      flag.updatedAt = new Date();

      return flag;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to toggle feature flag: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Set configuration
   */
  static async setConfiguration(key: string, value: any, environment: string = 'production'): Promise<Configuration> {
    try {
      const id = uuidv4();
      const now = new Date();
      const config: Configuration = {
        id,
        key,
        value,
        environment,
        createdAt: now,
        updatedAt: now,
      };

      this.configurations.set(`${environment}:${key}`, config);

      return config;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to set configuration: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get configuration
   */
  static async getConfiguration(key: string, environment: string = 'production'): Promise<Configuration | undefined> {
    try {
      return this.configurations.get(`${environment}:${key}`);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get configuration: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Log operational event
   */
  static async logOperationalEvent(eventType: string, details: string, severity: string = 'info'): Promise<void> {
    try {
      const event = {
        id: uuidv4(),
        eventType,
        details,
        severity,
        timestamp: new Date(),
      };

      this.operationalEvents.push(event);

      // Keep only last 1000 events
      if (this.operationalEvents.length > 1000) {
        this.operationalEvents = this.operationalEvents.slice(-1000);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to log operational event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get operational events
   */
  static async getOperationalEvents(limit: number = 100): Promise<any[]> {
    try {
      return this.operationalEvents.slice(-limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get operational events: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalFeatureFlags: number;
    enabledFeatureFlags: number;
    totalConfigurations: number;
    operationalEvents: number;
  } {
    let enabledFeatureFlags = 0;

    for (const flag of this.featureFlags.values()) {
      if (flag.enabled) enabledFeatureFlags++;
    }

    return {
      totalFeatureFlags: this.featureFlags.size,
      enabledFeatureFlags,
      totalConfigurations: this.configurations.size,
      operationalEvents: this.operationalEvents.length,
    };
  }
}

/**
 * Export singleton instance
 */
export const gatewayOperationsService = GatewayOperationsService;
