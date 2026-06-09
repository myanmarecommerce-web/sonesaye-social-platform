/**
 * Source Attribution Service (Knowledge Layer)
 *
 * Tracks answer origins, attaches source references, and supports explainability.
 */

export interface Source {
  id: string;
  type: string;
  title: string;
  url?: string;
  confidence: number;
  relevance: number;
}

export interface Citation {
  sourceId: string;
  text: string;
  pageNumber?: number;
  timestamp: number;
}

export interface TrustScore {
  overall: number;
  sourceReliability: number;
  dataRecency: number;
  conflictResolution: number;
  expertValidation: number;
}

export interface CitationGraph {
  nodes: Array<{ id: string; label: string; type: string }>;
  edges: Array<{ source: string; target: string; weight: number }>;
}

export interface SourceAttribution {
  answerId: string;
  sources: Source[];
  citations: Citation[];
  trustScore: TrustScore;
  citationGraph: CitationGraph;
  explanation: string;
}

/**
 * Source Attribution Service
 */
export class SourceAttributionService {
  private attributions: Map<string, SourceAttribution> = new Map();

  /**
   * Attach sources to an answer
   */
  attachSources(answerId: string, sources: Source[], citations: Citation[]): SourceAttribution {
    // Validate sources
    const validSources = sources.filter((s) => s.confidence > 0);

    // Create attribution
    const attribution: SourceAttribution = {
      answerId,
      sources: validSources,
      citations,
      trustScore: this.calculateTrustScore(validSources),
      citationGraph: this.buildCitationGraph(validSources),
      explanation: this.generateExplanation(validSources),
    };

    this.attributions.set(answerId, attribution);
    return attribution;
  }

  /**
   * Calculate trust score
   */
  private calculateTrustScore(sources: Source[]): TrustScore {
    if (sources.length === 0) {
      return {
        overall: 0,
        sourceReliability: 0,
        dataRecency: 0,
        conflictResolution: 0,
        expertValidation: 0,
      };
    }

    const avgConfidence = sources.reduce((sum, s) => sum + s.confidence, 0) / sources.length;
    const avgRelevance = sources.reduce((sum, s) => sum + s.relevance, 0) / sources.length;

    return {
      overall: (avgConfidence + avgRelevance) / 2,
      sourceReliability: avgConfidence,
      dataRecency: 0.8, // Placeholder
      conflictResolution: 0.9, // Placeholder
      expertValidation: 0.85, // Placeholder
    };
  }

  /**
   * Build citation graph
   */
  private buildCitationGraph(sources: Source[]): CitationGraph {
    const nodes = sources.map((s) => ({
      id: s.id,
      label: s.title,
      type: s.type,
    }));

    // Create edges based on relevance
    const edges = [];
    for (let i = 0; i < sources.length; i++) {
      for (let j = i + 1; j < sources.length; j++) {
        edges.push({
          source: sources[i].id,
          target: sources[j].id,
          weight: Math.min(sources[i].relevance, sources[j].relevance),
        });
      }
    }

    return { nodes, edges };
  }

  /**
   * Generate explanation
   */
  private generateExplanation(sources: Source[]): string {
    if (sources.length === 0) return "No sources available";

    const topSources = sources.slice(0, 3);
    const sourceList = topSources.map((s) => `${s.title} (${s.type})`).join(", ");

    return `This answer is based on ${sources.length} sources: ${sourceList}`;
  }

  /**
   * Explain answer with sources
   */
  explainAnswer(answerId: string): {
    answer: string;
    explanation: string;
    sources: Source[];
    trustScore: TrustScore;
  } | null {
    const attribution = this.attributions.get(answerId);
    if (!attribution) return null;

    return {
      answer: answerId,
      explanation: attribution.explanation,
      sources: attribution.sources,
      trustScore: attribution.trustScore,
    };
  }

  /**
   * Get source attribution
   */
  getAttribution(answerId: string): SourceAttribution | null {
    return this.attributions.get(answerId) || null;
  }

  /**
   * Validate sources
   */
  validateSources(sources: Source[]): {
    valid: number;
    invalid: number;
    issues: string[];
  } {
    const issues: string[] = [];
    let valid = 0;
    let invalid = 0;

    for (const source of sources) {
      if (source.confidence <= 0) {
        invalid++;
        issues.push(`Source ${source.id} has invalid confidence`);
      } else if (source.relevance < 0 || source.relevance > 1) {
        invalid++;
        issues.push(`Source ${source.id} has invalid relevance`);
      } else {
        valid++;
      }
    }

    return { valid, invalid, issues };
  }

  /**
   * Get citation graph
   */
  getCitationGraph(answerId: string): CitationGraph | null {
    const attribution = this.attributions.get(answerId);
    return attribution?.citationGraph || null;
  }

  /**
   * Export attribution
   */
  exportAttribution(answerId: string): Record<string, unknown> | null {
    const attribution = this.attributions.get(answerId);
    if (!attribution) return null;

    return {
      answerId: attribution.answerId,
      sourceCount: attribution.sources.length,
      citationCount: attribution.citations.length,
      trustScore: attribution.trustScore,
      explanation: attribution.explanation,
    };
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalAttributions: number;
    avgSourcesPerAttribution: number;
    avgTrustScore: number;
    avgCitations: number;
  } {
    const attributions = Array.from(this.attributions.values());

    if (attributions.length === 0) {
      return {
        totalAttributions: 0,
        avgSourcesPerAttribution: 0,
        avgTrustScore: 0,
        avgCitations: 0,
      };
    }

    const avgSourcesPerAttribution =
      attributions.reduce((sum, a) => sum + a.sources.length, 0) / attributions.length;
    const avgTrustScore =
      attributions.reduce((sum, a) => sum + a.trustScore.overall, 0) / attributions.length;
    const avgCitations =
      attributions.reduce((sum, a) => sum + a.citations.length, 0) / attributions.length;

    return {
      totalAttributions: attributions.length,
      avgSourcesPerAttribution,
      avgTrustScore,
      avgCitations,
    };
  }

  /**
   * Clear old attributions
   */
  clearOldAttributions(olderThan: number): number {
    const now = Date.now();
    let count = 0;

    for (const [id, attribution] of this.attributions.entries()) {
      // Check if any citation is older than threshold
      const hasOldCitation = attribution.citations.some((c) => now - c.timestamp > olderThan);
      if (hasOldCitation) {
        this.attributions.delete(id);
        count++;
      }
    }

    return count;
  }
}

// Export factory function
export function createSourceAttributionService(): SourceAttributionService {
  return new SourceAttributionService();
}
