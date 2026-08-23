/**
 * API Security Service
 * Rate limiting, abuse detection, and security controls
 */

import { TRPCError } from '@trpc/server';

/**
 * Rate Limit Configuration
 */
export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerHour: number;
  requestsPerDay: number;
}

/**
 * API Security Service
 */
export class APISecurityService {
  private static requestCounts = new Map<string, { minute: number; hour: number; day: number; timestamps: number[] }>();
  private static blockedIPs = new Set<string>();
  private static suspiciousActivity = new Map<string, { count: number; lastSeen: Date }>();

  private static defaultRateLimit: RateLimitConfig = {
    requestsPerMinute: 60,
    requestsPerHour: 1000,
    requestsPerDay: 10000,
  };

  /**
   * Check rate limit
   */
  static async checkRateLimit(clientId: string, config: Partial<RateLimitConfig> = {}): Promise<boolean> {
    try {
      const finalConfig = { ...this.defaultRateLimit, ...config };
      const now = Date.now();
      const oneMinuteAgo = now - 60000;
      const oneHourAgo = now - 3600000;
      const oneDayAgo = now - 86400000;

      let counts = this.requestCounts.get(clientId);
      if (!counts) {
        counts = { minute: 0, hour: 0, day: 0, timestamps: [] };
        this.requestCounts.set(clientId, counts);
      }

      // Clean old timestamps
      counts.timestamps = counts.timestamps.filter((ts) => ts > oneDayAgo);

      // Count requests in each window
      const minuteCount = counts.timestamps.filter((ts) => ts > oneMinuteAgo).length;
      const hourCount = counts.timestamps.filter((ts) => ts > oneHourAgo).length;
      const dayCount = counts.timestamps.length;

      // Check limits
      if (minuteCount >= finalConfig.requestsPerMinute) return false;
      if (hourCount >= finalConfig.requestsPerHour) return false;
      if (dayCount >= finalConfig.requestsPerDay) return false;

      // Add current request
      counts.timestamps.push(now);
      counts.minute = minuteCount + 1;
      counts.hour = hourCount + 1;
      counts.day = dayCount + 1;

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Rate limit check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check IP reputation
   */
  static async checkIPReputation(ip: string): Promise<boolean> {
    try {
      // Check if IP is blocked
      if (this.blockedIPs.has(ip)) {
        return false;
      }

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `IP reputation check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Block IP
   */
  static async blockIP(ip: string): Promise<void> {
    try {
      this.blockedIPs.add(ip);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to block IP: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Unblock IP
   */
  static async unblockIP(ip: string): Promise<void> {
    try {
      this.blockedIPs.delete(ip);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to unblock IP: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Report suspicious activity
   */
  static async reportSuspiciousActivity(clientId: string): Promise<void> {
    try {
      let activity = this.suspiciousActivity.get(clientId);
      if (!activity) {
        activity = { count: 0, lastSeen: new Date() };
        this.suspiciousActivity.set(clientId, activity);
      }

      activity.count++;
      activity.lastSeen = new Date();

      // If too many suspicious activities, block the client
      if (activity.count > 10) {
        // In production, trigger security alert
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to report suspicious activity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    trackedClients: number;
    blockedIPs: number;
    suspiciousClients: number;
  } {
    return {
      trackedClients: this.requestCounts.size,
      blockedIPs: this.blockedIPs.size,
      suspiciousClients: this.suspiciousActivity.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const apiSecurityService = APISecurityService;
