/**
 * Data Platform Service
 * EPIC 8 - Enterprise Data Platform & Analytics Foundation
 * Phases 1-3: Architecture, Source Registry, Canonical Event Model
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Canonical Analytics Event
 */
export interface CanonicalAnalyticsEvent {
  id: string;
  eventName: string;
  eventCategory: string;
  eventVersion: number;
  occurredAt: Date;
  receivedAt: Date;
  actorId?: string;
  sessionId?: string;
  deviceId?: string;
  correlationId?: string;
  causationId?: string;
  sourceService: string;
  tenantId?: string;
  country?: string;
  region?: string;
  language?: string;
  timezone?: string;
  currency?: string;
  entityType?: string;
  entityId?: string;
  privacyClassification: string;
  consentContext?: Record<string, any>;
  payload: Record<string, any>;
  metadata?: Record<string, any>;
}

/**
 * Data Source Registry
 */
export interface DataSourceRegistry {
  id: string;
  sourceType: string;
  name: string;
  description?: string;
  ownerDomain: string;
  dataClassification: string;
  schemaVersion: number;
  region?: string;
  retentionDays?: number;
  ingestionMode: string;
  healthStatus: string;
  allowedConsumers?: string[];
  metadata?: Record<string, any>;
  active: boolean;
}

/**
 * Data Platform Service
 */
export class DataPlatformService {
  private static dataSources = new Map<string, DataSourceRegistry>();
  private static analyticsEvents: CanonicalAnalyticsEvent[] = [];
  private static eventIndex = new Map<string, CanonicalAnalyticsEvent>();

  /**
   * Register data source
   */
  static async registerDataSource(
    sourceType: string,
    name: string,
    ownerDomain: string,
    dataClassification: string,
    ingestionMode: string
  ): Promise<DataSourceRegistry> {
    try {
      const id = uuidv4();

      const source: DataSourceRegistry = {
        id,
        sourceType,
        name,
        ownerDomain,
        dataClassification,
        schemaVersion: 1,
        ingestionMode,
        healthStatus: 'unknown',
        active: true,
      };

      this.dataSources.set(id, source);

      return source;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register data source: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get data source
   */
  static async getDataSource(sourceId: string): Promise<DataSourceRegistry | undefined> {
    try {
      return this.dataSources.get(sourceId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get data source: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * List data sources
   */
  static async listDataSources(): Promise<DataSourceRegistry[]> {
    try {
      return Array.from(this.dataSources.values());
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to list data sources: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Ingest canonical event
   */
  static async ingestCanonicalEvent(event: Omit<CanonicalAnalyticsEvent, 'id' | 'receivedAt'>): Promise<CanonicalAnalyticsEvent> {
    try {
      const id = uuidv4();
      const now = new Date();

      const canonicalEvent: CanonicalAnalyticsEvent = {
        ...event,
        id,
        receivedAt: now,
      };

      this.analyticsEvents.push(canonicalEvent);
      this.eventIndex.set(id, canonicalEvent);

      return canonicalEvent;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to ingest canonical event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get event by ID
   */
  static async getEvent(eventId: string): Promise<CanonicalAnalyticsEvent | undefined> {
    try {
      return this.eventIndex.get(eventId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Query events by criteria
   */
  static async queryEvents(criteria: {
    eventName?: string;
    sourceService?: string;
    tenantId?: string;
    limit?: number;
  }): Promise<CanonicalAnalyticsEvent[]> {
    try {
      let results = this.analyticsEvents;

      if (criteria.eventName) {
        results = results.filter((e) => e.eventName === criteria.eventName);
      }

      if (criteria.sourceService) {
        results = results.filter((e) => e.sourceService === criteria.sourceService);
      }

      if (criteria.tenantId) {
        results = results.filter((e) => e.tenantId === criteria.tenantId);
      }

      const limit = criteria.limit || 100;

      return results.slice(-limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to query events: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalDataSources: number;
    totalEvents: number;
    eventsByService: Record<string, number>;
  } {
    const eventsByService: Record<string, number> = {};

    for (const event of this.analyticsEvents) {
      eventsByService[event.sourceService] = (eventsByService[event.sourceService] || 0) + 1;
    }

    return {
      totalDataSources: this.dataSources.size,
      totalEvents: this.analyticsEvents.length,
      eventsByService,
    };
  }
}

/**
 * Export singleton instance
 */
export const dataPlatformService = DataPlatformService;
