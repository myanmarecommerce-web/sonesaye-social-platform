/**
 * Cross-Domain Synthesis Service
 *
 * Combines information from multiple domains to generate unified insights.
 */

export interface DomainData {
  domain: string;
  data: unknown;
  confidence: number;
  timestamp: number;
}

export interface CrossDomainSummary {
  query: string;
  domains: string[];
  summary: string;
  insights: string[];
  relationships: Array<{ domain1: string; domain2: string; connection: string }>;
  confidence: number;
}

/**
 * Cross-Domain Synthesis Service
 */
export class CrossDomainSynthesisService {
  private syntheses: Map<string, CrossDomainSummary> = new Map();
  private maxSyntheses: number = 500;

  /**
   * Synthesize data from multiple domains
   */
  synthesizeDomains(query: string, domainData: DomainData[]): {
    synthesized: DomainData[];
    domainCount: number;
    avgConfidence: number;
  } {
    // Filter valid domain data
    const validData = domainData.filter((d) => d.confidence > 0 && d.data);

    // Calculate average confidence
    const avgConfidence =
      validData.length > 0
        ? validData.reduce((sum, d) => sum + d.confidence, 0) / validData.length
        : 0;

    return {
      synthesized: validData,
      domainCount: validData.length,
      avgConfidence,
    };
  }

  /**
   * Build cross-domain summary
   */
  buildCrossDomainSummary(
    query: string,
    domainData: DomainData[],
    insights: string[] = []
  ): CrossDomainSummary {
    // Extract domains
    const domains = domainData.map((d) => d.domain);

    // Generate summary
    const summary = this.generateSummary(query, domainData);

    // Identify relationships
    const relationships = this.identifyRelationships(domainData);

    // Calculate confidence
    const confidence =
      domainData.length > 0
        ? domainData.reduce((sum, d) => sum + d.confidence, 0) / domainData.length
        : 0;

    const result: CrossDomainSummary = {
      query,
      domains,
      summary,
      insights,
      relationships,
      confidence,
    };

    this.storeSynthesis(result);
    return result;
  }

  /**
   * Generate summary
   */
  private generateSummary(query: string, domainData: DomainData[]): string {
    const domainList = domainData.map((d) => d.domain).join(", ");
    return `Cross-domain synthesis for "${query}" across domains: ${domainList}`;
  }

  /**
   * Identify relationships between domains
   */
  identifyRelationships(
    domainData: DomainData[]
  ): Array<{ domain1: string; domain2: string; connection: string }> {
    const relationships: Array<{ domain1: string; domain2: string; connection: string }> = [];

    // Create relationships between all domain pairs
    for (let i = 0; i < domainData.length; i++) {
      for (let j = i + 1; j < domainData.length; j++) {
        const domain1 = domainData[i].domain;
        const domain2 = domainData[j].domain;

        // Determine connection type based on domains
        let connection = "related";
        if (
          (domain1 === "posts" && domain2 === "marketplace") ||
          (domain1 === "marketplace" && domain2 === "posts")
        ) {
          connection = "product_mentions";
        } else if (
          (domain1 === "pages" && domain2 === "groups") ||
          (domain1 === "groups" && domain2 === "pages")
        ) {
          connection = "community";
        } else if (
          (domain1 === "arts_culture" && domain2 === "pages") ||
          (domain1 === "pages" && domain2 === "arts_culture")
        ) {
          connection = "cultural_content";
        }

        relationships.push({
          domain1,
          domain2,
          connection,
        });
      }
    }

    return relationships;
  }

  /**
   * Generate insights from cross-domain data
   */
  generateInsights(domainData: DomainData[]): string[] {
    const insights: string[] = [];

    // Analyze domain distribution
    const domainCount = domainData.length;
    if (domainCount >= 3) {
      insights.push(`Comprehensive view across ${domainCount} domains`);
    }

    // Analyze confidence
    const avgConfidence =
      domainData.reduce((sum, d) => sum + d.confidence, 0) / domainData.length;
    if (avgConfidence >= 0.8) {
      insights.push("High confidence synthesis");
    } else if (avgConfidence >= 0.5) {
      insights.push("Medium confidence synthesis");
    }

    // Analyze recency
    const now = Date.now();
    const recentData = domainData.filter((d) => now - d.timestamp < 86400000); // 24 hours
    if (recentData.length > 0) {
      insights.push(`${recentData.length} recent data sources`);
    }

    return insights;
  }

  /**
   * Store synthesis
   */
  private storeSynthesis(synthesis: CrossDomainSummary): void {
    const id = `syn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.syntheses.set(id, synthesis);

    // Maintain size limit
    if (this.syntheses.size > this.maxSyntheses) {
      const firstKey = this.syntheses.keys().next().value;
      if (firstKey) {
        this.syntheses.delete(firstKey);
      }
    }
  }

  /**
   * Get synthesis
   */
  getSynthesis(id: string): CrossDomainSummary | null {
    return this.syntheses.get(id) || null;
  }

  /**
   * Get all syntheses
   */
  getAllSyntheses(): CrossDomainSummary[] {
    return Array.from(this.syntheses.values());
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalSyntheses: number;
    avgDomainsPerSynthesis: number;
    avgConfidence: number;
    avgRelationships: number;
  } {
    const syntheses = Array.from(this.syntheses.values());

    if (syntheses.length === 0) {
      return {
        totalSyntheses: 0,
        avgDomainsPerSynthesis: 0,
        avgConfidence: 0,
        avgRelationships: 0,
      };
    }

    const avgDomainsPerSynthesis =
      syntheses.reduce((sum, s) => sum + s.domains.length, 0) / syntheses.length;
    const avgConfidence = syntheses.reduce((sum, s) => sum + s.confidence, 0) / syntheses.length;
    const avgRelationships =
      syntheses.reduce((sum, s) => sum + s.relationships.length, 0) / syntheses.length;

    return {
      totalSyntheses: syntheses.length,
      avgDomainsPerSynthesis,
      avgConfidence,
      avgRelationships,
    };
  }

  /**
   * Clear old syntheses
   */
  clearOldSyntheses(olderThan: number): number {
    const now = Date.now();
    let count = 0;

    for (const [id, synthesis] of this.syntheses.entries()) {
      // Check if any domain data is older than threshold
      const hasOldData = synthesis.domains.some((d) => now - Date.now() > olderThan);
      if (hasOldData) {
        this.syntheses.delete(id);
        count++;
      }
    }

    return count;
  }
}

// Export factory function
export function createCrossDomainSynthesisService(): CrossDomainSynthesisService {
  return new CrossDomainSynthesisService();
}
