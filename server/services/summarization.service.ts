/**
 * Summarization Engine Service
 *
 * Generates summaries of search results:
 * - Short summary (1-2 sentences)
 * - Detailed summary (3-5 sentences)
 * - Key highlights (bullet points)
 */

import { SearchResult } from "./search-result-aggregator.service";
import { RankedResult } from "./ranking.service";

export interface Summary {
  short: string; // 1-2 sentences
  detailed: string; // 3-5 sentences
  highlights: string[]; // bullet points
  keyPoints: string[];
  confidence: number; // 0-1
}

export interface SummarizationOptions {
  maxLength?: number; // max characters for detailed summary
  highlightCount?: number; // number of highlights
  includeMetadata?: boolean;
  includeEngagement?: boolean;
}

/**
 * Summarization Engine Service
 */
export class SummarizationEngine {
  /**
   * Generate summary from search results
   */
  generateSummary(
    results: SearchResult[] | RankedResult[],
    query: string,
    options?: SummarizationOptions
  ): Summary {
    const opts = {
      maxLength: 500,
      highlightCount: 3,
      includeMetadata: true,
      includeEngagement: true,
      ...options,
    };

    if (results.length === 0) {
      return this.getEmptySummary();
    }

    // Use top 3 results for summary
    const topResults = results.slice(0, 3);

    return {
      short: this.generateShortSummary(topResults, query),
      detailed: this.generateDetailedSummary(topResults, query, opts.maxLength),
      highlights: this.generateHighlights(topResults, opts.highlightCount),
      keyPoints: this.extractKeyPoints(topResults),
      confidence: this.calculateConfidence(topResults),
    };
  }

  /**
   * Generate short summary (1-2 sentences)
   */
  private generateShortSummary(results: SearchResult[], query: string): string {
    if (results.length === 0) return "";

    const topResult = results[0];
    const resultCount = results.length;

    // Build summary based on domain
    let summary = "";

    if (topResult.domain === "marketplace") {
      const price = topResult.metadata.price
        ? ` starting at $${topResult.metadata.price}`
        : "";
      summary = `Found ${resultCount} marketplace result${resultCount > 1 ? "s" : ""} for "${query}"${price}.`;
    } else if (topResult.domain === "posts") {
      const engagement = (topResult.metadata.likes || 0) + (topResult.metadata.comments || 0);
      summary = `Found ${resultCount} post${resultCount > 1 ? "s" : ""} about "${query}" with ${engagement} total engagement.`;
    } else if (topResult.domain === "videos") {
      const views = topResult.metadata.views || 0;
      summary = `Found ${resultCount} video${resultCount > 1 ? "s" : ""} about "${query}" with ${views} views.`;
    } else {
      summary = `Found ${resultCount} result${resultCount > 1 ? "s" : ""} for "${query}".`;
    }

    return summary;
  }

  /**
   * Generate detailed summary (3-5 sentences)
   */
  private generateDetailedSummary(
    results: SearchResult[],
    query: string,
    maxLength: number
  ): string {
    if (results.length === 0) return "";

    const sentences: string[] = [];

    // First sentence: overview
    sentences.push(this.generateShortSummary(results, query));

    // Second sentence: top result details
    const topResult = results[0];
    if (topResult.description) {
      const desc = topResult.description.substring(0, 150);
      sentences.push(`Top result: ${desc}${topResult.description.length > 150 ? "..." : ""}`);
    }

    // Third sentence: additional results
    if (results.length > 1) {
      const otherCount = results.length - 1;
      sentences.push(
        `There are ${otherCount} additional result${otherCount > 1 ? "s" : ""} available.`
      );
    }

    // Fourth sentence: engagement/metadata
    if (results.length > 0) {
      const engagement = this.calculateTotalEngagement(results);
      if (engagement > 0) {
        sentences.push(`These results have received ${engagement} total interactions.`);
      }
    }

    // Fifth sentence: recommendation
    sentences.push(
      `Check the recommendations below to explore related content and discover more.`
    );

    // Join and truncate to max length
    let summary = sentences.join(" ");
    if (summary.length > maxLength) {
      summary = summary.substring(0, maxLength - 3) + "...";
    }

    return summary;
  }

  /**
   * Generate highlights (bullet points)
   */
  private generateHighlights(results: SearchResult[], count: number): string[] {
    const highlights: string[] = [];

    results.slice(0, count).forEach((result) => {
      let highlight = "";

      if (result.domain === "marketplace") {
        highlight = `${result.title}${result.metadata.price ? ` - $${result.metadata.price}` : ""}`;
      } else if (result.domain === "posts") {
        const engagement = (result.metadata.likes || 0) + (result.metadata.comments || 0);
        highlight = `${result.title} (${engagement} interactions)`;
      } else if (result.domain === "videos") {
        const views = result.metadata.views || 0;
        highlight = `${result.title} (${views} views)`;
      } else {
        highlight = result.title;
      }

      if (highlight) {
        highlights.push(highlight);
      }
    });

    return highlights;
  }

