/**
 * Data Metrics Registry Service
 * EPIC 8 Phase 12 - Metrics Registry
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Metric Definition
 */
export interface MetricDefinition {
  id: string;
  metricName: string;
  description?: string;
  owner: string;
  formula?: string;
  dimensions?: string[];
  dataSource?: string;
  version: number;
  accessClassification: string;
  active: boolean;
}

/**
 * Metric Value
 */
export interface MetricValue {
  id: string;
  metricId: string;
  value: number;
  timestamp: Date;
  dimensions?: Record<string, string>;
}

/**
 * Data Metrics Registry Service
 */
export class DataMetricsRegistryService {
  private static metrics = new Map<string, MetricDefinition>();
  private static values: MetricValue[] = [];

  /**
   * Register metric
   */
  static async registerMetric(
    metricName: string,
    owner: string,
    classification: string
  ): Promise<MetricDefinition> {
    try {
      const id = uuidv4();

      const metric: MetricDefinition = {
        id,
        metricName,
        owner,
        version: 1,
        accessClassification: classification,
        active: true,
      };

      this.metrics.set(id, metric);

      return metric;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register metric: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Record metric value
   */
  static async recordMetricValue(
    metricId: string,
    value: number,
    dimensions?: Record<string, string>
  ): Promise<MetricValue> {
    try {
      const metric = this.metrics.get(metricId);
      if (!metric) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Metric not found',
        });
      }

      const id = uuidv4();

      const metricValue: MetricValue = {
        id,
        metricId,
        value,
        timestamp: new Date(),
        dimensions,
      };

      this.values.push(metricValue);

      return metricValue;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to record metric value: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get metric values
   */
  static async getMetricValues(metricId: string, limit: number = 100): Promise<MetricValue[]> {
    try {
      return this.values.filter((v) => v.metricId === metricId).slice(-limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get metric values: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get metric definition
   */
  static async getMetricDefinition(metricId: string): Promise<MetricDefinition | undefined> {
    try {
      return this.metrics.get(metricId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get metric definition: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * List metrics
   */
  static async listMetrics(): Promise<MetricDefinition[]> {
    try {
      return Array.from(this.metrics.values());
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to list metrics: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalMetrics: number;
    activeMetrics: number;
    totalValues: number;
    valuesByMetric: Record<string, number>;
  } {
    let activeMetrics = 0;
    const valuesByMetric: Record<string, number> = {};

    for (const metric of this.metrics.values()) {
      if (metric.active) activeMetrics++;
    }

    for (const value of this.values) {
      valuesByMetric[value.metricId] = (valuesByMetric[value.metricId] || 0) + 1;
    }

    return {
      totalMetrics: this.metrics.size,
      activeMetrics,
      totalValues: this.values.length,
      valuesByMetric,
    };
  }
}

/**
 * Export singleton instance
 */
export const dataMetricsRegistryService = DataMetricsRegistryService;
