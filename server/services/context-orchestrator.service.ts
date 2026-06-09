/**
 * Context Orchestrator Service
 *
 * Builds unified AI context from multiple sources.
 */

import { ConversationContextService, ConversationContext } from "./conversation-context.service";
import { SessionMemoryService, SessionMemory } from "./session-memory.service";
import { LongTermMemoryService, UserMemory } from "./long-term-memory.service";

export interface UserInterestGraph {
  userId: string;
  interests: Record<string, number>;
  topInterests: Array<{ topic: string; score: number }>;
  followedTopics: string[];
}

export interface UnifiedAIContext {
  userId: string;
  conversationId: string;
  sessionId: string;
  conversationHistory: Array<{ role: string; content: string }>;
  currentTopic: string | null;
  activeEntities: string[];
  currentIntent: string | null;
  recentlyViewed: string[];
  userPreferences: Record<string, unknown>;
  userInterests: Record<string, number>;
  topInterests: Array<{ topic: string; score: number }>;
  followedTopics: string[];
  createdAt: number;
  contextQuality: number; // 0-100
}

/**
 * Context Orchestrator Service
 */
export class ContextOrchestratorService {
  constructor(
    private conversationService: ConversationContextService,
    private sessionService: SessionMemoryService,
    private longTermService: LongTermMemoryService
  ) {}

  /**
   * Build unified AI context
   */
  buildContext(
    userId: string,
    conversationId: string,
    sessionId: string,
    interestGraph?: UserInterestGraph
  ): UnifiedAIContext | null {
    // Get conversation context
    const conversationContext = this.conversationService.getContext(conversationId);
    if (!conversationContext) return null;

    // Get session memory
    const sessionMemory = this.sessionService.getMemory(sessionId);
    if (!sessionMemory) return null;

    // Get long-term memory
    const longTermMemory = this.longTermService.getMemory(userId);

    // Build conversation history
    const conversationHistory = conversationContext.messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Extract top interests
    const topInterests = interestGraph
      ? Object.entries(interestGraph.interests)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 5)
          .map(([topic, score]) => ({ topic, score }))
      : [];

    // Calculate context quality
    const contextQuality = this.calculateContextQuality(
      conversationContext,
      sessionMemory,
      longTermMemory,
      interestGraph
    );

    return {
      userId,
      conversationId,
      sessionId,
      conversationHistory,
      currentTopic: conversationContext.activeTopic || sessionMemory.currentTopic,
      activeEntities: Array.from(conversationContext.activeEntities),
      currentIntent: conversationContext.currentIntent,
      recentlyViewed: sessionMemory.recentlyViewed,
      userPreferences: longTermMemory?.preferences || {},
      userInterests: interestGraph?.interests || {},
      topInterests,
      followedTopics: interestGraph?.followedTopics || [],
      createdAt: Date.now(),
      contextQuality,
    };
  }

  /**
   * Calculate context quality score
   */
  private calculateContextQuality(
    conversationContext: ConversationContext,
    sessionMemory: SessionMemory,
    longTermMemory: UserMemory | null,
    interestGraph?: UserInterestGraph
  ): number {
    let score = 0;

    // Conversation quality (0-30 points)
    if (conversationContext.messages.length > 0) score += 10;
    if (conversationContext.messages.length > 5) score += 10;
    if (conversationContext.messages.length > 10) score += 10;

    // Session quality (0-30 points)
    if (sessionMemory.currentTopic) score += 10;
    if (sessionMemory.recentlyViewed.length > 0) score += 10;
    if (sessionMemory.contextData && Object.keys(sessionMemory.contextData).length > 0) score += 10;

    // Long-term quality (0-20 points)
    if (longTermMemory) {
      if (Object.keys(longTermMemory.preferences).length > 0) score += 10;
      if (Object.keys(longTermMemory.interests).length > 0) score += 10;
    }

    // Interest graph quality (0-20 points)
    if (interestGraph) {
      if (interestGraph.interests && Object.keys(interestGraph.interests).length > 0) score += 10;
      if (interestGraph.followedTopics && interestGraph.followedTopics.length > 0) score += 10;
    }

    return Math.min(score, 100);
  }

  /**
   * Enrich context with additional data
   */
  enrichContext(context: UnifiedAIContext, enrichmentData: Record<string, unknown>): UnifiedAIContext {
    return {
      ...context,
      ...enrichmentData,
    };
  }

  /**
   * Compress context for efficiency
   */
  compressContext(context: UnifiedAIContext): UnifiedAIContext {
    return {
      ...context,
      conversationHistory: context.conversationHistory.slice(-5), // Keep last 5 messages
      recentlyViewed: context.recentlyViewed.slice(0, 10), // Keep top 10
      topInterests: context.topInterests.slice(0, 3), // Keep top 3
    };
  }

  /**
   * Get context summary
   */
  getContextSummary(context: UnifiedAIContext): {
    messageCount: number;
    topicCount: number;
    preferenceCount: number;
    interestCount: number;
    contextQuality: number;
  } {
    return {
      messageCount: context.conversationHistory.length,
      topicCount: context.activeEntities.length,
      preferenceCount: Object.keys(context.userPreferences).length,
      interestCount: Object.keys(context.userInterests).length,
      contextQuality: context.contextQuality,
    };
  }

  /**
   * Validate context completeness
   */
  validateContext(context: UnifiedAIContext): {
    isValid: boolean;
    missingElements: string[];
    warnings: string[];
  } {
    const missingElements: string[] = [];
    const warnings: string[] = [];

    // Check required elements
    if (!context.userId) missingElements.push("userId");
    if (!context.conversationId) missingElements.push("conversationId");
    if (!context.sessionId) missingElements.push("sessionId");

    // Check quality elements
    if (context.conversationHistory.length === 0) warnings.push("No conversation history");
    if (!context.currentTopic) warnings.push("No current topic");
    if (Object.keys(context.userPreferences).length === 0) warnings.push("No user preferences");
    if (context.contextQuality < 30) warnings.push("Low context quality");

    return {
      isValid: missingElements.length === 0,
      missingElements,
      warnings,
    };
  }

  /**
   * Export context for logging/debugging
   */
  exportContext(context: UnifiedAIContext): Record<string, unknown> {
    return {
      userId: context.userId,
      conversationId: context.conversationId,
      sessionId: context.sessionId,
      messageCount: context.conversationHistory.length,
      currentTopic: context.currentTopic,
      currentIntent: context.currentIntent,
      activeEntitiesCount: context.activeEntities.length,
      recentlyViewedCount: context.recentlyViewed.length,
      preferencesCount: Object.keys(context.userPreferences).length,
      interestsCount: Object.keys(context.userInterests).length,
      topInterests: context.topInterests,
      contextQuality: context.contextQuality,
      createdAt: context.createdAt,
    };
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalContextsBuilt: number;
    avgContextQuality: number;
    avgMessageCount: number;
    avgInterestCount: number;
  } {
    return {
      totalContextsBuilt: 0,
      avgContextQuality: 0,
      avgMessageCount: 0,
      avgInterestCount: 0,
    };
  }
}

// Export factory function
export function createContextOrchestratorService(
  conversationService: ConversationContextService,
  sessionService: SessionMemoryService,
  longTermService: LongTermMemoryService
): ContextOrchestratorService {
  return new ContextOrchestratorService(conversationService, sessionService, longTermService);
}
