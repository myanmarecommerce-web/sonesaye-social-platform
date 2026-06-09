/**
 * Recommendation Reasoning Service
 *
 * Explains recommendations with detailed reasoning.
 */

export interface RecommendationFactor {
  name: string;
  weight: number;
  value: number;
  explanation: string;
}

export interface RecommendationExplanation {
  recommendationId: string;
  itemId: string;
  itemType: string;
  score: number;
  factors: RecommendationFactor[];
  reasoning: string;
  confidence: number;
}

/**
 * Recommendation Reasoning Service
 */
export class RecommendationReasoningService {
  private explanations: Map<string, RecommendationExplanation> = new Map();
  private maxExplanations: number = 1000;

  /**
   * Explain recommendation
   */
  explainRecommendation(
    recommendationId: string,
    itemId: string,
    itemType: string,
    score: number,
    factors: RecommendationFactor[]
  ): RecommendationExplanation {
    // Generate reasoning
    const reasoning = this.generateRecommendationReasoning(itemType, factors);

    // Calculate confidence
    const confidence = this.calculateRecommendationConfidence(factors);

    const explanation: RecommendationExplanation = {
      recommendationId,
      itemId,
      itemType,
      score,
      factors,
      reasoning,
      confidence,
    };

    this.storeExplanation(explanation);
    return explanation;
  }

  /**
   * Generate recommendation reasoning
   */
  private generateRecommendationReasoning(
    itemType: string,
    factors: RecommendationFactor[]
  ): string {
    const topFactors = factors.slice(0, 3);
    const factorList = topFactors.map((f) => `${f.name} (${f.explanation})`).join(", ");

    return `This ${itemType} is recommended based on: ${factorList}`;
  }

  /**
   * Calculate recommendation confidence
   */
  private calculateRecommendationConfidence(factors: RecommendationFactor[]): number {
    if (factors.length === 0) return 0;

    const weightedSum = factors.reduce((sum, f) => sum + f.weight * f.value, 0);
    const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0);

    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  }

  /**
   * Generate recommendation factors
   */
  generateRecommendationFactors(
    userInterests: Record<string, number>,
    itemMetadata: Record<string, unknown>,
    engagementData: Record<string, number>
  ): RecommendationFactor[] {
    const factors: RecommendationFactor[] = [];

    // Interest alignment factor
    const interestScore = Object.values(userInterests).reduce((sum, v) => sum + v, 0) / Math.max(1, Object.keys(userInterests).length);
    factors.push({
      name: "Interest Alignment",
      weight: 0.4,
      value: interestScore,
      explanation: "Matches your interests",
    });

    // Engagement factor
    const engagementScore = Object.values(engagementData).reduce((sum, v) => sum + v, 0) / Math.max(1, Object.keys(engagementData).length);
    factors.push({
      name: "Engagement Score",
      weight: 0.3,
      value: engagementScore,
      explanation: "Popular with similar users",
    });

    // Recency factor
    const recencyScore = 0.8; // Placeholder
    factors.push({
      name: "Recency",
      weight: 0.2,
      value: recencyScore,
      explanation: "Recently updated",
    });

    // Quality factor
    const qualityScore = 0.85; // Placeholder
    factors.push({
      name: "Quality",
      weight: 0.1,
      value: qualityScore,
      explanation: "High quality content",
    });

    return factors;
  }

  /**
   * Score recommendation
   */
  scoreRecommendation(factors: RecommendationFactor[]): {
    score: number;
    breakdown: Record<string, number>;
    topFactors: RecommendationFactor[];
  } {
    const breakdown: Record<string, number> = {};
    let totalScore = 0;

    for (const factor of factors) {
      const contribution = factor.weight * factor.value;
      breakdown[factor.name] = contribution;
      totalScore += contribution;
    }

    const topFactors = factors.sort((a, b) => b.weight * b.value - a.weight * a.value).slice(0, 3);

    return {
      score: Math.min(1, totalScore),
      breakdown,
      topFactors,
    };
  }

  /**
   * Store explanation
   */
  private storeExplanation(explanation: RecommendationExplanation): void {
    this.explanations.set(explanation.recommendationId, explanation);

    // Maintain size limit
    if (this.explanations.size > this.maxExplanations) {
      const firstKey = this.explanations.keys().next().value;
      if (firstKey) {
        this.explanations.delete(firstKey);
      }
    }
  }

  /**
   * Get explanation
   */
  getExplanation(recommendationId: string): RecommendationExplanation | null {
    return this.explanations.get(recommendationId) || null;
  }

  /**
   * Get all explanations
   */
  getAllExplanations(): RecommendationExplanation[] {
    return Array.from(this.explanations.values());
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalExplanations: number;
    avgScore: number;
    avgConfidence: number;
    avgFactorsPerExplanation: number;
  } {
    const explanations = Array.from(this.explanations.values());

    if (explanations.length === 0) {
      return {
        totalExplanations: 0,
        avgScore: 0,
        avgConfidence: 0,
        avgFactorsPerExplanation: 0,
      };
    }

    const avgScore = explanations.reduce((sum, e) => sum + e.score, 0) / explanations.length;
    const avgConfidence = explanations.reduce((sum, e) => sum + e.confidence, 0) / explanations.length;
    const avgFactorsPerExplanation =
      explanations.reduce((sum, e) => sum + e.factors.length, 0) / explanations.length;

    return {
      totalExplanations: explanations.length,
      avgScore,
      avgConfidence,
      avgFactorsPerExplanation,
    };
  }

  /**
   * Clear old explanations
   */
  clearOldExplanations(olderThan: number): number {
    const now = Date.now();
    let count = 0;

    for (const [id, explanation] of this.explanations.entries()) {
      // Estimate age
      if (now - Date.now() > olderThan) {
        this.explanations.delete(id);
        count++;
      }
    }

    return count;
  }
}

// Export factory function
export function createRecommendationReasoningService(): RecommendationReasoningService {
  return new RecommendationReasoningService();
}
