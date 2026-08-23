/**
 * Shipping Audit Logging Service
 * Comprehensive audit trail for compliance and debugging
 */

import { TRPCError } from '@trpc/server';

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  shipmentId?: string;
  deliveryId?: string;
  action: string;
  actor: 'system' | 'user' | 'provider' | 'admin';
  actorId?: string;
  details: Record<string, any>;
  severity: 'info' | 'warning' | 'error' | 'critical';
  ipAddress?: string;
  userAgent?: string;
  timestamp: number;
}

/**
 * Shipping Audit Service
 */
export class ShippingAuditService {
  private static auditLogs: AuditLogEntry[] = [];

  /**
   * Log shipment created
   */
  static logShipmentCreated(
    shipmentId: string,
    orderId: string,
    provider: string,
    trackingNumber: string,
    userId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      shipmentId,
      action: 'shipment_created',
      actor: 'system',
      actorId: userId,
      details: {
        orderId,
        provider,
        trackingNumber,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log tracking updated
   */
  static logTrackingUpdated(
    shipmentId: string,
    trackingNumber: string,
    status: string,
    location?: string,
    details?: Record<string, any>
  ): void {
    this.log({
      shipmentId,
      action: 'tracking_updated',
      actor: 'provider',
      details: {
        trackingNumber,
        status,
        location,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log delivery scheduled
   */
  static logDeliveryScheduled(
    shipmentId: string,
    deliveryId: string,
    scheduledDate: number,
    details?: Record<string, any>
  ): void {
    this.log({
      shipmentId,
      deliveryId,
      action: 'delivery_scheduled',
      actor: 'system',
      details: {
        scheduledDate,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log delivery completed
   */
  static logDeliveryCompleted(
    shipmentId: string,
    deliveryId: string,
    recipientName: string,
    deliveryDate: number,
    details?: Record<string, any>
  ): void {
    this.log({
      shipmentId,
      deliveryId,
      action: 'delivery_completed',
      actor: 'provider',
      details: {
        recipientName,
        deliveryDate,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log delivery failed
   */
  static logDeliveryFailed(
    shipmentId: string,
    deliveryId: string,
    reason: string,
    attemptNumber: number,
    details?: Record<string, any>
  ): void {
    this.log({
      shipmentId,
      deliveryId,
      action: 'delivery_failed',
      actor: 'provider',
      details: {
        reason,
        attemptNumber,
        ...details,
      },
      severity: 'warning',
    });
  }

  /**
   * Log shipment cancelled
   */
  static logShipmentCancelled(
    shipmentId: string,
    reason: string,
    userId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      shipmentId,
      action: 'shipment_cancelled',
      actor: 'user',
      actorId: userId,
      details: {
        reason,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log address added
   */
  static logAddressAdded(
    userId: string,
    addressId: string,
    label: string,
    details?: Record<string, any>
  ): void {
    this.log({
      action: 'address_added',
      actor: 'user',
      actorId: userId,
      details: {
        addressId,
        label,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log address updated
   */
  static logAddressUpdated(
    userId: string,
    addressId: string,
    changes: Record<string, any>
  ): void {
    this.log({
      action: 'address_updated',
      actor: 'user',
      actorId: userId,
      details: {
        addressId,
        changes,
      },
      severity: 'info',
    });
  }

  /**
   * Log address deleted
   */
  static logAddressDeleted(userId: string, addressId: string): void {
    this.log({
      action: 'address_deleted',
      actor: 'user',
      actorId: userId,
      details: {
        addressId,
      },
      severity: 'info',
    });
  }

  /**
   * Log rate calculation
   */
  static logRateCalculation(
    provider: string,
    weight: number,
    fromCity: string,
    toCity: string,
    cost: number,
    details?: Record<string, any>
  ): void {
    this.log({
      action: 'rate_calculated',
      actor: 'system',
      details: {
        provider,
        weight,
        fromCity,
        toCity,
        cost,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log provider health check
   */
  static logProviderHealthCheck(provider: string, isHealthy: boolean, details?: Record<string, any>): void {
    this.log({
      action: 'provider_health_check',
      actor: 'system',
      details: {
        provider,
        isHealthy,
        ...details,
      },
      severity: isHealthy ? 'info' : 'warning',
    });
  }

  /**
   * Log webhook received
   */
  static logWebhookReceived(
    provider: string,
    eventType: string,
    trackingNumber?: string,
    details?: Record<string, any>
  ): void {
    this.log({
      action: 'webhook_received',
      actor: 'provider',
      details: {
        provider,
        eventType,
        trackingNumber,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log webhook processing error
   */
  static logWebhookError(
    provider: string,
    eventType: string,
    error: string,
    details?: Record<string, any>
  ): void {
    this.log({
      action: 'webhook_error',
      actor: 'provider',
      details: {
        provider,
        eventType,
        error,
        ...details,
      },
      severity: 'error',
    });
  }

  /**
   * Log suspicious activity
   */
  static logSuspiciousActivity(
    activity: string,
    userId?: string,
    details?: Record<string, any>
  ): void {
    this.log({
      action: 'suspicious_activity',
      actor: 'system',
      actorId: userId,
      details: {
        activity,
        ...details,
      },
      severity: 'warning',
    });
  }

  /**
   * Log security event
   */
  static logSecurityEvent(
    event: string,
    severity: 'info' | 'warning' | 'error' | 'critical',
    userId?: string,
    details?: Record<string, any>
  ): void {
    this.log({
      action: event,
      actor: 'system',
      actorId: userId,
      details,
      severity,
    });
  }

  /**
   * Internal logging method
   */
  private static log(entry: Partial<AuditLogEntry>): void {
    const logEntry: AuditLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      severity: 'info',
      ...entry,
    } as AuditLogEntry;

    // Add to in-memory log (would be persisted to database in production)
    this.auditLogs.push(logEntry);

    // Keep only last 10000 entries in memory
    if (this.auditLogs.length > 10000) {
      this.auditLogs = this.auditLogs.slice(-10000);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[SHIPPING AUDIT] ${logEntry.action}:`, logEntry.details);
    }
  }

  /**
   * Get audit logs
   */
  static getAuditLogs(
    filters?: {
      shipmentId?: string;
      action?: string;
      actor?: string;
      startTime?: number;
      endTime?: number;
      limit?: number;
    }
  ): AuditLogEntry[] {
    let logs = [...this.auditLogs];

    if (filters?.shipmentId) {
      logs = logs.filter((l) => l.shipmentId === filters.shipmentId);
    }

    if (filters?.action) {
      logs = logs.filter((l) => l.action === filters.action);
    }

    if (filters?.actor) {
      logs = logs.filter((l) => l.actor === filters.actor);
    }

    if (filters?.startTime) {
      logs = logs.filter((l) => l.timestamp >= filters.startTime!);
    }

    if (filters?.endTime) {
      logs = logs.filter((l) => l.timestamp <= filters.endTime!);
    }

    // Sort by timestamp descending
    logs.sort((a, b) => b.timestamp - a.timestamp);

    // Apply limit
    if (filters?.limit) {
      logs = logs.slice(0, filters.limit);
    }

    return logs;
  }

  /**
   * Clear old logs
   */
  static clearOldLogs(olderThanMs: number): number {
    const cutoffTime = Date.now() - olderThanMs;
    const beforeCount = this.auditLogs.length;
    this.auditLogs = this.auditLogs.filter((l) => l.timestamp > cutoffTime);
    return beforeCount - this.auditLogs.length;
  }
}

/**
 * Export singleton instance
 */
export const shippingAuditService = ShippingAuditService;
