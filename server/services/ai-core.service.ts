/**
 * Sonesaye AI Core Service
 * EPIC 9 Phase A - AI Operating System Foundation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * AI Session
 */
export interface AISession {
  id: string;
  userId: string;
  agentType: string;
  status: 'active' | 'paused' | 'completed' | 'failed' | 'cancelled';
  context: Record<string, any>;
  metadata?: Record<string, any>;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  tokenCount: number;
  costUSD: number;
}

/**
 * AI Core Service
 */
export class AICoreService {
  private static sessions = new Map<string, AISession>();
  private static sessionIndex = new Map<string, string[]>();

  /**
   * Create AI session
   */
  static async createSession(
    userId: string,
    agentType: string,
    context: Record<string, any> = {}
  ): Promise<AISession> {
    try {
      const id = uuidv4();

      const session: AISession = {
        id,
        userId,
        agentType,
        status: 'active',
        context,
        startTime: new Date(),
        tokenCount: 0,
        costUSD: 0,
      };

      this.sessions.set(id, session);

      // Index by user ID
      const userSessions = this.sessionIndex.get(userId) || [];
      userSessions.push(id);
      this.sessionIndex.set(userId, userSessions);

      return session;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create AI session: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get session
   */
  static async getSession(sessionId: string): Promise<AISession | undefined> {
    try {
      return this.sessions.get(sessionId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get session: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update session context
   */
  static async updateContext(sessionId: string, context: Record<string, any>): Promise<void> {
    try {
      const session = this.sessions.get(sessionId);

      if (!session) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Session not found',
        });
      }

      session.context = { ...session.context, ...context };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update context: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * End session
   */
  static async endSession(sessionId: string, status: 'completed' | 'failed' | 'cancelled'): Promise<void> {
    try {
      const session = this.sessions.get(sessionId);

      if (!session) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Session not found',
        });
      }

      session.status = status;
      session.endTime = new Date();
      session.duration = Math.floor((session.endTime.getTime() - session.startTime.getTime()) / 1000);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to end session: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get user sessions
   */
  static async getUserSessions(userId: string): Promise<AISession[]> {
    try {
      const sessionIds = this.sessionIndex.get(userId) || [];

      return sessionIds
        .map((id) => this.sessions.get(id))
        .filter((session): session is AISession => session !== undefined);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get user sessions: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update token count
   */
  static async updateTokenCount(sessionId: string, inputTokens: number, outputTokens: number): Promise<void> {
    try {
      const session = this.sessions.get(sessionId);

      if (!session) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Session not found',
        });
      }

      const totalTokens = inputTokens + outputTokens;
      session.tokenCount += totalTokens;

      // Estimate cost (placeholder)
      const costPerToken = 0.000001; // $0.000001 per token
      session.costUSD += totalTokens * costPerToken;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update token count: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get session statistics
   */
  static getStatistics(): {
    totalSessions: number;
    activeSessions: number;
    completedSessions: number;
    failedSessions: number;
    totalTokens: number;
    totalCostUSD: number;
  } {
    const sessions = Array.from(this.sessions.values());

    return {
      totalSessions: sessions.length,
      activeSessions: sessions.filter((s) => s.status === 'active').length,
      completedSessions: sessions.filter((s) => s.status === 'completed').length,
      failedSessions: sessions.filter((s) => s.status === 'failed').length,
      totalTokens: sessions.reduce((sum, s) => sum + s.tokenCount, 0),
      totalCostUSD: sessions.reduce((sum, s) => sum + s.costUSD, 0),
    };
  }
}

/**
 * Export singleton instance
 */
export const aiCoreService = AICoreService;
