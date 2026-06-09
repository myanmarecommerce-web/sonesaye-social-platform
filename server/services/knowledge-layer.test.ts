import { describe, it, expect, beforeEach } from "vitest";
import { createKnowledgeOrchestratorService } from "./knowledge-orchestrator.service";
import { createSourceAttributionService } from "./source-attribution-knowledge.service";
import { createReasoningEngineService } from "./reasoning-engine.service";
import { createCrossDomainSynthesisService } from "./cross-domain-synthesis.service";
import { createRecommendationReasoningService } from "./recommendation-reasoning.service";
import { createKnowledgeAnalyticsService } from "./knowledge-analytics.service";

describe("Phase 12E: Knowledge & Reasoning Layer", () => {
  let knowledgeOrchestrator: ReturnType<typeof createKnowledgeOrchestratorService>;
  let sourceAttribution: ReturnType<typeof createSourceAttributionService>;
  let reasoningEngine: ReturnType<typeof createReasoningEngineService>;
  let crossDomainSynthesis: ReturnType<typeof createCrossDomainSynthesisService>;
  let recommendationReasoning: ReturnType<typeof createRecommendationReasoningService>;
  let knowledgeAnalytics: ReturnType<typeof createKnowledgeAnalyticsService>;

  beforeEach(() => {
    knowledgeOrchestrator = createKnowledgeOrchestratorService();
    sourceAttribution = createSourceAttributionService();
    reasoningEngine = createReasoningEngineService();
    crossDomainSynthesis = createCrossDomainSynthesisService();
    recommendationReasoning = createRecommendationReasoningService();
    knowledgeAnalytics = createKnowledgeAnalyticsService();
  });

  describe("Knowledge Orchestrator", () => {
    it("should gather knowledge from sources", () => {
      const sources = [
        {
          id: "src1",
          type: "search",
          data: { content: "test" },
          confidence: 0.9,
          timestamp: Date.now(),
        },
        {
          id: "src2",
          type: "search",
          data: { content: "test2" },
          confidence: 0.8,
          timestamp: Date.now(),
        },
      ];

      const result = knowledgeOrchestrator.gatherKnowledge("test query", sources);

      expect(result.gathered).toHaveLength(2);
      expect(result.totalConfidence).toBeGreaterThan(0.7);
      expect(result.sourceTypes).toContain("search");
    });

    it("should merge knowledge from multiple sources", () => {
      const sources = [
        {
          id: "src1",
          type: "search",
          data: { title: "Test", category: "tech" },
          confidence: 0.9,
          timestamp: Date.now(),
        },
      ];

      const merged = knowledgeOrchestrator.mergeKnowledge(sources, "test");

      expect(merged.query).toBe("test");
      expect(merged.sources).toHaveLength(1);
      expect(merged.confidence).toBeGreaterThan(0);
    });

    it("should rank confidence", () => {
      const sources = [
        {
          id: "src1",
          type: "search",
          data: {},
          confidence: 0.9,
          timestamp: Date.now(),
        },
      ];

      const merged = knowledgeOrchestrator.mergeKnowledge(sources, "test");
      const ranked = knowledgeOrchestrator.rankConfidence(merged);

      expect(ranked.overallConfidence).toBeGreaterThan(0);
      expect(ranked.trustLevel).toBeDefined();
    });

    it("should build knowledge package", () => {
      const sources = [
        {
          id: "src1",
          type: "search",
          data: {},
          confidence: 0.9,
          timestamp: Date.now(),
        },
      ];

      const merged = knowledgeOrchestrator.mergeKnowledge(sources, "test");
      const pkg = knowledgeOrchestrator.buildKnowledgePackage(
        "test",
        merged,
        "Test answer",
        "Test reasoning"
      );

      expect(pkg.query).toBe("test");
      expect(pkg.answer).toBe("Test answer");
      expect(pkg.confidence).toBeGreaterThan(0);
    });
  });

  describe("Source Attribution", () => {
    it("should attach sources to answer", () => {
      const sources = [
        { id: "s1", type: "post", title: "Post 1", confidence: 0.9, relevance: 0.8 },
      ];

      const attribution = sourceAttribution.attachSources("ans1", sources, []);

      expect(attribution.answerId).toBe("ans1");
      expect(attribution.sources).toHaveLength(1);
      expect(attribution.trustScore.overall).toBeGreaterThan(0);
    });

    it("should calculate trust score", () => {
      const sources = [
        { id: "s1", type: "post", title: "Post 1", confidence: 0.9, relevance: 0.8 },
        { id: "s2", type: "post", title: "Post 2", confidence: 0.7, relevance: 0.6 },
      ];

      const attribution = sourceAttribution.attachSources("ans1", sources, []);

      expect(attribution.trustScore.overall).toBeGreaterThan(0);
      expect(attribution.trustScore.sourceReliability).toBeGreaterThan(0);
    });

    it("should validate sources", () => {
      const sources = [
        { id: "s1", type: "post", title: "Post 1", confidence: 0.9, relevance: 0.8 },
        { id: "s2", type: "post", title: "Post 2", confidence: -0.1, relevance: 0.6 },
      ];

      const validation = sourceAttribution.validateSources(sources);

      expect(validation.valid).toBe(1);
      expect(validation.invalid).toBe(1);
    });
  });

  describe("Reasoning Engine", () => {
    it("should reason over knowledge", () => {
      const evidence = [
        {
          id: "e1",
          type: "fact",
          content: "Test fact",
          strength: 0.9,
          source: "src1",
          timestamp: Date.now(),
        },
      ];

      const step = reasoningEngine.reasonOverKnowledge("test", { key: "value" }, evidence);

      expect(step.input).toBe("test");
      expect(step.confidence).toBeGreaterThan(0);
      expect(step.evidence).toHaveLength(1);
    });

    it("should generate conclusion", () => {
      const evidence = [
        {
          id: "e1",
          type: "fact",
          content: "Test fact",
          strength: 0.9,
          source: "src1",
          timestamp: Date.now(),
        },
      ];

      const step = reasoningEngine.reasonOverKnowledge("test", { key: "value" }, evidence);
      const conclusion = reasoningEngine.generateConclusion([step], "test");

      expect(conclusion.conclusion).toBeDefined();
      expect(conclusion.confidence).toBeGreaterThan(0);
    });

    it("should evaluate evidence", () => {
      const evidence = [
        {
          id: "e1",
          type: "fact",
          content: "Test fact",
          strength: 0.9,
          source: "src1",
          timestamp: Date.now(),
        },
        {
          id: "e2",
          type: "fact",
          content: "Test fact 2",
          strength: 0.3,
          source: "src2",
          timestamp: Date.now(),
        },
      ];

      const evaluation = reasoningEngine.evaluateEvidence(evidence);

      expect(evaluation.totalEvidence).toBe(2);
      expect(evaluation.strongEvidence).toBe(1);
      expect(evaluation.avgStrength).toBeGreaterThan(0);
    });
  });

  describe("Cross-Domain Synthesis", () => {
    it("should synthesize domains", () => {
      const domainData = [
        {
          domain: "posts",
          data: { content: "test" },
          confidence: 0.9,
          timestamp: Date.now(),
        },
        {
          domain: "marketplace",
          data: { products: [] },
          confidence: 0.8,
          timestamp: Date.now(),
        },
      ];

      const result = crossDomainSynthesis.synthesizeDomains("test", domainData);

      expect(result.synthesized).toHaveLength(2);
      expect(result.domainCount).toBe(2);
      expect(result.avgConfidence).toBeGreaterThan(0.7);
    });

    it("should build cross-domain summary", () => {
      const domainData = [
        {
          domain: "posts",
          data: { content: "test" },
          confidence: 0.9,
          timestamp: Date.now(),
        },
      ];

      const summary = crossDomainSynthesis.buildCrossDomainSummary("test", domainData);

      expect(summary.query).toBe("test");
      expect(summary.domains).toContain("posts");
      expect(summary.summary).toBeDefined();
    });

    it("should identify relationships", () => {
      const domainData = [
        {
          domain: "posts",
          data: {},
          confidence: 0.9,
          timestamp: Date.now(),
        },
        {
          domain: "marketplace",
          data: {},
          confidence: 0.8,
          timestamp: Date.now(),
        },
      ];

      const relationships = crossDomainSynthesis.identifyRelationships(domainData);

      expect(relationships.length).toBeGreaterThan(0);
      expect(relationships[0].connection).toBeDefined();
    });
  });

  describe("Recommendation Reasoning", () => {
    it("should explain recommendation", () => {
      const explanation = recommendationReasoning.explainRecommendation(
        "rec1",
        "item1",
        "post",
        0.85,
        [
          {
            name: "Interest Alignment",
            weight: 0.4,
            value: 0.9,
            explanation: "Matches interests",
          },
        ]
      );

      expect(explanation.recommendationId).toBe("rec1");
      expect(explanation.reasoning).toBeDefined();
      expect(explanation.confidence).toBeGreaterThan(0);
    });

    it("should generate recommendation factors", () => {
      const factors = recommendationReasoning.generateRecommendationFactors(
        { tech: 0.8 },
        { type: "post" },
        { views: 100 }
      );

      expect(factors.length).toBeGreaterThan(0);
      expect(factors[0].name).toBeDefined();
      expect(factors[0].weight).toBeGreaterThan(0);
    });

    it("should score recommendation", () => {
      const factors = [
        {
          name: "Interest",
          weight: 0.5,
          value: 0.9,
          explanation: "test",
        },
      ];

      const scored = recommendationReasoning.scoreRecommendation(factors);

      expect(scored.score).toBeGreaterThan(0);
      expect(scored.breakdown).toBeDefined();
    });
  });

  describe("Knowledge Analytics", () => {
    it("should track knowledge usage", () => {
      const event = knowledgeAnalytics.trackKnowledgeUsage("test", 2, 0.85, 100, true);

      expect(event.query).toBe("test");
      expect(event.sourceCount).toBe(2);
      expect(event.successful).toBe(true);
    });

    it("should generate analytics report", () => {
      knowledgeAnalytics.trackKnowledgeUsage("test1", 2, 0.85, 100, true);
      knowledgeAnalytics.trackKnowledgeUsage("test2", 3, 0.75, 150, true);

      const report = knowledgeAnalytics.generateAnalyticsReport();

      expect(report.totalQueries).toBe(2);
      expect(report.avgConfidence).toBeGreaterThan(0.7);
      expect(report.successRate).toBe(100);
    });

    it("should get analytics summary", () => {
      knowledgeAnalytics.trackKnowledgeUsage("test", 2, 0.85, 100, true);

      const summary = knowledgeAnalytics.getAnalyticsSummary();

      expect(summary.totalEvents).toBeGreaterThan(0);
      expect(summary.avgConfidence).toBeGreaterThan(0);
    });

    it("should get confidence distribution", () => {
      knowledgeAnalytics.trackKnowledgeUsage("test1", 2, 0.85, 100, true);
      knowledgeAnalytics.trackKnowledgeUsage("test2", 2, 0.45, 100, true);

      const distribution = knowledgeAnalytics.getConfidenceDistribution();

      expect(distribution.high).toBeGreaterThan(0);
      expect(distribution.avgConfidence).toBeGreaterThan(0);
    });
  });

  describe("Integration Tests", () => {
    it("should perform end-to-end knowledge workflow", () => {
      // Gather knowledge
      const sources = [
        {
          id: "src1",
          type: "search",
          data: { content: "test" },
          confidence: 0.9,
          timestamp: Date.now(),
        },
      ];

      const gathered = knowledgeOrchestrator.gatherKnowledge("test query", sources);
      expect(gathered.gathered).toHaveLength(1);

      // Merge knowledge
      const merged = knowledgeOrchestrator.mergeKnowledge(gathered.gathered, "test query");
      expect(merged.sources).toHaveLength(1);

      // Rank confidence
      const ranked = knowledgeOrchestrator.rankConfidence(merged);
      expect(ranked.overallConfidence).toBeGreaterThan(0);

      // Build package
      const pkg = knowledgeOrchestrator.buildKnowledgePackage(
        "test query",
        merged,
        "Answer",
        "Reasoning"
      );
      expect(pkg.query).toBe("test query");
    });

    it("should perform reasoning with evidence", () => {
      const evidence = [
        {
          id: "e1",
          type: "fact",
          content: "Evidence 1",
          strength: 0.9,
          source: "src1",
          timestamp: Date.now(),
        },
      ];

      const step = reasoningEngine.reasonOverKnowledge("query", { data: "test" }, evidence);
      const conclusion = reasoningEngine.generateConclusion([step], "query");

      expect(conclusion.conclusion).toBeDefined();
      expect(conclusion.confidence).toBeGreaterThan(0);
    });

    it("should handle cross-domain synthesis with analytics", () => {
      const domainData = [
        {
          domain: "posts",
          data: { content: "test" },
          confidence: 0.9,
          timestamp: Date.now(),
        },
      ];

      const synthesis = crossDomainSynthesis.buildCrossDomainSummary("test", domainData);
      knowledgeAnalytics.trackKnowledgeUsage("test", 1, synthesis.confidence, 100, true);

      const summary = knowledgeAnalytics.getAnalyticsSummary();
      expect(summary.totalEvents).toBeGreaterThan(0);
    });
  });
});
