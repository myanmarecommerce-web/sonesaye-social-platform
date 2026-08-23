/**
 * Gateway High Availability Service
 * Circuit breaker, retry strategy, and failover management
 */

import { TRPCError } from '@trpc/server';

/**
 * Circuit Breaker State
 */
export enum CircuitBreakerState {
  CLOSED = 'closed',
  OPEN = 'open',
  HALF_OPEN = 'half_open',
}

/**
 * Circuit Breaker
 */
export interface CircuitBreaker {
  serviceName: string;
  state: CircuitBreakerState;
  failureCount: number;
  successCount: number;
  lastFailureTime?: Date;
  nextRetryTime?: Date;
}

/**
 * Gateway High Availability Service
 */
export class GatewayHighAvailabilityService {
  private static circuitBreakers = new Map<string, CircuitBreaker>();
  private static readonly FAILURE_THRESHOLD = 5;
  private static readonly SUCCESS_THRESHOLD = 2;
  private static readonly TIMEOUT_DURATION = 60000; // 1 minute

  /**
   * Register circuit breaker
   */
  static async registerCircuitBreaker(serviceName: string): Promise<CircuitBreaker> {
    try {
      const breaker: CircuitBreaker = {
        serviceName,
        state: CircuitBreakerState.CLOSED,
        failureCount: 0,
        successCount: 0,
      };

      this.circuitBreakers.set(serviceName, breaker);

      return breaker;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register circuit breaker: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Record success
   */
  static async recordSuccess(serviceName: string): Promise<void> {
    try {
      const breaker = this.circuitBreakers.get(serviceName);
      if (!breaker) return;

      if (breaker.state === CircuitBreakerState.HALF_OPEN) {
        breaker.successCount++;

        if (breaker.successCount >= this.SUCCESS_THRESHOLD) {
          breaker.state = CircuitBreakerState.CLOSED;
          breaker.failureCount = 0;
          breaker.successCount = 0;
        }
      } else if (breaker.state === CircuitBreakerState.CLOSED) {
        breaker.failureCount = Math.max(0, breaker.failureCount - 1);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to record success: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Record failure
   */
  static async recordFailure(serviceName: string): Promise<void> {
    try {
      const breaker = this.circuitBreakers.get(serviceName);
      if (!breaker) return;

      breaker.failureCount++;
      breaker.lastFailureTime = new Date();

      if (breaker.failureCount >= this.FAILURE_THRESHOLD) {
        breaker.state = CircuitBreakerState.OPEN;
        breaker.nextRetryTime = new Date(Date.now() + this.TIMEOUT_DURATION);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to record failure: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check if service is available
   */
  static async isServiceAvailable(serviceName: string): Promise<boolean> {
    try {
      const breaker = this.circuitBreakers.get(serviceName);
      if (!breaker) return true;

      if (breaker.state === CircuitBreakerState.CLOSED) {
        return true;
      }

      if (breaker.state === CircuitBreakerState.OPEN) {
        // Check if we should try half-open
        if (breaker.nextRetryTime && new Date() >= breaker.nextRetryTime) {
          breaker.state = CircuitBreakerState.HALF_OPEN;
          breaker.successCount = 0;
          return true;
        }

        return false;
      }

      // HALF_OPEN state
      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to check service availability: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get circuit breaker status
   */
  static async getCircuitBreakerStatus(serviceName: string): Promise<CircuitBreaker | undefined> {
    try {
      return this.circuitBreakers.get(serviceName);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get circuit breaker status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all circuit breakers
   */
  static async getAllCircuitBreakers(): Promise<CircuitBreaker[]> {
    try {
      return Array.from(this.circuitBreakers.values());
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get circuit breakers: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalCircuitBreakers: number;
    closedBreakers: number;
    openBreakers: number;
    halfOpenBreakers: number;
  } {
    let closedBreakers = 0;
    let openBreakers = 0;
    let halfOpenBreakers = 0;

    for (const breaker of this.circuitBreakers.values()) {
      if (breaker.state === CircuitBreakerState.CLOSED) closedBreakers++;
      if (breaker.state === CircuitBreakerState.OPEN) openBreakers++;
      if (breaker.state === CircuitBreakerState.HALF_OPEN) halfOpenBreakers++;
    }

    return {
      totalCircuitBreakers: this.circuitBreakers.size,
      closedBreakers,
      openBreakers,
      halfOpenBreakers,
    };
  }
}

/**
 * Export singleton instance
 */
export const gatewayHighAvailabilityService = GatewayHighAvailabilityService;
