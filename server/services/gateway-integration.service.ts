/**
 * Gateway Platform Integration Service
 * Integration interfaces for all platform services
 */

import { TRPCError } from '@trpc/server';

/**
 * Service Integration
 */
export interface ServiceIntegration {
  serviceName: string;
  baseUrl: string;
  version: string;
  endpoints: string[];
  isActive: boolean;
}

/**
 * Gateway Integration Service
 */
export class GatewayIntegrationService {
  private static integrations = new Map<string, ServiceIntegration>();

  /**
   * Register integration
   */
  static async registerIntegration(
    serviceName: string,
    baseUrl: string,
    version: string,
    endpoints: string[]
  ): Promise<ServiceIntegration> {
    try {
      const integration: ServiceIntegration = {
        serviceName,
        baseUrl,
        version,
        endpoints,
        isActive: true,
      };

      this.integrations.set(serviceName, integration);

      return integration;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register integration: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get integration
   */
  static async getIntegration(serviceName: string): Promise<ServiceIntegration | undefined> {
    try {
      return this.integrations.get(serviceName);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get integration: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all integrations
   */
  static async getAllIntegrations(): Promise<ServiceIntegration[]> {
    try {
      return Array.from(this.integrations.values());
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get integrations: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update integration status
   */
  static async updateIntegrationStatus(serviceName: string, isActive: boolean): Promise<ServiceIntegration | undefined> {
    try {
      const integration = this.integrations.get(serviceName);
      if (!integration) return undefined;

      integration.isActive = isActive;

      return integration;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update integration status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalIntegrations: number;
    activeIntegrations: number;
    totalEndpoints: number;
  } {
    let activeIntegrations = 0;
    let totalEndpoints = 0;

    for (const integration of this.integrations.values()) {
      if (integration.isActive) activeIntegrations++;
      totalEndpoints += integration.endpoints.length;
    }

    return {
      totalIntegrations: this.integrations.size,
      activeIntegrations,
      totalEndpoints,
    };
  }
}

/**
 * Export singleton instance
 */
export const gatewayIntegrationService = GatewayIntegrationService;
