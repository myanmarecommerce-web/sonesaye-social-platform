/**
 * Sonesaye AI Context Manager Service
 * EPIC 9 Phase A - AI Operating System Foundation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Context Entry
 */
export interface ContextEntry {
  id: string;
  sessionId: string;
  type: string;
  data: Record<string, any>;
  priority: number;
  ttl?: number;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * AI Context Manager Service
 */
export class AIContextManager {
  private static contexts = new Map<string, ContextEntry>();
  private static sessionContexts = new Map<string, string[]>();

  /**
   * Add context
   */
  static async addContext(
    sessionId: string,
    type: string,
    data: Record<string, any>,
    priority: number = 0,
    ttl?: number
  ): Promise<ContextEntry> {
    try {
      const id = uuidv4();
      const now = new Date();
      const expiresAt = ttl ? new Date(now.getTime() + ttl * 1000) : undefined;

      const entry: ContextEntry = {
        id,
        sessionId,
        type,
        data,
        priority,
        ttl,
        expiresAt,
        createdAt: now,
        updatedAt: now,
      };

      this.contexts.set(id, entry);

      // Index by session
      const sessionContexts = this.sessionContexts.get(sessionId) || [];
      sessionContexts.push(id);
      this.sessionContexts.set(sessionId, sessionContexts);

      return entry;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to add context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get context
   */
  static async getContext(contextId: string): Promise<ContextEntry | undefined> {
    try {
      const entry = this.contexts.get(contextId);

      if (!entry) {
        return undefined;
      }

      // Check if expired
      if (entry.expiresAt && entry.expiresAt < new Date()) {
        this.contexts.delete(contextId);

        return undefined;
      }

      return entry;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get session context
   */
  static async getSessionContext(sessionId: string): Promise<ContextEntry[]> {
    try {
      const contextIds = this.sessionContexts.get(sessionId) || [];
      const now = new Date();

      const entries: ContextEntry[] = [];

      for (const id of contextIds) {
        const entry = this.contexts.get(id);

        if (!entry) {
          continue;
        }

        // Remove expired entries
        if (entry.expiresAt && entry.expiresAt < now) {
          this.contexts.delete(id);

          continue;
        }

        entries.push(entry);
      }

      // Sort by priority (highest first)
      entries.sort((a, b) => b.priority - a.priority);

      return entries;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get session context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update context
   */
  static async updateContext(contextId: string, data: Record<string, any>): Promise<void> {
    try {
      const entry = this.contexts.get(contextId);

      if (!entry) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Context not found',
        });
      }

      entry.data = { ...entry.data, ...data };
      entry.updatedAt = new Date();
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Delete context
   */
  static async deleteContext(contextId: string): Promise<void> {
    try {
      const entry = this.contexts.get(contextId);

      if (!entry) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Context not found',
        });
      }

      this.contexts.delete(contextId);

      // Remove from session index
      const sessionContexts = this.sessionContexts.get(entry.sessionId) || [];
      const index = sessionContexts.indexOf(contextId);

      if (index > -1) {
        sessionContexts.splice(index, 1);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to delete context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Clear session context
   */
  static async clearSessionContext(sessionId: string): Promise<void> {
    try {
      const contextIds = this.sessionContexts.get(sessionId) || [];

      for (const id of contextIds) {
        this.contexts.delete(id);
      }

      this.sessionContexts.delete(sessionId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to clear session context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalContexts: number;
    activeSessions: number;
    avgContextPerSession: number;
  } {
    const contexts = Array.from(this.contexts.values());

    return {
      totalContexts: contexts.length,
      activeSessions: this.sessionContexts.size,
      avgContextPerSession: this.sessionContexts.size > 0 ? contexts.length / this.sessionContexts.size : 0,
    };
  }
}

/**
 * Export singleton instance
 */
export const aiContextManager = AIContextManager;
