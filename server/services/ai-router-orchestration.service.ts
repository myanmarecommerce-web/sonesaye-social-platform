import { z } from "zod";

/**
 * AI Router Service
 * Central orchestration for Ask Sonesaye platform-wide intelligence
 */

export interface AIRequest {
  userId: string;
  query: string;
  context?: Record<string, any>;
  mode?: "search" | "discovery" | "recommendation" | "memory" | "reasoning" | "hybrid";
  metadata?: Record<string, any>;
}

export interface RoutingDecision {
  requestId: string;
  intent: string;
  capabilities: string[];
  confidence: number;
  reasoning: string;
  executionPlan: ExecutionStep[];
}

export interface ExecutionStep {
  stepId: string;
  capability: string;
  input: Record<string, any>;
  priority: number;
  timeout: number;
  retryable: boolean;
}

export interface AIResponse {
  requestId: string;
  answer: string;
  sources: Array<{
    id: string;
    type: string;
    title: string;
    confidence: number;
  }>;
  reasoning: string;
  suggestions: string[];
  confidence: number;
  executionTime: number;
  mode: string;
}

export interface RoutingMetrics {
  totalRequests: number;
  successfulRoutes: number;
  failedRoutes: number;
  avgRoutingTime: number;
  capabilityUsage: Record<string, number>;
  intentDistribution: Record<string, number>;
  modeDistribution: Record<string, number>;
}

