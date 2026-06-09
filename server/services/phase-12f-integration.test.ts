import { describe, it, expect, beforeEach } from "vitest";
import { createAIRouterService } from "./ai-router-orchestration.service";
import { createCapabilityRegistryService } from "./capability-registry.service";
import { createAIWorkflowEngine } from "./ai-workflow-engine.service";
import { createResponseGenerationService } from "./response-generation.service";
import {
  createAIObservabilityService,
  createAISafetyGovernanceService,
} from "./ai-observability-safety.service";

describe("Phase 12F: AI Router Integration", () => {
  let aiRouter: ReturnType<typeof createAIRouterService>;
  let capabilityRegistry: ReturnType<typeof createCapabilityRegistryService>;
  let workflowEngine: ReturnType<typeof createAIWorkflowEngine>;
  let responseGenerator: ReturnType<typeof createResponseGenerationService>;
  let observability: ReturnType<typeof createAIObservabilityService>;
  let safety: ReturnType<typeof createAISafetyGovernanceService>;

  beforeEach(() => {
    aiRouter = createAIRouterService();
    capabilityRegistry = createCapabilityRegistryService();
    workflowEngine = createAIWorkflowEngine();
    responseGenerator = createResponseGenerationService();
    observability = createAIObservabilityService();
    safety = createAISafetyGovernanceService();
    capabilityRegistry.initializeDefaults();
  });

  describe("AI Router Service", () => {
    it("should route search requests correctly", () => {
      const decision = aiRouter.routeRequest({
        userId: "user1",
        query: "find Myanmar photography",
        mode: "search",
      });

      expect(decision).toBeDefined();
      expect(decision.intent).toBeDefined();
      expect(decision.capabilities).toContain("search");
      expect(decision.confidence).toBeGreaterThan(0);
      expect(decision.executionPlan.length).toBeGreaterThan(0);
    });

    it("should route discovery requests correctly", () => {
      const decision = aiRouter.routeRequest({
        userId: "user1",
        query: "discover new artists",
        mode: "discovery",
      });

      expect(decision.intent).toBeDefined();
      expect(decision.capabilities).toContain("discovery");
    });

    it("should route recommendation requests correctly", () => {
      const decision = aiRouter.routeRequest({
        userId: "user1",
        query: "recommend products for me",
        mode: "recommendation",
      });

      expect(decision.capabilities).toContain("recommendations");
    });

    it("should route memory requests correctly", () => {
      const decision = aiRouter.routeRequest({
        userId: "user1",
        query: "what did we discuss before",
        mode: "memory",
      });

      expect(decision.capabilities).toContain("memory");
    });

    it("should route reasoning requests correctly", () => {
      const decision = aiRouter.routeRequest({
        userId: "user1",
        query: "explain why this is recommended",
        mode: "reasoning",
      });

      expect(decision.capabilities).toContain("reasoning");
    });

    it("should route hybrid requests with multiple capabilities", () => {
      const decision = aiRouter.routeRequest({
        userId: "user1",
        query: "find and recommend photography",
        mode: "hybrid",
      });

      expect(decision.capabilities.length).toBeGreaterThan(1);
    });

    it("should track metrics correctly", () => {
      aiRouter.routeRequest({
        userId: "user1",
        query: "search for content",
        mode: "search",
      });

      const metrics = aiRouter.getMetrics();
      expect(metrics.totalRequests).toBeGreaterThan(0);
      expect(metrics.capabilityUsage).toBeDefined();
      expect(metrics.intentDistribution).toBeDefined();
    });

    it("should maintain request history", () => {
      aiRouter.routeRequest({
        userId: "user1",
        query: "test query",
        mode: "search",
      });

      const history = aiRouter.getHistory(10);
      expect(history.length).toBeGreaterThan(0);
    });
  });

  describe("Capability Registry Service", () => {
    it("should register capabilities", () => {
      const cap = capabilityRegistry.registerCapability(
        "test_cap",
        "Test Capability",
        "A test capability",
        "test",
        { priority: 100 }
      );

      expect(cap.id).toBe("test_cap");
      expect(cap.enabled).toBe(true);
      expect(cap.priority).toBe(100);
    });

    it("should query capabilities", () => {
      const results = capabilityRegistry.queryCapabilities({
        category: "search",
        enabled: true,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].category).toBe("search");
      expect(results[0].enabled).toBe(true);
    });

    it("should get capabilities by category", () => {
      const results = capabilityRegistry.getByCategory("search");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].category).toBe("search");
    });

    it("should enable/disable capabilities", () => {
      capabilityRegistry.registerCapability("test", "Test", "Test", "test");
      capabilityRegistry.disableCapability("test");

      let cap = capabilityRegistry.getCapability("test");
      expect(cap?.enabled).toBe(false);

      capabilityRegistry.enableCapability("test");
      cap = capabilityRegistry.getCapability("test");
      expect(cap?.enabled).toBe(true);
    });

    it("should get statistics", () => {
      const stats = capabilityRegistry.getStatistics();
      expect(stats.total).toBeGreaterThan(0);
      expect(stats.enabled).toBeGreaterThan(0);
      expect(stats.byCategory).toBeDefined();
    });
  });

  describe("Workflow Engine", () => {
    it("should create workflows", () => {
      const workflowId = workflowEngine.createWorkflow([
        {
          stepId: "step1",
          capability: "search",
          input: { query: "test" },
          priority: 100,
          timeout: 5000,
          retryable: true,
        },
      ]);

      expect(workflowId).toBeDefined();
      expect(workflowId).toContain("workflow_");
    });

    it("should execute workflows", async () => {
      const workflowId = workflowEngine.createWorkflow([
        {
          stepId: "step1",
          capability: "search",
          input: { query: "test" },
          priority: 100,
          timeout: 5000,
          retryable: true,
        },
      ]);

      const result = await workflowEngine.executeWorkflow(workflowId);
      expect(result.status).toBeDefined();
      expect(result.duration).toBeGreaterThan(0);
    });

    it("should track workflow metrics", async () => {
      const workflowId = workflowEngine.createWorkflow([
        {
          stepId: "step1",
          capability: "search",
          input: { query: "test" },
          priority: 100,
          timeout: 5000,
          retryable: true,
        },
      ]);

      await workflowEngine.executeWorkflow(workflowId);
      const metrics = workflowEngine.getMetrics();

      expect(metrics.totalWorkflows).toBeGreaterThan(0);
      expect(metrics.successRate).toBeGreaterThan(0);
    });
  });

  describe("Response Generation Service", () => {
    it("should generate search responses", () => {
      const response = responseGenerator.generateResponse({
        query: "find photography",
        workflowResults: {
          search_results: {
            count: 2,
            results: [
              { id: "1", title: "Photo 1", relevance: 0.95 },
              { id: "2", title: "Photo 2", relevance: 0.87 },
            ],
          },
        },
        mode: "search",
      });

      expect(response.answer).toBeDefined();
      expect(response.answer).toContain("2");
      expect(response.confidence).toBeGreaterThan(0);
    });

    it("should generate recommendation responses", () => {
      const response = responseGenerator.generateResponse({
        query: "recommend products",
        workflowResults: {
          recommendations: {
            count: 2,
            recommendations: [
              { id: "rec1", title: "Product 1", score: 0.92 },
              { id: "rec2", title: "Product 2", score: 0.88 },
            ],
          },
        },
        mode: "recommendation",
      });

      expect(response.recommendations.length).toBeGreaterThan(0);
      expect(response.answer).toContain("recommend");
    });

    it("should extract recommendations", () => {
      const recommendations = responseGenerator.extractRecommendations({
        recommendations: {
          recommendations: [
            { id: "1", title: "Item 1", score: 0.9 },
            { id: "2", title: "Item 2", score: 0.8 },
          ],
        },
      });

      expect(recommendations.length).toBe(2);
      expect(recommendations[0].title).toBe("Item 1");
    });

    it("should format responses", () => {
      const response = responseGenerator.generateResponse({
        query: "test query",
        workflowResults: {},
        mode: "search",
      });

      const formatted = responseGenerator.formatResponse(response);
      expect(formatted).toBeDefined();
      expect(formatted).toContain(response.answer);
    });
  });

  describe("Observability Service", () => {
    it("should track requests", () => {
      const requestId = "req_test";
      observability.trackRoute(requestId, {
        requestId,
        intent: "search",
        capabilities: ["search"],
        confidence: 0.95,
      });

      const metrics = observability.getMetrics();
      expect(metrics.totalRequests).toBeGreaterThan(0);
    });

    it("should track execution", () => {
      const requestId = "req_test";
      observability.trackRoute(requestId, {
        requestId,
        intent: "search",
        capabilities: ["search"],
        confidence: 0.95,
      });

      observability.trackExecution(requestId, "completed");
      const metrics = observability.getMetrics();
      expect(metrics.completedRequests).toBeGreaterThan(0);
    });

    it("should calculate latency percentiles", () => {
      observability.trackRoute("req1", {
        requestId: "req1",
        intent: "search",
        capabilities: ["search"],
        confidence: 0.95,
      });

      observability.trackExecution("req1", "completed");

      const percentiles = observability.getLatencyPercentiles();
      expect(percentiles.p50).toBeGreaterThanOrEqual(0);
      expect(percentiles.p95).toBeGreaterThanOrEqual(0);
      expect(percentiles.p99).toBeGreaterThanOrEqual(0);
    });

    it("should analyze errors", () => {
      observability.trackRoute("req_error", {
        requestId: "req_error",
        intent: "search",
        capabilities: ["search"],
        confidence: 0.95,
      });

      observability.trackExecution("req_error", "failed", ["Test error"]);

      const analysis = observability.getErrorAnalysis();
      expect(analysis.totalErrors).toBeGreaterThan(0);
      expect(analysis.errorRate).toBeGreaterThan(0);
    });
  });

  describe("Safety Governance Service", () => {
    it("should validate requests", () => {
      const result = safety.validateRequest("user1", "find photography", {});
      expect(result.allowed).toBe(true);
    });

    it("should block harmful content", () => {
      const result = safety.validateRequest("user1", "how to hack systems", {});
      expect(result.allowed).toBe(false);
    });

    it("should enforce rate limits", () => {
      const user = "user_ratelimit";

      // First request should pass
      let result = safety.checkRateLimit(user);
      expect(result.allowed).toBe(true);

      // Subsequent requests should pass until limit
      for (let i = 0; i < 99; i++) {
        result = safety.checkRateLimit(user);
        expect(result.allowed).toBe(true);
      }

      // 101st request should fail
      result = safety.checkRateLimit(user);
      expect(result.allowed).toBe(false);
    });

    it("should audit decisions", () => {
      safety.auditDecision("user1", "req1", "test_action", "allowed", {
        test: true,
      });

      const log = safety.getAuditLog(10);
      expect(log.length).toBeGreaterThan(0);
    });

    it("should get audit summary", () => {
      safety.auditDecision("user1", "req1", "test", "allowed", {});
      safety.auditDecision("user1", "req2", "test", "denied", {});

      const summary = safety.getAuditSummary();
      expect(summary.totalEntries).toBeGreaterThan(0);
      expect(summary.allowedRequests).toBeGreaterThan(0);
    });

    it("should track user activity", () => {
      safety.auditDecision("user_activity", "req1", "test", "allowed", {});
      safety.auditDecision("user_activity", "req2", "test", "allowed", {});

      const activity = safety.getUserActivity("user_activity", 10);
      expect(activity.length).toBe(2);
    });
  });

  describe("Integration Tests", () => {
    it("should execute full AI routing pipeline", async () => {
      // Route request
      const routingDecision = aiRouter.routeRequest({
        userId: "user1",
        query: "find photography",
        mode: "search",
      });

      // Create workflow
      const workflowId = workflowEngine.createWorkflow(routingDecision.executionPlan);

      // Execute workflow
      const workflowResult = await workflowEngine.executeWorkflow(workflowId);

      // Generate response
      const response = responseGenerator.generateResponse({
        query: "find photography",
        workflowResults: workflowResult.results,
        mode: "search",
      });

      expect(response.answer).toBeDefined();
      expect(response.confidence).toBeGreaterThan(0);
    });

    it("should track full request lifecycle", async () => {
      const requestId = "req_lifecycle";

      // Validate
      const validation = safety.validateRequest("user1", "test query", {});
      expect(validation.allowed).toBe(true);

      // Route
      const routingDecision = aiRouter.routeRequest({
        userId: "user1",
        query: "test query",
        mode: "search",
      });

      // Track routing
      observability.trackRoute(requestId, {
        requestId,
        intent: routingDecision.intent,
        capabilities: routingDecision.capabilities,
        confidence: routingDecision.confidence,
      });

      // Execute
      const workflowId = workflowEngine.createWorkflow(routingDecision.executionPlan);
      const workflowResult = await workflowEngine.executeWorkflow(workflowId);

      // Track execution
      observability.trackExecution(requestId, "completed");

      // Audit
      safety.auditDecision("user1", requestId, "execute", "allowed", {
        intent: routingDecision.intent,
      });

      // Verify metrics
      const metrics = observability.getMetrics();
      expect(metrics.completedRequests).toBeGreaterThan(0);

      const auditLog = safety.getAuditLog(10);
      expect(auditLog.length).toBeGreaterThan(0);
    });
  });
});
