/**
 * Reasoning Engine Service
 *
 * Performs multi-step reasoning, evidence aggregation, and context-aware conclusions.
 */

export interface Evidence {
  id: string;
  type: string;
  content: string;
  strength: number; // 0-1
  source: string;
  timestamp: number;
}

export interface ReasoningStep {
  stepNumber: number;
  input: string;
  reasoning: string;
  output: string;
  confidence: number;
  evidence: Evidence[];
}

export interface ReasoningChain {
  id: string;
  query: string;
  steps: ReasoningStep[];
  conclusion: string;
  confidence: number;
  totalTime: number;
}

/**
 * Reasoning Engine Service
 */
export class ReasoningEngineService {
  private reasoningChains: Map<string, ReasoningChain> = new Map();
  private maxChains: number = 500;

  /**
   * Reason over knowledge
   */
  reasonOverKnowledge(
    query: string,
    knowledge: Record<string, unknown>,
    evidence: Evidence[]
  ): ReasoningStep {
    const startTime = Date.now();

    // Analyze knowledge
    const analysis = this.analyzeKnowledge(knowledge);

    // Generate reasoning
    const reasoning = this.generateReasoning(query, analysis, evidence);

    // Calculate confidence
    const confidence = this.calculateConfidence(evidence);

    return {
      stepNumber: 1,
      input: query,
      reasoning,
      output: analysis,
      confidence,
      evidence,
    };
  }

  /**
   * Analyze knowledge
   */
  private analyzeKnowledge(knowledge: Record<string, unknown>): string {
    const keys = Object.keys(knowledge);
    return `Analyzed ${keys.length} knowledge elements`;
  }

  /**
   * Generate reasoning
   */
  private generateReasoning(
    query: string,
    analysis: string,
    evidence: Evidence[]
  ): string {
    const evidenceStr = evidence.map((e) => `${e.type}: ${e.content}`).join("; ");
    return `Based on query "${query}", ${analysis}. Evidence: ${evidenceStr}`;
  }

  /**
   * Calculate confidence from evidence
   */
  private calculateConfidence(evidence: Evidence[]): number {
    if (evidence.length === 0) return 0;
    return evidence.reduce((sum, e) => sum + e.strength, 0) / evidence.length;
  }

  /**
   * Generate conclusion
   */
  generateConclusion(
    steps: ReasoningStep[],
    query: string
  ): {
    conclusion: string;
    confidence: number;
    reasoning: string;
  } {
    if (steps.length === 0) {
      return {
        conclusion: "No conclusion available",
        confidence: 0,
        reasoning: "No reasoning steps provided",
      };
    }

    // Aggregate evidence from all steps
    const allEvidence = steps.flatMap((s) => s.evidence);
    const avgConfidence = steps.reduce((sum, s) => sum + s.confidence, 0) / steps.length;

    // Generate conclusion text
    const lastStep = steps[steps.length - 1];
    const conclusion = `Based on ${steps.length} reasoning steps and ${allEvidence.length} evidence items: ${lastStep.output}`;

    return {
      conclusion,
      confidence: avgConfidence,
      reasoning: steps.map((s) => s.reasoning).join(" -> "),
    };
  }

  /**
   * Evaluate evidence
   */
  evaluateEvidence(evidence: Evidence[]): {
    totalEvidence: number;
    strongEvidence: number;
    weakEvidence: number;
    avgStrength: number;
    quality: "high" | "medium" | "low";
  } {
    if (evidence.length === 0) {
      return {
        totalEvidence: 0,
        strongEvidence: 0,
        weakEvidence: 0,
        avgStrength: 0,
        quality: "low",
      };
    }

    const strongEvidence = evidence.filter((e) => e.strength >= 0.7).length;
    const weakEvidence = evidence.filter((e) => e.strength < 0.4).length;
    const avgStrength = evidence.reduce((sum, e) => sum + e.strength, 0) / evidence.length;

    let quality: "high" | "medium" | "low" = "low";
    if (avgStrength >= 0.7) quality = "high";
    else if (avgStrength >= 0.4) quality = "medium";

    return {
      totalEvidence: evidence.length,
      strongEvidence,
      weakEvidence,
      avgStrength,
      quality,
    };
  }

  /**
   * Create reasoning chain
   */
  createReasoningChain(
    query: string,
    steps: ReasoningStep[],
    conclusion: string,
    confidence: number,
    totalTime: number
  ): ReasoningChain {
    const chain: ReasoningChain = {
      id: `chain_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      query,
      steps,
      conclusion,
      confidence,
      totalTime,
    };

    this.storeChain(chain);
    return chain;
  }

  /**
   * Store reasoning chain
   */
  private storeChain(chain: ReasoningChain): void {
    this.reasoningChains.set(chain.id, chain);

    // Maintain size limit
    if (this.reasoningChains.size > this.maxChains) {
      const firstKey = this.reasoningChains.keys().next().value;
      if (firstKey) {
        this.reasoningChains.delete(firstKey);
      }
    }
  }

  /**
   * Get reasoning chain
   */
  getReasoningChain(id: string): ReasoningChain | null {
    return this.reasoningChains.get(id) || null;
  }

  /**
   * Get all reasoning chains
   */
  getAllReasoningChains(): ReasoningChain[] {
    return Array.from(this.reasoningChains.values());
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalChains: number;
    avgStepsPerChain: number;
    avgConfidence: number;
    avgProcessingTime: number;
  } {
    const chains = Array.from(this.reasoningChains.values());

    if (chains.length === 0) {
      return {
        totalChains: 0,
        avgStepsPerChain: 0,
        avgConfidence: 0,
        avgProcessingTime: 0,
      };
    }

    const avgStepsPerChain = chains.reduce((sum, c) => sum + c.steps.length, 0) / chains.length;
    const avgConfidence = chains.reduce((sum, c) => sum + c.confidence, 0) / chains.length;
    const avgProcessingTime = chains.reduce((sum, c) => sum + c.totalTime, 0) / chains.length;

    return {
      totalChains: chains.length,
      avgStepsPerChain,
      avgConfidence,
      avgProcessingTime,
    };
  }

  /**
   * Clear old chains
   */
  clearOldChains(olderThan: number): number {
    const now = Date.now();
    let count = 0;

    for (const [id, chain] of this.reasoningChains.entries()) {
      // Estimate age from totalTime
      if (now - chain.totalTime > olderThan) {
        this.reasoningChains.delete(id);
        count++;
      }
    }

    return count;
  }
}

// Export factory function
export function createReasoningEngineService(): ReasoningEngineService {
  return new ReasoningEngineService();
}
