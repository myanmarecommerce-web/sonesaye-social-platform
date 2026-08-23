/**
 * Security Monitoring Service
 * Track security events and audit logs
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Security Event
 */
export interface SecurityEvent {
  id: string;
  eventType: string;
  userId?: string;
  clientId?: string;
  ip?: string;
  details: string;
  severity: string;
  timestamp: Date;
}

/**
 * Security Monitoring Service
 */
export class SecurityMonitoringService {
  private static securityEvents: SecurityEvent[] = [];
  private static failedAuthAttempts = new Map<string, { count: number; lastAttempt: Date }>();
  private static failedAuthzAttempts = new Map<string, { count: number; lastAttempt: Date }>();

  /**
   * Log security event
   */
  static async logSecurityEvent(
    eventType: string,
    details: string,
    severity: string = 'medium',
    userId?: string,
    clientId?: string,
    ip?: string
  ): Promise<SecurityEvent> {
    try {
      const id = uuidv4();
      const event: SecurityEvent = {
        id,
        eventType,
        userId,
        clientId,
        ip,
        details,
        severity,
        timestamp: new Date(),
      };

      this.securityEvents.push(event);

      // Keep only last 10000 events
      if (this.securityEvents.length > 10000) {
        this.securityEvents = this.securityEvents.slice(-10000);
      }

      return event;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to log security event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Track failed authentication
   */
  static async trackFailedAuthentication(userId: string): Promise<void> {
    try {
      let attempt = this.failedAuthAttempts.get(userId);
      if (!attempt) {
        attempt = { count: 0, lastAttempt: new Date() };
        this.failedAuthAttempts.set(userId, attempt);
      }

      attempt.count++;
      attempt.lastAttempt = new Date();

      // Log security event
      await this.logSecurityEvent(
        'failed_authentication',
        `Failed authentication attempt for user ${userId}`,
        attempt.count > 3 ? 'high' : 'medium',
        userId
      );
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to track failed authentication: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Track failed authorization
   */
  static async trackFailedAuthorization(userId: string, resource: string): Promise<void> {
    try {
      const key = `${userId}:${resource}`;
      let attempt = this.failedAuthzAttempts.get(key);
      if (!attempt) {
        attempt = { count: 0, lastAttempt: new Date() };
        this.failedAuthzAttempts.set(key, attempt);
      }

      attempt.count++;
      attempt.lastAttempt = new Date();

      // Log security event
      await this.logSecurityEvent(
        'failed_authorization',
        `Failed authorization attempt for user ${userId} on resource ${resource}`,
        attempt.count > 5 ? 'high' : 'medium',
        userId
      );
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to track failed authorization: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get security events
   */
  static async getSecurityEvents(limit: number = 100, severity?: string): Promise<SecurityEvent[]> {
    try {
      let events = this.securityEvents;

      if (severity) {
        events = events.filter((e) => e.severity === severity);
      }

      return events.slice(-limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get security events: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get failed authentication attempts
   */
  static async getFailedAuthenticationAttempts(userId: string): Promise<number> {
    try {
      const attempt = this.failedAuthAttempts.get(userId);
      return attempt ? attempt.count : 0;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get authentication attempts: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalSecurityEvents: number;
    criticalEvents: number;
    highSeverityEvents: number;
    failedAuthAttempts: number;
    failedAuthzAttempts: number;
  } {
    let criticalEvents = 0;
    let highSeverityEvents = 0;

    for (const event of this.securityEvents) {
      if (event.severity === 'critical') criticalEvents++;
      if (event.severity === 'high') highSeverityEvents++;
    }

    return {
      totalSecurityEvents: this.securityEvents.length,
      criticalEvents,
      highSeverityEvents,
      failedAuthAttempts: this.failedAuthAttempts.size,
      failedAuthzAttempts: this.failedAuthzAttempts.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const securityMonitoringService = SecurityMonitoringService;
