import { aiGatewayService } from "./ai-gateway.service";
import { intentDetectionService, type QueryIntent } from "./intent-detection.service";
import { askSonesayeSearchService } from "./ask-sonesaye-search.service";
import { featureFlagsService } from "./feature-flags.service";
import { aiAccessControlService } from "./ai-access-control.service";

/**
 * AI Router Service
 *
 * Orchestrates the complete AI request pipeline:
 * 1. Access Control Check
 * 2. Intent Detection
 * 3. Service Routing
 * 4. Response Generation
 * 5. Audit Logging
 */

export interface AIRequest {
  userId: string;
  userRole?: string;
  message: string;
  context?: Record<string, any>;
}

export interface AIResponse {
  response: string;
  intent: QueryIntent;
  sources?: Array<{
    type: string;
    title: string;
    url?: string;
  }>;
  metadata?: {
    executionTimeMs: number;
    provider: string;
    searchResultCount?: number;
  };
}

export interface SearchRequest {
  userId: string;
  userRole?: string;
  query: string;
  domain?: string;
  limit?: number;
}

export interface SearchResponse {
  results: Array<{
    id: string;
    type: string;
    title: string;
    description?: string;
    url?: string;
    relevanceScore: number;
  }>;
  totalResults: number;
  executionTimeMs: number;
}

export interface RecommendationRequest {
  userId: string;
  userRole?: string;
  query: string;
  domain?: string;
}

export interface RecommendationResponse {
  recommendations: Array<{
    id: string;
    type: string;
    title: string;
    reason: string;
    relevanceScore: number;
  }>;
  executionTimeMs: number;
}

export class AIRouterService {
  /**
   * Process AI chat request
   */
  async processChat(request: AIRequest): Promise<AIResponse> {
    const startTime = Date.now();

    // Step 1: Access Control
    const accessCheck = aiAccessControlService.checkAccess(
      request.userId,
      request.userRole === "admin",
      false, // TODO: Check if user is internal tester
      "ai_chat"
    );

    if (!accessCheck.allowed) {
      throw new Error(`Access denied: ${accessCheck.reason}`);
    }

    // Step 2: Feature Flag Check
    if (!featureFlagsService.isFeatureEnabled(request.userId, "AI_ENABLED", request.userRole)) {
      throw new Error("AI features are not enabled for this user");
    }

    // Step 3: Intent Detection
    const intentAnalysis = await intentDetectionService.analyzeQuery(request.message);

    // Step 4: Route to appropriate handler
    let response: string;
    let sources: AIResponse["sources"] = [];

    switch (intentAnalysis.intent) {
      case "SEARCH":
        ({ response, sources } = await this.handleSearchIntent(
          request.message,
          intentAnalysis.domain
        ));
        break;
      case "RECOMMENDATION":
        response = await this.handleRecommendationIntent(
          request.message,
          intentAnalysis.domain
        );
        break;
      case "DISCOVERY":
        ({ response, sources } = await this.handleDiscoveryIntent(
          request.message,
          intentAnalysis.domain
        ));
        break;
      case "SUMMARIZATION":
        response = await this.handleSummarizationIntent(request.message);
        break;
      case "HELP":
        response = await this.handleHelpIntent(request.message);
        break;
      default:
        response = "I'm not sure how to help with that. Could you rephrase your question?";
    }

    return {
      response,
      intent: intentAnalysis.intent,
      sources,
      metadata: {
        executionTimeMs: Date.now() - startTime,
        provider: "manus",
      },
    };
  }

