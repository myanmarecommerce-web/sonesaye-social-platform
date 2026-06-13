import { invokeLLM } from '../_core/llm';
import { SearchRetrievalService, SearchResult } from './search-retrieval.service';
import { SearchRankingService } from './search-ranking.service';

export interface SearchContext {
  query: string;
  results: SearchResult[];
  totalResults: number;
  responseTime: number;
  contentTypes: string[];
}

export interface AIResponse {
  answer: string;
  summary: string;
  recommendations: Array<{
    id: string;
    title: string;
    reason: string;
  }>;
  relatedQueries: string[];
  sources: Array<{
    id: string;
    title: string;
    contentType: string;
  }>;
  confidence: number;
}

export class AIResponseGeneratorService {
  /**
   * Generate AI response for user query
   */
  static async generateResponse(
    query: string,
    searchContext: SearchContext
  ): Promise<AIResponse> {
    try {
      // Build context for LLM
      const contextText = this.buildContextText(searchContext);
      const systemPrompt = `You are Ask Sonesaye, an AI assistant that helps users find information on the Sonesaye platform.
Your role is to:
1. Understand user queries
2. Provide helpful summaries of search results
3. Make personalized recommendations
4. Suggest related queries
5. Always cite sources

Format your response as JSON with the following structure:
{
  "answer": "Your comprehensive answer to the user query",
  "summary": "A brief summary of the key findings",
  "recommendations": [
    { "id": "item_id", "title": "Item Title", "reason": "Why this is recommended" }
  ],
  "relatedQueries": ["Related query 1", "Related query 2"],
  "confidence": 0.85
}`;

      const userPrompt = `User Query: "${query}"

Search Results Context:
${contextText}

Please analyze these search results and provide a helpful response to the user's query.`;

      // Generate response using LLM
      const response = await invokeLLM({
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: userPrompt,
          },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'ask_sonesaye_response',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                answer: { type: 'string', description: 'Comprehensive answer to the query' },
                summary: { type: 'string', description: 'Brief summary of findings' },
                recommendations: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      title: { type: 'string' },
                      reason: { type: 'string' },
                    },
                    required: ['id', 'title', 'reason'],
                  },
                },
                relatedQueries: { type: 'array', items: { type: 'string' } },
                confidence: { type: 'number', minimum: 0, maximum: 1 },
              },
              required: ['answer', 'summary', 'recommendations', 'relatedQueries', 'confidence'],
              additionalProperties: false,
            },
          },
        },
      });

      const responseContent = response.choices[0]?.message?.content;
      const parsedResponse = typeof responseContent === 'string' 
        ? JSON.parse(responseContent) 
        : responseContent;

      // Build final response with sources
      return {
        answer: parsedResponse.answer,
        summary: parsedResponse.summary,
        recommendations: parsedResponse.recommendations || [],
        relatedQueries: parsedResponse.relatedQueries || [],
        sources: searchContext.results.slice(0, 5).map((result) => ({
          id: result.id,
          title: result.title,
          contentType: result.contentType,
        })),
        confidence: parsedResponse.confidence || 0.8,
      };
    } catch (error) {
      console.error('Failed to generate AI response:', error);
      throw error;
    }
  }

  /**
   * Generate product recommendations
   */
  static async generateProductRecommendations(
    query: string,
    products: SearchResult[]
  ): Promise<Array<{ id: string; title: string; reason: string; score: number }>> {
    try {
      const productsText = products
        .slice(0, 10)
        .map(
          (p, i) =>
            `${i + 1}. ${p.title} (${p.contentType}) - Relevance: ${p.relevanceScore.toFixed(1)}%`
        )
        .join('\n');

      const response = await invokeLLM({
        messages: [
          {
            role: 'system',
            content: `You are a product recommendation expert for Sonesaye.
Analyze the search results and recommend the best products for the user's query.
Return recommendations as a JSON array.`,
          },
          {
            role: 'user',
            content: `User Query: "${query}"

Available Products:
${productsText}

Recommend the top 3-5 products with explanations. Return as JSON array with fields: id, title, reason, score (0-100).`,
          },
        ],
      });

      const responseContent = response.choices[0]?.message?.content;
      const recommendations = typeof responseContent === 'string'
        ? JSON.parse(responseContent)
        : responseContent;

      return Array.isArray(recommendations) ? recommendations : [];
    } catch (error) {
      console.error('Failed to generate product recommendations:', error);
      return [];
    }
  }

  /**
   * Generate related queries
   */
  static async generateRelatedQueries(query: string, results: SearchResult[]): Promise<string[]> {
    try {
      const topResults = results
        .slice(0, 5)
        .map((r) => r.title)
        .join(', ');

      const response = await invokeLLM({
        messages: [
          {
            role: 'system',
            content: `You are a search query assistant for Sonesaye.
Generate related search queries that would help users find similar information.
Return as a JSON array of strings.`,
          },
          {
            role: 'user',
            content: `Original Query: "${query}"

Top Results: ${topResults}

Generate 3-5 related queries that users might find helpful. Return as JSON array of strings.`,
          },
        ],
      });

      const responseContent = response.choices[0]?.message?.content;
      const relatedQueries = typeof responseContent === 'string'
        ? JSON.parse(responseContent)
        : responseContent;

      return Array.isArray(relatedQueries) ? relatedQueries : [];
    } catch (error) {
      console.error('Failed to generate related queries:', error);
      return [];
    }
  }

  /**
   * Generate search summary
   */
  static async generateSearchSummary(query: string, results: SearchResult[]): Promise<string> {
    try {
      const resultsText = results
        .slice(0, 5)
        .map((r) => `- ${r.title}: ${r.description || 'No description'}`)
        .join('\n');

      const response = await invokeLLM({
        messages: [
          {
            role: 'system',
            content: `You are a search result summarizer for Sonesaye.
Provide a concise summary of the search results in 2-3 sentences.`,
          },
          {
            role: 'user',
            content: `Query: "${query}"

Results:
${resultsText}

Summarize these results in 2-3 sentences.`,
          },
        ],
      });

      const responseContent = response.choices[0]?.message?.content;
      return typeof responseContent === 'string' 
        ? responseContent 
        : 'Search completed successfully.';
    } catch (error) {
      console.error('Failed to generate search summary:', error);
      return 'Search completed successfully.';
    }
  }

  /**
   * Build context text for LLM
   */
  private static buildContextText(context: SearchContext): string {
    const resultsText = context.results
      .slice(0, 10)
      .map(
        (result, i) =>
          `${i + 1}. [${result.contentType.toUpperCase()}] ${result.title}
   Description: ${result.description || 'No description'}
   Relevance Score: ${result.relevanceScore.toFixed(1)}%`
      )
      .join('\n\n');

    return `Query: "${context.query}"
Total Results: ${context.totalResults}
Response Time: ${context.responseTime}ms
Content Types Found: ${context.contentTypes.join(', ')}

Top Results:
${resultsText}`;
  }

  /**
   * Validate AI response quality
   */
  static validateResponse(response: AIResponse): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!response.answer || response.answer.trim().length === 0) {
      errors.push('Answer is empty');
    }

    if (!response.summary || response.summary.trim().length === 0) {
      errors.push('Summary is empty');
    }

    if (!Array.isArray(response.recommendations)) {
      errors.push('Recommendations is not an array');
    }

    if (!Array.isArray(response.relatedQueries)) {
      errors.push('Related queries is not an array');
    }

    if (response.confidence < 0 || response.confidence > 1) {
      errors.push('Confidence score is out of range');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
