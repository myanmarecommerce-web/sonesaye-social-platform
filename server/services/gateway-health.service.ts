/**
 * Gateway Health Monitoring Service
 * Monitor service health and availability
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Health Check Result
 */
export interface HealthCheckResult {
  serviceId: string;
  status: string;
  responseTime: number;
  timestamp: Date;
  error?: string;
}

/**
 * Gateway Health Service
 */
export class GatewayHealthService {
  private static healthChecks = new Map<string, HealthCheckResult[]>();
  private static serviceStatus = new Map<string, string>();

  /**
   * Record health check
   */
  static async recordHealthCheck(
    serviceId: string,
    status: string,
    responseTime: number,
    error?: string
  ): Promise<HealthCheckResult> {
    try {
      const result: HealthCheckResult = {
        serviceId,
        status,
        responseTime,
        timestamp: new Date(),
        error,
      };

      if (!this.healthChecks.has(serviceId)) {
        this.healthChecks.set(serviceId, []);
      }

      const checks = this.healthChecks.get(serviceId)!;
      checks.push(result);

      // Keep only last 100 checks
      if (checks.length > 100) {
        checks.shift();
      }

      // Update service status
      this.serviceStatus.set(serviceId, status);

      return result;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to record health check: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get service status
   */
  static async getServiceStatus(serviceId: string): Promise<string | undefined> {
    try {
      return this.serviceStatus.get(serviceId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get service status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get health history
   */
  static async getHealthHistory(serviceId: string, limit: number = 20): Promise<HealthCheckResult[]> {
    try {
      const checks = this.healthChecks.get(serviceId) || [];
      return checks.slice(-limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get health history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all service statuses
   */
  static async getAllServiceStatuses(): Promise<Record<string, string>> {
    try {
      return Object.fromEntries(this.serviceStatus);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get service statuses: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get dependency graph
   */
  static async getDependencyGraph(): Promise<Record<string, string[]>> {
    try {
      // In production, build from actual service dependencies
      return {};
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get dependency graph: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    monitoredServices: number;
    healthyServices: number;
    degradedServices: number;
    unhealthyServices: number;
  } {
    let healthyServices = 0;
    let degradedServices = 0;
    let unhealthyServices = 0;

    for (const status of this.serviceStatus.values()) {
      if (status === 'healthy') healthyServices++;
      else if (status === 'degraded') degradedServices++;
      else if (status === 'unhealthy' || status === 'offline') unhealthyServices++;
    }

    return {
      monitoredServices: this.serviceStatus.size,
      healthyServices,
      degradedServices,
      unhealthyServices,
    };
  }
}

/**
 * Export singleton instance
 */
export const gatewayHealthService = GatewayHealthService;
