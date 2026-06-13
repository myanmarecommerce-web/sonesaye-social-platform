/**
 * Monitoring Service
 * Health checks, metrics, and observability
 */

import { logger } from '../_core/logger';
import { redisService } from './redis.service';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  checks: {
    database: boolean;
    redis: boolean;
    memory: boolean;
  };
  metrics: {
    memoryUsage: NodeJS.MemoryUsage;
    cpuUsage: NodeJS.CpuUsage;
    requestCount: number;
    errorCount: number;
    averageResponseTime: number;
  };
}

export interface Metrics {
  requestCount: number;
  errorCount: number;
  totalResponseTime: number;
  averageResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
}

class MonitoringService {
  private startTime = Date.now();
  private metrics: Metrics = {
    requestCount: 0,
    errorCount: 0,
    totalResponseTime: 0,
    averageResponseTime: 0,
    p95ResponseTime: 0,
    p99ResponseTime: 0,
  };
  private responseTimes: number[] = [];

  /**
   * Record request
   */
  recordRequest(responseTime: number, isError = false): void {
    this.metrics.requestCount++;
    this.metrics.totalResponseTime += responseTime;
    this.metrics.averageResponseTime = this.metrics.totalResponseTime / this.metrics.requestCount;
    this.responseTimes.push(responseTime);

    if (isError) {
      this.metrics.errorCount++;
    }

    // Calculate percentiles every 100 requests
    if (this.metrics.requestCount % 100 === 0) {
      this.calculatePercentiles();
    }
  }

  /**
   * Calculate response time percentiles
   */
  private calculatePercentiles(): void {
    if (this.responseTimes.length === 0) return;

    const sorted = [...this.responseTimes].sort((a, b) => a - b);
    const p95Index = Math.floor(sorted.length * 0.95);
    const p99Index = Math.floor(sorted.length * 0.99);

    this.metrics.p95ResponseTime = sorted[p95Index] || 0;
    this.metrics.p99ResponseTime = sorted[p99Index] || 0;
  }

  /**
   * Get current metrics
   */
  getMetrics(): Metrics {
    return { ...this.metrics };
  }

  /**
   * Check database health
   */
  async checkDatabase(): Promise<boolean> {
    try {
      // TODO: Implement database health check
      // await db.execute(sql`SELECT 1`);
      return true;
    } catch (error) {
      logger.error('Database health check failed:', error);
      return false;
    }
  }

  /**
   * Check Redis health
   */
  async checkRedis(): Promise<boolean> {
    try {
      return await redisService.healthCheck();
    } catch (error) {
      logger.error('Redis health check failed:', error);
      return false;
    }
  }

  /**
   * Check memory usage
   */
  private checkMemory(): boolean {
    const memUsage = process.memoryUsage();
    const heapUsedPercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;

    // Warn if heap usage exceeds 80%
    if (heapUsedPercent > 80) {
      logger.warn('High memory usage detected', { heapUsedPercent });
      return false;
    }

    return true;
  }

  /**
   * Get full health status
   */
  async getHealthStatus(): Promise<HealthStatus> {
    const [dbHealthy, redisHealthy] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    const memoryHealthy = this.checkMemory();
    const uptime = Date.now() - this.startTime;

    const allHealthy = dbHealthy && redisHealthy && memoryHealthy;
    const status: 'healthy' | 'degraded' | 'unhealthy' = allHealthy
      ? 'healthy'
      : !dbHealthy || !redisHealthy
        ? 'unhealthy'
        : 'degraded';

    return {
      status,
      timestamp: new Date().toISOString(),
      uptime,
      checks: {
        database: dbHealthy,
        redis: redisHealthy,
        memory: memoryHealthy,
      },
      metrics: {
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
        requestCount: this.metrics.requestCount,
        errorCount: this.metrics.errorCount,
        averageResponseTime: this.metrics.averageResponseTime,
      },
    };
  }

  /**
   * Get Prometheus metrics
   */
  getPrometheusMetrics(): string {
    const memUsage = process.memoryUsage();
    const uptime = (Date.now() - this.startTime) / 1000;

    return `
# HELP nodejs_process_uptime_seconds Process uptime in seconds
# TYPE nodejs_process_uptime_seconds gauge
nodejs_process_uptime_seconds ${uptime}

# HELP nodejs_heap_size_used_bytes Heap size used in bytes
# TYPE nodejs_heap_size_used_bytes gauge
nodejs_heap_size_used_bytes ${memUsage.heapUsed}

# HELP nodejs_heap_size_total_bytes Total heap size in bytes
# TYPE nodejs_heap_size_total_bytes gauge
nodejs_heap_size_total_bytes ${memUsage.heapTotal}

# HELP nodejs_external_memory_bytes External memory in bytes
# TYPE nodejs_external_memory_bytes gauge
nodejs_external_memory_bytes ${memUsage.external}

# HELP http_requests_total Total HTTP requests
# TYPE http_requests_total counter
http_requests_total ${this.metrics.requestCount}

# HELP http_errors_total Total HTTP errors
# TYPE http_errors_total counter
http_errors_total ${this.metrics.errorCount}

# HELP http_request_duration_ms HTTP request duration in milliseconds
# TYPE http_request_duration_ms histogram
http_request_duration_ms_sum ${this.metrics.totalResponseTime}
http_request_duration_ms_count ${this.metrics.requestCount}
http_request_duration_ms_bucket{le="100"} ${this.responseTimes.filter((t) => t <= 100).length}
http_request_duration_ms_bucket{le="500"} ${this.responseTimes.filter((t) => t <= 500).length}
http_request_duration_ms_bucket{le="1000"} ${this.responseTimes.filter((t) => t <= 1000).length}
http_request_duration_ms_bucket{le="+Inf"} ${this.responseTimes.length}
    `.trim();
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      requestCount: 0,
      errorCount: 0,
      totalResponseTime: 0,
      averageResponseTime: 0,
      p95ResponseTime: 0,
      p99ResponseTime: 0,
    };
    this.responseTimes = [];
  }
}

export const monitoringService = new MonitoringService();