export function createAIRouterService() {
  const requestHistory: Array<{
    requestId: string;
    timestamp: number;
    intent: string;
    capabilities: string[];
    success: boolean;
    executionTime: number;
  }> = [];

  const metrics: RoutingMetrics = {
    totalRequests: 0,
    successfulRoutes: 0,
    failedRoutes: 0,
    avgRoutingTime: 0,
    capabilityUsage: {},
    intentDistribution: {},
    modeDistribution: {},
  };

  /**
   * Route a user request to appropriate capabilities
   */
  function routeRequest(request: AIRequest): RoutingDecision {
    const requestId = `route_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    // Detect intent from query
    const intent = detectIntent(request.query);

    // Select capabilities based on intent
    const capabilities = selectCapabilities(intent, request.mode || "hybrid");

    // Build execution plan
    const executionPlan = buildExecutionPlan(intent, capabilities, request);

    // Calculate confidence
    const confidence = calculateRoutingConfidence(intent, capabilities);

    // Record routing decision
    const decision: RoutingDecision = {
      requestId,
      intent,
      capabilities,
      confidence,
      reasoning: generateRoutingReasoning(intent, capabilities),
      executionPlan,
    };

    // Track metrics
    const executionTime = Date.now() - startTime;
    recordRoutingMetrics(intent, capabilities, true, executionTime, request.mode || "hybrid");

    return decision;
  }

  /**
   * Detect user intent from query
   */
  function detectIntent(query: string): string {
    const lowerQuery = query.toLowerCase();

    // Search intents
    if (
      lowerQuery.includes("find") ||
      lowerQuery.includes("search") ||
      lowerQuery.includes("look for")
    ) {
      return "search";
    }

    // Discovery intents
    if (
      lowerQuery.includes("discover") ||
      lowerQuery.includes("explore") ||
      lowerQuery.includes("show me")
    ) {
      return "discovery";
    }

    // Recommendation intents
    if (
      lowerQuery.includes("recommend") ||
      lowerQuery.includes("suggest") ||
      lowerQuery.includes("what should")
    ) {
      return "recommendation";
    }

    // Memory intents
    if (
      lowerQuery.includes("remember") ||
      lowerQuery.includes("my") ||
      lowerQuery.includes("i like")
    ) {
      return "memory";
    }

    // Reasoning intents
    if (
      lowerQuery.includes("why") ||
      lowerQuery.includes("how") ||
      lowerQuery.includes("explain")
    ) {
      return "reasoning";
    }

    // Default to hybrid
    return "hybrid";
  }

  /**
   * Select capabilities based on intent
   */
  function selectCapabilities(intent: string, mode: string): string[] {
    const capabilities: string[] = [];

    // Always include search
    capabilities.push("search");

    // Add based on intent
    switch (intent) {
      case "search":
        capabilities.push("search_index");
        break;
      case "discovery":
        capabilities.push("discovery", "arts_culture");
        break;
      case "recommendation":
        capabilities.push("personalization", "recommendations");
        break;
      case "memory":
        capabilities.push("memory", "context");
        break;
      case "reasoning":
        capabilities.push("reasoning", "knowledge");
        break;
      case "hybrid":
        capabilities.push(
          "personalization",
          "recommendations",
          "memory",
          "reasoning",
          "knowledge"
        );
        break;
    }

    // Add mode-specific capabilities
    switch (mode) {
      case "search":
        if (!capabilities.includes("search_index")) capabilities.push("search_index");
        break;
      case "discovery":
        if (!capabilities.includes("discovery")) capabilities.push("discovery");
        break;
      case "recommendation":
        if (!capabilities.includes("recommendations")) capabilities.push("recommendations");
        break;
      case "memory":
        if (!capabilities.includes("memory")) capabilities.push("memory");
        break;
      case "reasoning":
        if (!capabilities.includes("reasoning")) capabilities.push("reasoning");
        break;
    }

    return [...new Set(capabilities)];
  }

  /**
   * Build execution plan for capabilities
   */
  function buildExecutionPlan(intent: string, capabilities: string[], request: AIRequest): ExecutionStep[] {
    const steps: ExecutionStep[] = [];
    let priority = 100;

    // Search step
    if (capabilities.includes("search") || capabilities.includes("search_index")) {
      steps.push({
        stepId: `step_search_${Date.now()}`,
        capability: "search",
        input: { query: request.query, context: request.context },
        priority,
        timeout: 5000,
        retryable: true,
      });
      priority -= 10;
    }

    // Personalization step
    if (capabilities.includes("personalization")) {
      steps.push({
        stepId: `step_personalization_${Date.now()}`,
        capability: "personalization",
        input: { userId: request.userId, query: request.query },
        priority,
        timeout: 3000,
        retryable: true,
      });
      priority -= 10;
    }

    // Memory step
    if (capabilities.includes("memory")) {
      steps.push({
        stepId: `step_memory_${Date.now()}`,
        capability: "memory",
        input: { userId: request.userId, query: request.query },
        priority,
        timeout: 2000,
        retryable: true,
      });
      priority -= 10;
    }

    // Reasoning step
    if (capabilities.includes("reasoning") || capabilities.includes("knowledge")) {
      steps.push({
        stepId: `step_reasoning_${Date.now()}`,
        capability: "reasoning",
        input: { query: request.query, evidence: [] },
        priority,
        timeout: 5000,
        retryable: true,
      });
      priority -= 10;
    }

    // Recommendations step
    if (capabilities.includes("recommendations")) {
      steps.push({
        stepId: `step_recommendations_${Date.now()}`,
        capability: "recommendations",
        input: { userId: request.userId, query: request.query },
        priority,
        timeout: 3000,
        retryable: true,
      });
      priority -= 10;
    }

    // Sort by priority (higher first)
    return steps.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Calculate routing confidence
   */
  function calculateRoutingConfidence(intent: string, capabilities: string[]): number {
    let confidence = 0.5; // Base confidence

    // Boost for clear intent
    if (
      ["search", "discovery", "recommendation", "memory", "reasoning"].includes(intent)
    ) {
      confidence += 0.2;
    }

    // Boost for multiple capabilities
    confidence += Math.min(capabilities.length * 0.05, 0.2);

    return Math.min(confidence, 1.0);
  }

  /**
   * Generate reasoning for routing decision
   */
  function generateRoutingReasoning(intent: string, capabilities: string[]): string {
    return `Detected intent: ${intent}. Selected capabilities: ${capabilities.join(", ")}. This routing will provide comprehensive coverage for the user's request.`;
  }

  /**
   * Record routing metrics
   */
  function recordRoutingMetrics(
    intent: string,
    capabilities: string[],
    success: boolean,
    executionTime: number,
    mode: string
  ): void {
    metrics.totalRequests++;

    if (success) {
      metrics.successfulRoutes++;
    } else {
      metrics.failedRoutes++;
    }

    // Update average routing time
    metrics.avgRoutingTime =
      (metrics.avgRoutingTime * (metrics.totalRequests - 1) + executionTime) /
      metrics.totalRequests;

    // Track capability usage
    capabilities.forEach((cap) => {
      metrics.capabilityUsage[cap] = (metrics.capabilityUsage[cap] || 0) + 1;
    });

    // Track intent distribution
    metrics.intentDistribution[intent] = (metrics.intentDistribution[intent] || 0) + 1;

    // Track mode distribution
    metrics.modeDistribution[mode] = (metrics.modeDistribution[mode] || 0) + 1;

    // Record in history
    requestHistory.push({
      requestId: `route_${Date.now()}`,
      timestamp: Date.now(),
      intent,
      capabilities,
      success,
      executionTime,
    });

    // Keep history size manageable
    if (requestHistory.length > 10000) {
      requestHistory.splice(0, requestHistory.length - 10000);
    }
  }

  /**
   * Get routing metrics
   */
  function getMetrics(): RoutingMetrics {
    return { ...metrics };
  }

  /**
   * Get routing history
   */
  function getHistory(limit: number = 100): typeof requestHistory {
    return requestHistory.slice(-limit);
  }

  /**
   * Get capability usage statistics
   */
  function getCapabilityStats(): Record<string, { usage: number; percentage: number }> {
    const stats: Record<string, { usage: number; percentage: number }> = {};
    const totalUsage = Object.values(metrics.capabilityUsage).reduce((a, b) => a + b, 0);

    Object.entries(metrics.capabilityUsage).forEach(([capability, usage]) => {
      stats[capability] = {
        usage,
        percentage: totalUsage > 0 ? (usage / totalUsage) * 100 : 0,
      };
    });

    return stats;
  }

  /**
   * Get intent distribution
   */
  function getIntentDistribution(): Record<string, { count: number; percentage: number }> {
    const distribution: Record<string, { count: number; percentage: number }> = {};

    Object.entries(metrics.intentDistribution).forEach(([intent, count]) => {
      distribution[intent] = {
        count,
        percentage: metrics.totalRequests > 0 ? (count / metrics.totalRequests) * 100 : 0,
      };
    });

    return distribution;
  }

  /**
   * Reset metrics
   */
  function resetMetrics(): void {
    metrics.totalRequests = 0;
    metrics.successfulRoutes = 0;
    metrics.failedRoutes = 0;
    metrics.avgRoutingTime = 0;
    metrics.capabilityUsage = {};
    metrics.intentDistribution = {};
    metrics.modeDistribution = {};
    requestHistory.length = 0;
  }

  return {
    routeRequest,
    detectIntent,
    selectCapabilities,
    buildExecutionPlan,
    calculateRoutingConfidence,
    generateRoutingReasoning,
    recordRoutingMetrics,
    getMetrics,
    getHistory,
    getCapabilityStats,
    getIntentDistribution,
    resetMetrics,
  };
}
