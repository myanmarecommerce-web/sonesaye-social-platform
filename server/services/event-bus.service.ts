/**
 * Event Bus Service
 * Platform-wide event publishing and subscription
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Platform Event
 */
export interface PlatformEvent {
  id: string;
  eventType: string;
  status: string;
  priority: string;
  sourceModule: string;
  targetModule?: string;
  payload: Record<string, any>;
  metadata: Record<string, any>;
  version: number;
  retryCount: number;
  maxRetries: number;
  createdAt: Date;
  processedAt?: Date;
  failedAt?: Date;
}

/**
 * Event Subscriber
 */
export interface EventSubscriber {
  id: string;
  eventType: string;
  subscriberModule: string;
  handlerName: string;
  isActive: boolean;
  priority: string;
}

/**
 * Event Bus Service
 */
export class EventBusService {
  private static events = new Map<string, PlatformEvent>();
  private static subscribers = new Map<string, EventSubscriber[]>();
  private static eventQueue: PlatformEvent[] = [];
  private static processingQueue = false;

  /**
   * Publish event
   */
  static async publishEvent(
    eventType: string,
    sourceModule: string,
    payload: Record<string, any>,
    priority: string = 'normal',
    targetModule?: string
  ): Promise<PlatformEvent> {
    try {
      const id = uuidv4();
      const event: PlatformEvent = {
        id,
        eventType,
        status: 'pending',
        priority,
        sourceModule,
        targetModule,
        payload,
        metadata: {
          publishedAt: new Date().toISOString(),
          publisher: sourceModule,
        },
        version: 1,
        retryCount: 0,
        maxRetries: 3,
        createdAt: new Date(),
      };

      this.events.set(id, event);
      this.eventQueue.push(event);

      // Start processing if not already running
      if (!this.processingQueue) {
        this.processEventQueue();
      }

      return event;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to publish event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Subscribe to event
   */
  static async subscribeToEvent(
    eventType: string,
    subscriberModule: string,
    handlerName: string,
    priority: string = 'normal'
  ): Promise<EventSubscriber> {
    try {
      const id = uuidv4();
      const subscriber: EventSubscriber = {
        id,
        eventType,
        subscriberModule,
        handlerName,
        isActive: true,
        priority,
      };

      if (!this.subscribers.has(eventType)) {
        this.subscribers.set(eventType, []);
      }

      this.subscribers.get(eventType)!.push(subscriber);

      return subscriber;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to subscribe to event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get subscribers for event
   */
  static async getSubscribers(eventType: string): Promise<EventSubscriber[]> {
    try {
      return this.subscribers.get(eventType) || [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get subscribers: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Process event queue
   */
  private static async processEventQueue(): Promise<void> {
    this.processingQueue = true;

    while (this.eventQueue.length > 0) {
      const event = this.eventQueue.shift();
      if (!event) break;

      try {
        const subscribers = this.subscribers.get(event.eventType) || [];

        for (const subscriber of subscribers) {
          if (!subscriber.isActive) continue;

          try {
            // In production, call actual handler
            event.status = 'completed';
            event.processedAt = new Date();
          } catch (error) {
            event.status = 'failed';
            event.failedAt = new Date();
            event.retryCount++;

            if (event.retryCount < event.maxRetries) {
              this.eventQueue.push(event);
            }
          }
        }

        this.events.set(event.id, event);
      } catch (error) {
        console.error('Error processing event:', error);
      }
    }

    this.processingQueue = false;
  }

  /**
   * Get event
   */
  static async getEvent(eventId: string): Promise<PlatformEvent | undefined> {
    try {
      return this.events.get(eventId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalEvents: number;
    pendingEvents: number;
    completedEvents: number;
    failedEvents: number;
    totalSubscribers: number;
  } {
    let pendingEvents = 0;
    let completedEvents = 0;
    let failedEvents = 0;

    for (const event of this.events.values()) {
      if (event.status === 'pending') pendingEvents++;
      else if (event.status === 'completed') completedEvents++;
      else if (event.status === 'failed') failedEvents++;
    }

    let totalSubscribers = 0;
    for (const subscribers of this.subscribers.values()) {
      totalSubscribers += subscribers.length;
    }

    return {
      totalEvents: this.events.size,
      pendingEvents,
      completedEvents,
      failedEvents,
      totalSubscribers,
    };
  }
}

/**
 * Export singleton instance
 */
export const eventBusService = EventBusService;
