/**
 * Response Generation Service
 * Creates final user-facing responses from workflow results
 */

export interface ResponseContext {
  query: string;
  workflowResults: Record<string, any>;
  userContext?: Record<string, any>;
  mode: string;
}

export interface GeneratedResponse {
  answer: string;
  summary?: string;
  recommendations: Array<{
    id: string;
    title: string;
    description: string;
    score: number;
  }>;
  explanations: Array<{
    factor: string;
    contribution: number;
    description: string;
  }>;
  sources: Array<{
    id: string;
    type: string;
    title: string;
    confidence: number;
  }>;
  suggestions: string[];
  confidence: number;
}

export function createResponseGenerationService() {
  /**
   * Generate a response from workflow results
   */
  function generateResponse(context: ResponseContext): GeneratedResponse {
    const answer = buildAnswer(context);
    const summary = buildSummary(context);
    const recommendations = extractRecommendations(context.workflowResults);
    const explanations = generateExplanations(context.workflowResults);
    const sources = extractSources(context.workflowResults);
    const suggestions = generateSuggestions(context);
    const confidence = calculateConfidence(context.workflowResults);

    return {
      answer,
      summary,
      recommendations,
      explanations,
      sources,
      suggestions,
      confidence,
    };
  }

  /**
   * Build the main answer
   */
  function buildAnswer(context: ResponseContext): string {
    const { query, workflowResults, mode } = context;

    switch (mode) {
      case "search":
        return buildSearchAnswer(query, workflowResults);
      case "discovery":
        return buildDiscoveryAnswer(query, workflowResults);
      case "recommendation":
        return buildRecommendationAnswer(query, workflowResults);
      case "memory":
        return buildMemoryAnswer(query, workflowResults);
      case "reasoning":
        return buildReasoningAnswer(query, workflowResults);
      case "hybrid":
        return buildHybridAnswer(query, workflowResults);
      default:
        return `Based on your query "${query}", here are the results.`;
    }
  }

  /**
   * Build search mode answer
   */
  function buildSearchAnswer(query: string, results: Record<string, any>): string {
    const searchResults = results.search_results || results.search || {};
    const count = searchResults.count || 0;

    if (count === 0) {
      return `No results found for "${query}". Try refining your search terms.`;
    }

    return `Found ${count} result${count !== 1 ? "s" : ""} for "${query}". Here are the most relevant matches.`;
  }

  /**
   * Build discovery mode answer
   */
  function buildDiscoveryAnswer(query: string, results: Record<string, any>): string {
    return `I found some interesting content related to "${query}". Here are some discoveries that might interest you.`;
  }

  /**
   * Build recommendation mode answer
   */
  function buildRecommendationAnswer(query: string, results: Record<string, any>): string {
    const recommendations = results.recommendations || {};
    const count = recommendations.count || 0;

    return `Based on your interests, I recommend ${count} item${count !== 1 ? "s" : ""} that match your preferences.`;
  }

  /**
   * Build memory mode answer
   */
  function buildMemoryAnswer(query: string, results: Record<string, any>): string {
    return `Based on what I remember about you, here's what I found for "${query}".`;
  }

  /**
   * Build reasoning mode answer
   */
  function buildReasoningAnswer(query: string, results: Record<string, any>): string {
    const reasoning = results.reasoning_output || {};
    return reasoning.reasoning || `I've analyzed your question and here's what I found about "${query}".`;
  }

  /**
   * Build hybrid mode answer
   */
  function buildHybridAnswer(query: string, results: Record<string, any>): string {
    return `I've searched, personalized, and reasoned about "${query}". Here's a comprehensive answer.`;
  }

  /**
   * Build summary
   */
  function buildSummary(context: ResponseContext): string {
    const { query, workflowResults } = context;

    // Extract key information from results
    const searchResults = workflowResults.search_results || {};
    const recommendations = workflowResults.recommendations || {};
    const reasoning = workflowResults.reasoning_output || {};

    let summary = "";

    if (searchResults.count) {
      summary += `Found ${searchResults.count} relevant results. `;
    }

    if (recommendations.count) {
      summary += `${recommendations.count} personalized recommendations. `;
    }

    if (reasoning.reasoning) {
      summary += `Key insight: ${reasoning.reasoning}`;
    }

    return summary || `Summary of results for "${query}".`;
  }

  /**
   * Extract recommendations from results
   */
  function extractRecommendations(
    results: Record<string, any>
  ): Array<{ id: string; title: string; description: string; score: number }> {
    const recommendations = results.recommendations || {};
    const items = recommendations.recommendations || [];

    return items.slice(0, 5).map((item: any, index: number) => ({
      id: item.id || `rec_${index}`,
      title: item.title || `Recommendation ${index + 1}`,
      description: item.description || "Recommended based on your interests",
      score: item.score || 0.8,
    }));
  }

  /**
   * Generate explanations
   */
  function generateExplanations(
    results: Record<string, any>
  ): Array<{ factor: string; contribution: number; description: string }> {
    const explanations: Array<{ factor: string; contribution: number; description: string }> = [];

    // Extract from personalization
    const personalization = results.personalization_boost || {};
    if (personalization.boosts) {
      Object.entries(personalization.boosts).forEach(([category, boost]: [string, any]) => {
        explanations.push({
          factor: `${category} preference`,
          contribution: (boost - 1) * 100,
          description: `You have shown interest in ${category}`,
        });
      });
    }

    // Extract from reasoning
    const reasoning = results.reasoning_output || {};
    if (reasoning.confidence) {
      explanations.push({
        factor: "reasoning confidence",
        contribution: reasoning.confidence * 100,
        description: "Based on multi-step reasoning analysis",
      });
    }

    // Extract from memory
    const memory = results.memory_context || {};
    if (memory.relevance) {
      explanations.push({
        factor: "memory relevance",
        contribution: memory.relevance * 100,
        description: "Based on your conversation history",
      });
    }

    return explanations.slice(0, 5);
  }

  /**
   * Extract sources
   */
  function extractSources(
    results: Record<string, any>
  ): Array<{ id: string; type: string; title: string; confidence: number }> {
    const sources: Array<{ id: string; type: string; title: string; confidence: number }> = [];

    // Extract from search results
    const searchResults = results.search_results || {};
    if (searchResults.results) {
      searchResults.results.slice(0, 3).forEach((result: any, index: number) => {
        sources.push({
          id: result.id || `src_${index}`,
          type: result.type || "search_result",
          title: result.title || `Source ${index + 1}`,
          confidence: result.relevance || 0.8,
        });
      });
    }

    return sources;
  }

  /**
   * Generate follow-up suggestions
   */
  function generateSuggestions(context: ResponseContext): string[] {
    const { query, workflowResults } = context;
    const suggestions: string[] = [];

    // Based on search results
    const searchResults = workflowResults.search_results || {};
    if (searchResults.results && searchResults.results.length > 0) {
      suggestions.push(`Learn more about "${searchResults.results[0].title}"`);
    }

    // Based on recommendations
    const recommendations = workflowResults.recommendations || {};
    if (recommendations.recommendations && recommendations.recommendations.length > 0) {
      suggestions.push(`Explore recommended: "${recommendations.recommendations[0].title}"`);
    }

    // Generic suggestions
    suggestions.push(`Find similar to "${query}"`);
    suggestions.push(`Show me more options`);
    suggestions.push(`Refine my search`);

    return suggestions.slice(0, 3);
  }

  /**
   * Calculate overall confidence
   */
  function calculateConfidence(results: Record<string, any>): number {
    let totalConfidence = 0;
    let count = 0;

    // From search
    if (results.search_results?.count) {
      totalConfidence += 0.8;
      count++;
    }

    // From personalization
    if (results.personalization_boost?.confidence) {
      totalConfidence += results.personalization_boost.confidence;
      count++;
    }

    // From reasoning
    if (results.reasoning_output?.confidence) {
      totalConfidence += results.reasoning_output.confidence;
      count++;
    }

    // From memory
    if (results.memory_context?.relevance) {
      totalConfidence += results.memory_context.relevance;
      count++;
    }

    return count > 0 ? totalConfidence / count : 0.5;
  }

  /**
   * Format response for display
   */
  function formatResponse(response: GeneratedResponse): string {
    let formatted = response.answer;

    if (response.summary) {
      formatted += `\n\nSummary: ${response.summary}`;
    }

    if (response.recommendations.length > 0) {
      formatted += "\n\nRecommendations:";
      response.recommendations.forEach((rec, index) => {
        formatted += `\n${index + 1}. ${rec.title} (${(rec.score * 100).toFixed(0)}%)`;
      });
    }

    if (response.sources.length > 0) {
      formatted += "\n\nSources:";
      response.sources.forEach((src, index) => {
        formatted += `\n${index + 1}. ${src.title} (${(src.confidence * 100).toFixed(0)}% confidence)`;
      });
    }

    if (response.suggestions.length > 0) {
      formatted += "\n\nYou might also want to:";
      response.suggestions.forEach((suggestion) => {
        formatted += `\n• ${suggestion}`;
      });
    }

    return formatted;
  }

  return {
    generateResponse,
    buildAnswer,
    buildSummary,
    extractRecommendations,
    generateExplanations,
    extractSources,
    generateSuggestions,
    calculateConfidence,
    formatResponse,
  };
}
