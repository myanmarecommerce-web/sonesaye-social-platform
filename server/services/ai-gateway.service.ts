import { invokeLLM } from "../_core/llm";

/**
 * AI Gateway Service
 *
 * Provides abstraction layer for LLM interactions with:
 * - Multi-provider support (future-ready)
 * - Request/response normalization
 * - Error handling and fallback
 * - Usage tracking
 */

export interface AIGatewayConfig {
  provider: "manus" | "openai" | "anthropic" | "local";
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIGatewayRequest {
  messages: Array<{
    role: "system" | "user" | "assistant" | "tool" | "function";
    content: string | Array<any>;
  }>;
  config?: Partial<AIGatewayConfig>;
  tools?: any[];
  toolChoice?: "auto" | "none" | "required";
}

export interface AIGatewayResponse {
  content: string;
  provider: string;
  model: string;
  tokensUsed?: {
    prompt: number;
    completion: number;
    total: number;
  };
  error?: string;
}

export class AIGatewayService {
  private defaultConfig: AIGatewayConfig = {
    provider: "manus",
    model: "gemini-2.5-flash",
    temperature: 0.7,
    maxTokens: 2048,
  };

  /**
   * Process AI request with provider abstraction
   */
  async processRequest(request: AIGatewayRequest): Promise<AIGatewayResponse> {
    const config = { ...this.defaultConfig, ...request.config };

    try {
      // Route to appropriate provider
      switch (config.provider) {
        case "manus":
          return await this.processMausRequest(request, config);
        case "openai":
          return await this.processOpenAIRequest(request, config);
        case "anthropic":
          return await this.processAnthropicRequest(request, config);
        case "local":
          return await this.processLocalRequest(request, config);
        default:
          throw new Error(`Unsupported provider: ${config.provider}`);
      }
    } catch (error) {
      console.error("[AIGateway] Error processing request:", error);
      return {
        content: "",
        provider: config.provider,
        model: config.model || "unknown",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Process request using Manus LLM (default)
   */
  private async processMausRequest(
    request: AIGatewayRequest,
    config: AIGatewayConfig
  ): Promise<AIGatewayResponse> {
    const response = await invokeLLM({
      messages: request.messages,
      tools: request.tools,
      tool_choice: request.toolChoice,
    });

    const content =
      response.choices?.[0]?.message?.content || "No response generated";

    return {
      content: typeof content === "string" ? content : JSON.stringify(content),
      provider: "manus",
      model: config.model || "gemini-2.5-flash",
      tokensUsed: {
        prompt: response.usage?.prompt_tokens || 0,
        completion: response.usage?.completion_tokens || 0,
        total: response.usage?.total_tokens || 0,
      },
    };
  }

  /**
   * Process request using OpenAI (placeholder for future)
   */
  private async processOpenAIRequest(
    request: AIGatewayRequest,
    config: AIGatewayConfig
  ): Promise<AIGatewayResponse> {
    // TODO: Implement OpenAI provider
    throw new Error("OpenAI provider not yet implemented");
  }

  /**
   * Process request using Anthropic (placeholder for future)
   */
  private async processAnthropicRequest(
    request: AIGatewayRequest,
    config: AIGatewayConfig
  ): Promise<AIGatewayResponse> {
    // TODO: Implement Anthropic provider
    throw new Error("Anthropic provider not yet implemented");
  }

  /**
   * Process request using local model (placeholder for future)
   */
  private async processLocalRequest(
    request: AIGatewayRequest,
    config: AIGatewayConfig
  ): Promise<AIGatewayResponse> {
    // TODO: Implement local model provider
    throw new Error("Local model provider not yet implemented");
  }

  /**
   * Generate system prompt for intent detection
   */
  generateIntentDetectionPrompt(): string {
    return `You are an intent classifier for Ask Sonesaye, a platform AI assistant.

Classify the user's query into one of these intents:
1. SEARCH - User wants to find content (posts, marketplace, groups, pages)
2. RECOMMENDATION - User wants suggestions for content or accounts
3. DISCOVERY - User wants to explore new content categories
4. SUMMARIZATION - User wants a summary of content
5. HELP - User wants platform guidance or feature help

Respond with ONLY the intent name, nothing else.`;
  }

  /**
   * Generate system prompt for search summarization
   */
  generateSearchSummarizationPrompt(domain: string): string {
    return `You are a helpful assistant summarizing search results from the ${domain} domain on Ask Sonesaye.

Provide a concise, helpful summary of the search results provided.
Focus on the most relevant information.
Keep the summary to 2-3 sentences maximum.`;
  }

  /**
   * Generate system prompt for recommendations
   */
  generateRecommendationPrompt(domain: string): string {
    return `You are a recommendation engine for Ask Sonesaye.

Based on the user's interests and the available ${domain} content, provide personalized recommendations.
Explain why each recommendation might be interesting to the user.
Keep recommendations concise and actionable.`;
  }

  /**
   * Generate system prompt for platform help
   */
  generateHelpPrompt(): string {
    return `You are a helpful assistant for Ask Sonesaye, a social media and marketplace platform.

Provide clear, concise guidance on platform features and how to use them.
Focus on practical, actionable advice.
If you don't know something, say so clearly.`;
  }
}

export const aiGatewayService = new AIGatewayService();
