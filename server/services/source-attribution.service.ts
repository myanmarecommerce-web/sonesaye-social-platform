/**
 * Source Attribution Service
 *
 * Tracks and validates sources in AI responses:
 * - Source verification
 * - Citation formatting
 * - Hallucination prevention
 * - Source metadata tracking
 */

import { SearchResult, ContentDomain } from "./search-result-aggregator.service";

export interface Source {
  id: string;
  domain: ContentDomain;
  title: string;
  url?: string;
  author?: {
    id: string;
    name: string;
  };
  createdAt: number;
  verified: boolean;
  confidence: number; // 0-1
}

export interface SourceAttribution {
  sources: Source[];
  citations: Citation[];
  totalSources: number;
  verifiedSources: number;
  averageConfidence: number;
  hallucinated: boolean; // Any unverified sources?
}

export interface Citation {
  text: string; // The cited text
  sourceId: string; // Reference to source
  position: number; // Position in response
}

/**
 * Source Attribution Service
 */
export class SourceAttributionService {
  /**
   * Create source attribution from search results
   */
  createAttribution(results: SearchResult[]): SourceAttribution {
    const sources = results.map((result) => this.createSource(result));

    return {
      sources,
      citations: [],
      totalSources: sources.length,
      verifiedSources: sources.filter((s) => s.verified).length,
      averageConfidence: this.calculateAverageConfidence(sources),
      hallucinated: false,
    };
  }

  /**
   * Create source from search result
   */
  private createSource(result: SearchResult): Source {
    return {
      id: result.id,
      domain: result.domain,
      title: result.title,
      url: result.url,
      author: result.author,
      createdAt: result.metadata.createdAt,
      verified: true, // Search results are verified
      confidence: this.calculateSourceConfidence(result),
    };
  }

  /**
   * Calculate source confidence (0-1)
   */
  private calculateSourceConfidence(result: SearchResult): number {
    let confidence = 0.7; // Base confidence for search results

    // Boost for engagement
    const engagement = (result.metadata.likes || 0) + (result.metadata.comments || 0);
    if (engagement > 100) confidence += 0.15;

    // Boost for views
    const views = result.metadata.views || 0;
    if (views > 1000) confidence += 0.1;

    // Boost for rating
    if (result.metadata.rating && result.metadata.rating >= 4) {
      confidence += 0.05;
    }

    return Math.min(1, confidence);
  }

  /**
   * Calculate average confidence
   */
  private calculateAverageConfidence(sources: Source[]): number {
    if (sources.length === 0) return 0;
    const total = sources.reduce((sum, s) => sum + s.confidence, 0);
    return Math.round((total / sources.length) * 100) / 100;
  }

  /**
   * Add citation to attribution
   */
  addCitation(
    attribution: SourceAttribution,
    text: string,
    sourceId: string,
    position: number
  ): SourceAttribution {
    // Verify source exists
    const source = attribution.sources.find((s) => s.id === sourceId);
    if (!source) {
      throw new Error(`Source ${sourceId} not found in attribution`);
    }

    attribution.citations.push({
      text,
      sourceId,
      position,
    });

    return attribution;
  }

  /**
   * Verify attribution (check for hallucinations)
   */
  verifyAttribution(attribution: SourceAttribution): {
    valid: boolean;
    hallucinated: boolean;
    issues: string[];
  } {
    const issues: string[] = [];

    // Check if all citations have valid sources
    attribution.citations.forEach((citation) => {
      const source = attribution.sources.find((s) => s.id === citation.sourceId);
      if (!source) {
        issues.push(`Citation references non-existent source: ${citation.sourceId}`);
      }
    });

    // Check for unverified sources
    const unverifiedSources = attribution.sources.filter((s) => !s.verified);
    if (unverifiedSources.length > 0) {
      issues.push(`${unverifiedSources.length} unverified source(s) found`);
    }

    // Check average confidence
    if (attribution.averageConfidence < 0.5) {
      issues.push("Low average confidence score");
    }

    const hallucinated = issues.length > 0;

    return {
      valid: issues.length === 0,
      hallucinated,
      issues,
    };
  }

