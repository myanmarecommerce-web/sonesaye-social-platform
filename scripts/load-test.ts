/**
 * Load Testing Script
 * Stress test the application with concurrent requests
 */

import http from 'http';
import https from 'https';

interface LoadTestConfig {
  url: string;
  concurrency: number;
  duration: number; // seconds
  rampUp: number; // seconds
  endpoints: Array<{
    path: string;
    method: string;
    body?: Record<string, any>;
  }>;
}

interface TestResults {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  totalTime: number;
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  requestsPerSecond: number;
  errors: Record<string, number>;
}

class LoadTester {
  private config: LoadTestConfig;
  private responseTimes: number[] = [];
  private errors: Record<string, number> = {};
  private successCount = 0;
  private failureCount = 0;
  private startTime = 0;
  private endTime = 0;

  constructor(config: LoadTestConfig) {
    this.config = config;
  }

  /**
   * Make HTTP request
   */
  private makeRequest(endpoint: string, method: string, body?: Record<string, any>): Promise<number> {
    return new Promise((resolve, reject) => {
      const url = new URL(endpoint, this.config.url);
      const isHttps = url.protocol === 'https:';
      const client = isHttps ? https : http;

      const startTime = Date.now();

      const options = {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'LoadTester/1.0',
        },
      };

      const req = client.request(options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          const responseTime = Date.now() - startTime;

          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            this.successCount++;
          } else {
            this.failureCount++;
            const errorKey = `${method} ${endpoint} - ${res.statusCode}`;
            this.errors[errorKey] = (this.errors[errorKey] || 0) + 1;
          }

          this.responseTimes.push(responseTime);
          resolve(responseTime);
        });
      });

      req.on('error', (error) => {
        this.failureCount++;
        const errorKey = `${method} ${endpoint} - ${error.message}`;
        this.errors[errorKey] = (this.errors[errorKey] || 0) + 1;
        reject(error);
      });

      req.on('timeout', () => {
        this.failureCount++;
        const errorKey = `${method} ${endpoint} - Timeout`;
        this.errors[errorKey] = (this.errors[errorKey] || 0) + 1;
        req.destroy();
        reject(new Error('Request timeout'));
      });

      req.setTimeout(30000); // 30 second timeout

      if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
        req.write(JSON.stringify(body));
      }

      req.end();
    });
  }

  /**
   * Calculate percentile
   */
  private calculatePercentile(percentile: number): number {
    const sorted = [...this.responseTimes].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)] || 0;
  }

  /**
   * Run load test
   */
  async run(): Promise<TestResults> {
    console.log('Starting load test...');
    console.log(`URL: ${this.config.url}`);
    console.log(`Concurrency: ${this.config.concurrency}`);
    console.log(`Duration: ${this.config.duration}s`);
    console.log(`Ramp-up: ${this.config.rampUp}s`);
    console.log('');

    this.startTime = Date.now();
    const endTime = this.startTime + this.config.duration * 1000;
    const rampUpEndTime = this.startTime + this.config.rampUp * 1000;

    let activeRequests = 0;
    let requestCount = 0;

    while (Date.now() < endTime) {
      // Ramp up concurrency
      const elapsed = Date.now() - this.startTime;
      const targetConcurrency =
        elapsed < this.config.rampUp * 1000
          ? Math.floor((this.config.concurrency * elapsed) / (this.config.rampUp * 1000))
          : this.config.concurrency;

      // Start new requests to reach target concurrency
      while (activeRequests < targetConcurrency && Date.now() < endTime) {
        const endpoint = this.config.endpoints[requestCount % this.config.endpoints.length];
        activeRequests++;
        requestCount++;

        this.makeRequest(endpoint.path, endpoint.method, endpoint.body)
          .catch(() => {
            // Error already counted
          })
          .finally(() => {
            activeRequests--;
          });
      }

      // Small delay to prevent CPU spinning
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    // Wait for remaining requests to complete
    while (activeRequests > 0) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    this.endTime = Date.now();

    return this.getResults();
  }

  /**
   * Get test results
   */
  private getResults(): TestResults {
    const totalTime = this.endTime - this.startTime;
    const totalRequests = this.successCount + this.failureCount;

    return {
      totalRequests,
      successfulRequests: this.successCount,
      failedRequests: this.failureCount,
      totalTime,
      averageResponseTime: this.responseTimes.length > 0
        ? this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length
        : 0,
      minResponseTime: Math.min(...this.responseTimes),
      maxResponseTime: Math.max(...this.responseTimes),
      p95ResponseTime: this.calculatePercentile(95),
      p99ResponseTime: this.calculatePercentile(99),
      requestsPerSecond: (totalRequests / totalTime) * 1000,
      errors: this.errors,
    };
  }

  /**
   * Print results
   */
  printResults(results: TestResults): void {
    console.log('Load Test Results');
    console.log('================');
    console.log(`Total Requests: ${results.totalRequests}`);
    console.log(`Successful: ${results.successfulRequests}`);
    console.log(`Failed: ${results.failedRequests}`);
    console.log(`Success Rate: ${((results.successfulRequests / results.totalRequests) * 100).toFixed(2)}%`);
    console.log('');
    console.log('Response Times (ms)');
    console.log(`Average: ${results.averageResponseTime.toFixed(2)}`);
    console.log(`Min: ${results.minResponseTime}`);
    console.log(`Max: ${results.maxResponseTime}`);
    console.log(`P95: ${results.p95ResponseTime.toFixed(2)}`);
    console.log(`P99: ${results.p99ResponseTime.toFixed(2)}`);
    console.log('');
    console.log(`Requests/Second: ${results.requestsPerSecond.toFixed(2)}`);
    console.log(`Total Time: ${(results.totalTime / 1000).toFixed(2)}s`);

    if (Object.keys(results.errors).length > 0) {
      console.log('');
      console.log('Errors');
      Object.entries(results.errors).forEach(([error, count]) => {
        console.log(`${error}: ${count}`);
      });
    }
  }
}

// Run load test
async function main(): Promise<void> {
  const config: LoadTestConfig = {
    url: process.env.TEST_URL || 'http://localhost:3000',
    concurrency: parseInt(process.env.CONCURRENCY || '100'),
    duration: parseInt(process.env.DURATION || '60'),
    rampUp: parseInt(process.env.RAMP_UP || '10'),
    endpoints: [
      { path: '/health', method: 'GET' },
      { path: '/api/trpc/marketplace.getAll', method: 'GET' },
      { path: '/api/trpc/marketplace.getByCategory', method: 'GET' },
    ],
  };

  const tester = new LoadTester(config);

  try {
    const results = await tester.run();
    tester.printResults(results);

    // Exit with error code if failure rate is high
    if ((results.failedRequests / results.totalRequests) * 100 > 5) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Load test failed:', error);
    process.exit(1);
  }
}

main();
