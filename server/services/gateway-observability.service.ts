/**
 * Gateway Observability Service
 * Metrics, tracing, and monitoring
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Request Metric
 */
export interface RequestMetric {
  id: string;
  correlationId: string;
  method: string;
  path: string;
  statusCode: number;
  latency: number;
  timestamp: Date;
  userId?: string;
  serviceName?: string;
}

/**
 * Gateway Observability Service
 */
export class GatewayObservabilityService {
  private static requestMetrics: RequestMetric[] = [];
  private static latencyBuckets = {
    p50: 0,
    p95: 0,
    p99: 0,
  };

  /**
   * Record request metric
   */
  static async recordRequestMetric(
    correlationId: string,
    method: string,
    path: string,
    statusCode: number,
    latency: number,
    userId?: string,
    serviceName?: string
  ): Promise<RequestMetric> {
    try {
      const id = uuidv4();
      const metric: RequestMetric = {
        id,
        correlationId,
        method,
        path,
        statusCode,
        latency,
        timestamp: new Date(),
        userId,
        serviceName,
      };

      this.requestMetrics.push(metric);

      // Keep only last 10000 metrics
      if (this.requestMetrics.length > 10000) {
        this.requestMetrics = this.requestMetrics.slice(-10000);
      }

      return metric;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to record metric: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get latency percentiles
   */
  static async getLatencyPercentiles(): Promise<{ p50: number; p95: number; p99: number }> {
    try {
      if (this.requestMetrics.length === 0) {
        return { p50: 0, p95: 0, p99: 0 };
      }

      const latencies = this.requestMetrics.map((m) => m.latency).sort((a, b) => a - b);

      const p50Index = Math.floor(latencies.length * 0.5);
      const p95Index = Math.floor(latencies.length * 0.95);
      const p99Index = Math.floor(latencies.length * 0.99);

      return {
        p50: latencies[p50Index] || 0,
        p95: latencies[p95Index] || 0,
        p99: latencies[p99Index] || 0,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get latency percentiles: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get error rate
   */
  static async getErrorRate(): Promise<number> {
    try {
      if (this.requestMetrics.length === 0) return 0;

      const errorCount = this.requestMetrics.filter((m) => m.statusCode >= 400).length;

      return (errorCount / this.requestMetrics.length) * 100;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get error rate: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get request metrics by path
   */
  static async getMetricsByPath(path: string): Promise<RequestMetric[]> {
    try {
      return this.requestMetrics.filter((m) => m.path === path);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get metrics by path: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get request metrics by user
   */
  static async getMetricsByUser(userId: string): Promise<RequestMetric[]> {
    try {
      return this.requestMetrics.filter((m) => m.userId === userId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get metrics by user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRequests: number;
    averageLatency: number;
    errorCount: number;
    errorRate: number;
  } {
    if (this.requestMetrics.length === 0) {
      return {
        totalRequests: 0,
        averageLatency: 0,
        errorCount: 0,
        errorRate: 0,
      };
    }

    const errorCount = this.requestMetrics.filter((m) => m.statusCode >= 400).length;
    const totalLatency = this.requestMetrics.reduce((sum, m) => sum + m.latency, 0);
    const averageLatency = totalLatency / this.requestMetrics.length;

    return {
      totalRequests: this.requestMetrics.length,
      averageLatency: Math.round(averageLatency * 100) / 100,
      errorCount,
      errorRate: Math.round((errorCount / this.requestMetrics.length) * 10000) / 100,
    };
  }
}

/**
 * Export singleton instance
 */
export const gatewayObservabilityService = GatewayObservabilityService;