  /**
   * Format sources as citations
   */
  formatCitations(attribution: SourceAttribution): string {
    if (attribution.sources.length === 0) {
      return "";
    }

    const lines: string[] = ["Sources:"];

    attribution.sources.forEach((source, index) => {
      const citation = `[${index + 1}] ${source.title}`;
      const meta: string[] = [];

      if (source.author) {
        meta.push(`by ${source.author.name}`);
      }

      meta.push(`(${source.domain})`);

      if (!source.verified) {
        meta.push("⚠️ Unverified");
      }

      lines.push(`${citation} ${meta.join(" ")}`);
    });

    return lines.join("\n");
  }

  /**
   * Format sources as footnotes
   */
  formatFootnotes(attribution: SourceAttribution): string {
    if (attribution.sources.length === 0) {
      return "";
    }

    const lines: string[] = [];

    attribution.sources.forEach((source, index) => {
      lines.push(`^[${index + 1}]: ${source.title} (${source.domain})`);
    });

    return lines.join("\n");
  }

  /**
   * Get source by ID
   */
  getSource(attribution: SourceAttribution, sourceId: string): Source | undefined {
    return attribution.sources.find((s) => s.id === sourceId);
  }

  /**
   * Get sources by domain
   */
  getSourcesByDomain(
    attribution: SourceAttribution,
    domain: ContentDomain
  ): Source[] {
    return attribution.sources.filter((s) => s.domain === domain);
  }

  /**
   * Get verified sources
   */
  getVerifiedSources(attribution: SourceAttribution): Source[] {
    return attribution.sources.filter((s) => s.verified);
  }

  /**
   * Get high-confidence sources
   */
  getHighConfidenceSources(
    attribution: SourceAttribution,
    threshold: number
  ): Source[] {
    return attribution.sources.filter((s) => s.confidence >= threshold);
  }

  /**
   * Merge attributions
   */
  mergeAttributions(
    attribution1: SourceAttribution,
    attribution2: SourceAttribution
  ): SourceAttribution {
    const sources = [...attribution1.sources, ...attribution2.sources];

    // Deduplicate by ID
    const uniqueSources = Array.from(
      new Map(sources.map((s) => [s.id, s])).values()
    );

    const citations = [...attribution1.citations, ...attribution2.citations];

    return {
      sources: uniqueSources,
      citations,
      totalSources: uniqueSources.length,
      verifiedSources: uniqueSources.filter((s) => s.verified).length,
      averageConfidence: this.calculateAverageConfidence(uniqueSources),
      hallucinated: false,
    };
  }

  /**
   * Get attribution summary
   */
  getSummary(attribution: SourceAttribution): {
    totalSources: number;
    verifiedSources: number;
    unverifiedSources: number;
    averageConfidence: number;
    byDomain: Record<ContentDomain, number>;
    hallucinated: boolean;
  } {
    const byDomain: Record<ContentDomain, number> = {
      posts: 0,
      marketplace: 0,
      pages: 0,
      groups: 0,
      videos: 0,
      news: 0,
    };

    attribution.sources.forEach((source) => {
      byDomain[source.domain]++;
    });

    return {
      totalSources: attribution.totalSources,
      verifiedSources: attribution.verifiedSources,
      unverifiedSources: attribution.totalSources - attribution.verifiedSources,
      averageConfidence: attribution.averageConfidence,
      byDomain,
      hallucinated: attribution.hallucinated,
    };
  }

  /**
   * Create empty attribution
   */
  createEmpty(): SourceAttribution {
    return {
      sources: [],
      citations: [],
      totalSources: 0,
      verifiedSources: 0,
      averageConfidence: 0,
      hallucinated: false,
    };
  }

  /**
   * Check if attribution is valid for response
   */
  isValidForResponse(attribution: SourceAttribution): boolean {
    // Must have at least one source
    if (attribution.sources.length === 0) {
      return false;
    }

    // All sources must be verified
    if (attribution.verifiedSources < attribution.totalSources) {
      return false;
    }

    // Average confidence must be acceptable
    if (attribution.averageConfidence < 0.5) {
      return false;
    }

    return true;
  }

  /**
   * Enhance attribution with metadata
   */
  enhanceAttribution(
    attribution: SourceAttribution,
    metadata: Record<string, any>
  ): SourceAttribution {
    return {
      ...attribution,
      ...metadata,
    };
  }
}

// Export singleton instance
export const sourceAttributionService = new SourceAttributionService();
