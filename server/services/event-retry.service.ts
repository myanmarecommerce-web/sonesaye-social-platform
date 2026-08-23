/**
 * Event Retry Management Service
 * Handle event retries with configurable policies
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Retry Configuration
 */
export interface RetryConfig {
  policy: string;
  maxRetries: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

/**
 * Retry Entry
 */
export interface RetryEntry {
  id: string;
  eventId: string;
  retryCount: number;
  nextRetryAt: Date;
  createdAt: Date;
}

/**
 * Event Retry Service
 */
export class EventRetryService {
  private static retryQueue = new Map<string, RetryEntry>();
  private static defaultConfig: RetryConfig = {
    policy: 'exponential',
    maxRetries: 3,
    initialDelay: 1000,
    maxDelay: 60000,
    backoffMultiplier: 2,
  };

  /**
   * Schedule retry
   */
  static async scheduleRetry(
    eventId: string,
    retryCount: number,
    config: Partial<RetryConfig> = {}
  ): Promise<RetryEntry> {
    try {
      const finalConfig = { ...this.defaultConfig, ...config };

      if (retryCount >= finalConfig.maxRetries) {
        throw new Error('Max retries exceeded');
      }

      const delay = this.calculateDelay(retryCount, finalConfig);
      const nextRetryAt = new Date(Date.now() + delay);

      const id = uuidv4();
      const entry: RetryEntry = {
        id,
        eventId,
        retryCount,
        nextRetryAt,
        createdAt: new Date(),
      };

      this.retryQueue.set(id, entry);

      return entry;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to schedule retry: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get pending retries
   */
  static async getPendingRetries(): Promise<RetryEntry[]> {
    try {
      const now = new Date();
      const pending: RetryEntry[] = [];

      for (const entry of this.retryQueue.values()) {
        if (entry.nextRetryAt <= now) {
          pending.push(entry);
        }
      }

      return pending;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get pending retries: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Remove retry
   */
  static async removeRetry(retryId: string): Promise<void> {
    try {
      this.retryQueue.delete(retryId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to remove retry: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Calculate delay based on retry policy
   */
  private static calculateDelay(retryCount: number, config: RetryConfig): number {
    let delay = config.initialDelay;

    switch (config.policy) {
      case 'exponential':
        delay = config.initialDelay * Math.pow(config.backoffMultiplier, retryCount);
        break;
      case 'linear':
        delay = config.initialDelay * (retryCount + 1);
        break;
      case 'fixed':
        delay = config.initialDelay;
        break;
      default:
        delay = config.initialDelay;
    }

    return Math.min(delay, config.maxDelay);
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRetries: number;
    pendingRetries: number;
  } {
    const now = new Date();
    let pendingRetries = 0;

    for (const entry of this.retryQueue.values()) {
      if (entry.nextRetryAt <= now) {
        pendingRetries++;
      }
    }

    return {
      totalRetries: this.retryQueue.size,
      pendingRetries,
    };
  }
}

/**
 * Export singleton instance
 */
export const eventRetryService = EventRetryService;
