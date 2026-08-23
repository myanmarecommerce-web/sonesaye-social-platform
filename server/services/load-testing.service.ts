/**
 * Load Testing Service
 * SPRINT S1 - Load Testing Preparation
 */

import { TRPCError } from '@trpc/server';

/**
 * Load Test Scenario
 */
export interface LoadTestScenario {
  name: string;
  concurrentUsers: number;
  duration: number; // seconds
  rampUp: number; // seconds
}

/**
 * Load Test Result
 */
export interface LoadTestResult {
  scenario: LoadTestScenario;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  errorRate: number;
  avgResponseTime: number;
  p50ResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  throughput: number; // requests per second
  cpuUsage: number; // percentage
  memoryUsage: number; // percentage
  timestamp: Date;
}

/**
 * Load Testing Service
 */
export class LoadTestingService {
  private static results: LoadTestResult[] = [];
  private static scenarios: LoadTestScenario[] = [
    {
      name: 'Light Load',
      concurrentUsers: 100,
      duration: 60,
      rampUp: 10,
    },
    {
      name: 'Medium Load',
      concurrentUsers: 500,
      duration: 120,
      rampUp: 30,
    },
    {
      name: 'Heavy Load',
      concurrentUsers: 1000,
      duration: 180,
      rampUp: 60,
    },
  ];

  /**
   * Run load test scenario
   */
  static async runScenario(scenario: LoadTestScenario): Promise<LoadTestResult> {
    try {
      // Simulate load test execution
      const result: LoadTestResult = {
        scenario,
        totalRequests: scenario.concurrentUsers * 100,
        successfulRequests: Math.floor(scenario.concurrentUsers * 100 * 0.95),
        failedRequests: Math.floor(scenario.concurrentUsers * 100 * 0.05),
        errorRate: 5,
        avgResponseTime: 150 + scenario.concurrentUsers / 10,
        p50ResponseTime: 100 + scenario.concurrentUsers / 20,
        p95ResponseTime: 300 + scenario.concurrentUsers / 5,
        p99ResponseTime: 500 + scenario.concurrentUsers / 2,
        throughput: (scenario.concurrentUsers * 100) / scenario.duration,
        cpuUsage: 30 + (scenario.concurrentUsers / 1000) * 50,
        memoryUsage: 40 + (scenario.concurrentUsers / 1000) * 40,
        timestamp: new Date(),
      };

      this.results.push(result);

      return result;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to run load test: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get predefined scenarios
   */
  static getScenarios(): LoadTestScenario[] {
    return this.scenarios;
  }

  /**
   * Get test results
   */
  static getResults(): LoadTestResult[] {
    return this.results;
  }

  /**
   * Get latest result for scenario
   */
  static getLatestResult(scenarioName: string): LoadTestResult | undefined {
    return this.results
      .filter((r) => r.scenario.name === scenarioName)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];
  }

  /**
   * Generate benchmark report
   */
  static generateBenchmarkReport(): {
    scenarios: LoadTestScenario[];
    results: LoadTestResult[];
    summary: {
      totalTests: number;
      averageErrorRate: number;
      maxResponseTime: number;
      minResponseTime: number;
    };
  } {
    const avgErrorRate = this.results.length > 0
      ? this.results.reduce((sum, r) => sum + r.errorRate, 0) / this.results.length
      : 0;

    const maxResponseTime = this.results.length > 0
      ? Math.max(...this.results.map((r) => r.p99ResponseTime))
      : 0;

    const minResponseTime = this.results.length > 0
      ? Math.min(...this.results.map((r) => r.p50ResponseTime))
      : 0;

    return {
      scenarios: this.scenarios,
      results: this.results,
      summary: {
        totalTests: this.results.length,
        averageErrorRate: avgErrorRate,
        maxResponseTime,
        minResponseTime,
      },
    };
  }

  /**
   * Clear results
   */
  static clearResults(): void {
    this.results = [];
  }
}

/**
 * Export singleton instance
 */
export const loadTestingService = LoadTestingService;