  /**
   * Extract key points from results
   */
  private extractKeyPoints(results: SearchResult[]): string[] {
    const keyPoints: string[] = [];

    results.forEach((result) => {
      // Extract from tags
      if (result.metadata.tags && result.metadata.tags.length > 0) {
        keyPoints.push(...result.metadata.tags.slice(0, 2));
      }

      // Extract from category
      if (result.metadata.category) {
        keyPoints.push(result.metadata.category);
      }
    });

    // Remove duplicates and limit to 5
    return [...new Set(keyPoints)].slice(0, 5);
  }

  /**
   * Calculate confidence score (0-1)
   * Based on result relevance and engagement
   */
  private calculateConfidence(results: SearchResult[]): number {
    if (results.length === 0) return 0;

    // Check if results have RankedResult score
    const rankedResults = results as RankedResult[];
    if (rankedResults[0]?.score !== undefined) {
      return Math.min(1, rankedResults[0].score / 100);
    }

    // Fallback: calculate based on engagement
    const topResult = results[0];
    const engagement = (topResult.metadata.likes || 0) + (topResult.metadata.comments || 0);
    const views = topResult.metadata.views || 1;
    const engagementRatio = engagement / views;

    return Math.min(1, engagementRatio + 0.5);
  }

  /**
   * Calculate total engagement
   */
  private calculateTotalEngagement(results: SearchResult[]): number {
    return results.reduce((total, result) => {
      return (
        total +
        (result.metadata.likes || 0) +
        (result.metadata.comments || 0) +
        (result.metadata.shares || 0)
      );
    }, 0);
  }

  /**
   * Get empty summary
   */
  private getEmptySummary(): Summary {
    return {
      short: "No results found for your query.",
      detailed: "No results found for your query. Try adjusting your search terms.",
      highlights: [],
      keyPoints: [],
      confidence: 0,
    };
  }

  /**
   * Generate domain-specific summary
   */
  generateDomainSummary(
    results: SearchResult[],
    domain: string
  ): string {
    if (results.length === 0) return "No results found.";

    const domainResults = results.filter((r) => r.domain === domain);
    if (domainResults.length === 0) return `No ${domain} results found.`;

    switch (domain) {
      case "marketplace":
        return this.generateMarketplaceSummary(domainResults);
      case "posts":
        return this.generatePostsSummary(domainResults);
      case "videos":
        return this.generateVideosSummary(domainResults);
      case "groups":
        return this.generateGroupsSummary(domainResults);
      case "pages":
        return this.generatePagesSummary(domainResults);
      case "news":
        return this.generateNewsSummary(domainResults);
      default:
        return `Found ${domainResults.length} ${domain} result(s).`;
    }
  }

  /**
   * Generate marketplace-specific summary
   */
  private generateMarketplaceSummary(results: SearchResult[]): string {
    const prices = results
      .map((r) => r.metadata.price)
      .filter((p) => p !== undefined) as number[];

    if (prices.length === 0) {
      return `Found ${results.length} marketplace item(s).`;
    }

    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const avgPrice = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);

    return `Found ${results.length} marketplace item(s) with prices ranging from $${minPrice} to $${maxPrice} (average: $${avgPrice}).`;
  }

  /**
   * Generate posts-specific summary
   */
  private generatePostsSummary(results: SearchResult[]): string {
    const totalLikes = results.reduce((sum, r) => sum + (r.metadata.likes || 0), 0);
    const totalComments = results.reduce((sum, r) => sum + (r.metadata.comments || 0), 0);

    return `Found ${results.length} post(s) with ${totalLikes} likes and ${totalComments} comments.`;
  }

  /**
   * Generate videos-specific summary
   */
  private generateVideosSummary(results: SearchResult[]): string {
    const totalViews = results.reduce((sum, r) => sum + (r.metadata.views || 0), 0);

    return `Found ${results.length} video(s) with ${totalViews} total views.`;
  }

  /**
   * Generate groups-specific summary
   */
  private generateGroupsSummary(results: SearchResult[]): string {
    return `Found ${results.length} group(s) matching your search.`;
  }

  /**
   * Generate pages-specific summary
   */
  private generatePagesSummary(results: SearchResult[]): string {
    return `Found ${results.length} page(s) matching your search.`;
  }

  /**
   * Generate news-specific summary
   */
  private generateNewsSummary(results: SearchResult[]): string {
    const recentCount = results.filter((r) => {
      const ageHours = (Date.now() - r.metadata.createdAt) / (60 * 60 * 1000);
      return ageHours < 24;
    }).length;

    return `Found ${results.length} news article(s), with ${recentCount} from the last 24 hours.`;
  }
}

// Export singleton instance
export const summarizationEngine = new SummarizationEngine();
