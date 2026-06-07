import { aiGatewayService } from "./ai-gateway.service";

/**
 * Intent Detection Service
 *
 * Classifies user queries into specific intents:
 * - SEARCH: Find content across platform
 * - RECOMMENDATION: Get personalized suggestions
 * - DISCOVERY: Explore new content categories
 * - SUMMARIZATION: Get summaries of content
 * - HELP: Get platform guidance
 */

export type QueryIntent = "SEARCH" | "RECOMMENDATION" | "DISCOVERY" | "SUMMARIZATION" | "HELP";

export interface IntentDetectionResult {
  intent: QueryIntent;
  confidence: number;
  domain?: string; // posts, marketplace, groups, pages, videos, news
  entities?: string[]; // extracted entities from query
}

export interface QueryAnalysis {
  originalQuery: string;
  intent: QueryIntent;
  confidence: number;
  domain?: string;
  entities: string[];
  keywords: string[];
}

export class IntentDetectionService {
  private readonly intentKeywords: Record<QueryIntent, string[]> = {
    SEARCH: [
      "find",
      "search",
      "look for",
      "show me",
      "where",
      "what",
      "which",
      "discover",
      "browse",
    ],
    RECOMMENDATION: [
      "recommend",
      "suggest",
      "what should",
      "what would",
      "best",
      "top",
      "popular",
      "trending",
      "similar",
    ],
    DISCOVERY: [
      "explore",
      "discover",
      "new",
      "latest",
      "trending",
      "what's",
      "what is",
      "categories",
      "types",
    ],
    SUMMARIZATION: [
      "summarize",
      "summary",
      "brief",
      "overview",
      "explain",
      "what about",
      "tell me about",
      "describe",
    ],
    HELP: [
      "how",
      "help",
      "guide",
      "tutorial",
      "how to",
      "help me",
      "how do i",
      "what is",
      "feature",
    ],
  };

  private readonly domainKeywords: Record<string, string[]> = {
    posts: ["post", "posts", "feed", "content", "status", "update"],
    marketplace: [
      "marketplace",
      "product",
      "products",
      "buy",
      "sell",
      "shop",
      "item",
      "items",
      "price",
    ],
    groups: ["group", "groups", "community", "communities", "join"],
    pages: ["page", "pages", "business", "brand", "creator"],
    videos: ["video", "videos", "reel", "reels", "watch"],
    news: ["news", "article", "articles", "story", "stories"],
  };

  /**
   * Detect intent from user query using keyword matching + LLM
   */
  async detectIntent(query: string): Promise<IntentDetectionResult> {
    // Step 1: Keyword-based pre-classification
    const keywordIntent = this.detectIntentByKeywords(query);
    const domain = this.detectDomain(query);
    const entities = this.extractEntities(query);

    // Step 2: LLM-based confirmation (for MVP, use keyword-based only)
    // TODO: Add LLM-based intent confirmation for higher accuracy
    const confidence = this.calculateConfidence(query, keywordIntent);

    return {
      intent: keywordIntent,
      confidence,
      domain,
      entities,
    };
  }

  /**
   * Analyze query for comprehensive understanding
   */
  async analyzeQuery(query: string): Promise<QueryAnalysis> {
    const intentResult = await this.detectIntent(query);
    const keywords = this.extractKeywords(query);

    return {
      originalQuery: query,
      intent: intentResult.intent,
      confidence: intentResult.confidence,
      domain: intentResult.domain,
      entities: intentResult.entities || [],
      keywords,
    };
  }

  /**
   * Detect intent using keyword matching
   */
  private detectIntentByKeywords(query: string): QueryIntent {
    const lowerQuery = query.toLowerCase();
    let bestIntent: QueryIntent = "HELP";
    let bestScore = 0;

    for (const [intent, keywords] of Object.entries(this.intentKeywords)) {
      let score = 0;
      for (const keyword of keywords) {
        if (lowerQuery.includes(keyword)) {
          score++;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestIntent = intent as QueryIntent;
      }
    }

    return bestIntent;
  }

  /**
   * Detect content domain from query
   */
  private detectDomain(query: string): string | undefined {
    const lowerQuery = query.toLowerCase();

    for (const [domain, keywords] of Object.entries(this.domainKeywords)) {
      for (const keyword of keywords) {
        if (lowerQuery.includes(keyword)) {
          return domain;
        }
      }
    }

    return undefined;
  }

  /**
   * Extract entities from query (simple implementation)
   */
  private extractEntities(query: string): string[] {
    const entities: string[] = [];

    // Extract quoted phrases
    const quotedMatches = query.match(/"([^"]*)"/g);
    if (quotedMatches) {
      entities.push(
        ...quotedMatches.map((m) => m.replace(/"/g, ""))
      );
    }

    // Extract hashtags
    const hashtagMatches = query.match(/#\w+/g);
    if (hashtagMatches) {
      entities.push(...hashtagMatches);
    }

    // Extract @mentions
    const mentionMatches = query.match(/@\w+/g);
    if (mentionMatches) {
      entities.push(...mentionMatches);
    }

    return entities;
  }

  /**
   * Extract keywords from query
   */
  private extractKeywords(query: string): string[] {
    // Remove common stop words
    const stopWords = new Set([
      "the",
      "a",
      "an",
      "and",
      "or",
      "but",
      "in",
      "on",
      "at",
      "to",
      "for",
      "of",
      "with",
      "by",
      "from",
      "is",
      "are",
      "was",
      "were",
      "be",
      "been",
      "being",
      "have",
      "has",
      "had",
      "do",
      "does",
      "did",
      "will",
      "would",
      "could",
      "should",
      "may",
      "might",
      "must",
      "can",
    ]);

    const words = query
      .toLowerCase()
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.has(word));

    return [...new Set(words)]; // Remove duplicates
  }

  /**
   * Calculate confidence score for detected intent
   */
  private calculateConfidence(query: string, intent: QueryIntent): number {
    const keywords = this.intentKeywords[intent];
    const lowerQuery = query.toLowerCase();

    let matchCount = 0;
    for (const keyword of keywords) {
      if (lowerQuery.includes(keyword)) {
        matchCount++;
      }
    }

    // Confidence based on keyword matches
    // Max confidence: 0.95 (leave room for LLM confirmation)
    const confidence = Math.min(0.95, 0.5 + (matchCount / keywords.length) * 0.45);

    return confidence;
  }

  /**
   * Validate if query is appropriate for Ask Sonesaye
   */
  validateQuery(query: string): { valid: boolean; reason?: string } {
    // Minimum length check
    if (query.length < 3) {
      return { valid: false, reason: "Query too short" };
    }

    // Maximum length check
    if (query.length > 500) {
      return { valid: false, reason: "Query too long" };
    }

    // Check for profanity or spam (simple check)
    const spamPatterns = [
      /^(http|https):\/\//i, // URLs
      /\b(viagra|casino|lottery)\b/i, // Common spam
    ];

    for (const pattern of spamPatterns) {
      if (pattern.test(query)) {
        return { valid: false, reason: "Query contains spam" };
      }
    }

    return { valid: true };
  }
}

export const intentDetectionService = new IntentDetectionService();