  /**
   * Process search request
   */
  async processSearch(request: SearchRequest): Promise<SearchResponse> {
    const startTime = Date.now();

    // Access Control
    const accessCheck = aiAccessControlService.checkAccess(
      request.userId,
      request.userRole === "admin",
      false,
      "ai_search"
    );

    if (!accessCheck.allowed) {
      throw new Error(`Access denied: ${accessCheck.reason}`);
    }

    // Feature Flag Check
    if (!featureFlagsService.isFeatureEnabled(request.userId, "AI_SEARCH", request.userRole)) {
      throw new Error("Search feature is not enabled");
    }

    // Execute search
    const searchResults = await askSonesayeSearchService.search({
      query: request.query,
      domain: request.domain,
      limit: request.limit || 10,
    });

    return {
      results: searchResults.results,
      totalResults: searchResults.total,
      executionTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Process recommendation request
   */
  async processRecommendation(request: RecommendationRequest): Promise<RecommendationResponse> {
    const startTime = Date.now();

    // Access Control
    const accessCheck = aiAccessControlService.checkAccess(
      request.userId,
      request.userRole === "admin",
      false,
      "ai_recommend"
    );

    if (!accessCheck.allowed) {
      throw new Error(`Access denied: ${accessCheck.reason}`);
    }

    // Feature Flag Check
    if (!featureFlagsService.isFeatureEnabled(request.userId, "AI_RECOMMENDATIONS", request.userRole)) {
      throw new Error("Recommendation feature is not enabled");
    }

    // TODO: Implement recommendation logic
    const recommendations = await this.generateRecommendations(
      request.query,
      request.domain
    );

    return {
      recommendations,
      executionTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Handle SEARCH intent
   */
  private async handleSearchIntent(
    query: string,
    domain?: string
  ): Promise<{ response: string; sources: AIResponse["sources"] }> {
    // Search for content
    const searchResults = await askSonesayeSearchService.search({
      query,
      domain,
      limit: 5,
    });

    // Summarize results
    const summaryPrompt = `Summarize these search results for the query "${query}":
${searchResults.results.map((r) => `- ${r.title}: ${r.description}`).join("\n")}`;

    const response = await aiGatewayService.processRequest({
      messages: [
        {
          role: "system",
          content: aiGatewayService.generateSearchSummarizationPrompt(domain || "general"),
        },
        {
          role: "user",
          content: summaryPrompt,
        },
      ],
    });

    return {
      response: response.content,
      sources: searchResults.results.map((r) => ({
        type: r.type,
        title: r.title,
        url: r.url,
      })),
    };
  }

  /**
   * Handle RECOMMENDATION intent
   */
  private async handleRecommendationIntent(query: string, domain?: string): Promise<string> {
    // Get recommendations
    const recommendations = await this.generateRecommendations(query, domain);

    // Generate response
    const response = await aiGatewayService.processRequest({
      messages: [
        {
          role: "system",
          content: aiGatewayService.generateRecommendationPrompt(domain || "general"),
        },
        {
          role: "user",
          content: `Based on the query "${query}", here are recommendations: ${recommendations
            .map((r) => r.title)
            .join(", ")}`,
        },
      ],
    });

    return response.content;
  }

  /**
   * Handle DISCOVERY intent
   */
  private async handleDiscoveryIntent(
    query: string,
    domain?: string
  ): Promise<{ response: string; sources: AIResponse["sources"] }> {
    // Search for discovery content
    const searchResults = await askSonesayeSearchService.search({
      query,
      domain,
      limit: 8,
    });

    // Generate discovery response
    const response = await aiGatewayService.processRequest({
      messages: [
        {
          role: "system",
          content:
            "You are a discovery assistant helping users explore new content. Provide engaging suggestions.",
        },
        {
          role: "user",
          content: `Suggest interesting content based on: ${query}`,
        },
      ],
    });

    return {
      response: response.content,
      sources: searchResults.results.map((r) => ({
        type: r.type,
        title: r.title,
        url: r.url,
      })),
    };
  }

  /**
   * Handle SUMMARIZATION intent
   */
  private async handleSummarizationIntent(query: string): Promise<string> {
    const response = await aiGatewayService.processRequest({
      messages: [
        {
          role: "system",
          content: "You are a summarization expert. Provide clear, concise summaries.",
        },
        {
          role: "user",
          content: `Summarize: ${query}`,
        },
      ],
    });

    return response.content;
  }

  /**
   * Handle HELP intent
   */
  private async handleHelpIntent(query: string): Promise<string> {
    const response = await aiGatewayService.processRequest({
      messages: [
        {
          role: "system",
          content: aiGatewayService.generateHelpPrompt(),
        },
        {
          role: "user",
          content: query,
        },
      ],
    });

    return response.content;
  }

  /**
   * Generate recommendations
   */
  private async generateRecommendations(
    query: string,
    domain?: string
  ): Promise<
    Array<{
      id: string;
      type: string;
      title: string;
      reason: string;
      relevanceScore: number;
    }>
  > {
    // TODO: Implement recommendation algorithm
    // For MVP, return empty array
    return [];
  }
}

export const aiRouterService = new AIRouterService();
