import { router, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import { createAIRouterService } from "../services/ai-router-orchestration.service";
import { createCapabilityRegistryService } from "../services/capability-registry.service";
import { createAIWorkflowEngine } from "../services/ai-workflow-engine.service";
import { createResponseGenerationService } from "../services/response-generation.service";
import { createAIObservabilityService, createAISafetyGovernanceService } from "../services/ai-observability-safety.service";

// Initialize services
const aiRouter = createAIRouterService();
const capabilityRegistry = createCapabilityRegistryService();
const workflowEngine = createAIWorkflowEngine();
const responseGenerator = createResponseGenerationService();
const observability = createAIObservabilityService();
const safety = createAISafetyGovernanceService();

// Initialize capabilities
capabilityRegistry.initializeDefaults();

export const aiRouterIntegrationRouter = router({
  /**
   * Execute AI request with full routing
   */
  execute: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(1000),
        mode: z.enum(["search", "discovery", "recommendation", "memory", "reasoning", "hybrid"]).optional(),
        context: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      try {
        // Validate request
        const validation = safety.validateRequest(ctx.user.id, input.query, input.context);
        if (!validation.allowed) {
          return {
            success: false,
            error: validation.reason,
            requestId,
          };
        }

        // Route request
        const routingDecision = aiRouter.routeRequest({
          userId: ctx.user.id,
          query: input.query,
          mode: input.mode || "hybrid",
          context: input.context,
        });

        // Track routing
        observability.trackRoute(requestId, {
          requestId: routingDecision.requestId,
          intent: routingDecision.intent,
          capabilities: routingDecision.capabilities,
          confidence: routingDecision.confidence,
        });

        // Create and execute workflow
        const workflowId = workflowEngine.createWorkflow(routingDecision.executionPlan);
        const workflowResult = await workflowEngine.executeWorkflow(workflowId);

        // Generate response
        const response = responseGenerator.generateResponse({
          query: input.query,
          workflowResults: workflowResult.results,
          userContext: input.context,
          mode: input.mode || "hybrid",
        });

        // Track execution
        observability.trackExecution(
          requestId,
          workflowResult.status === "success" ? "completed" : "failed",
          workflowResult.errors.map((e) => e.error)
        );

        // Audit decision
        safety.auditDecision(ctx.user.id, requestId, "execute_request", "allowed", {
          query: input.query,
          intent: routingDecision.intent,
          capabilities: routingDecision.capabilities,
        });

        return {
          success: true,
          requestId,
          workflowId,
          routing: {
            intent: routingDecision.intent,
            capabilities: routingDecision.capabilities,
            confidence: routingDecision.confidence,
          },
          response: {
            answer: response.answer,
            summary: response.summary,
            recommendations: response.recommendations,
            sources: response.sources,
            suggestions: response.suggestions,
            confidence: response.confidence,
          },
          workflowStatus: workflowResult.status,
          executionTime: workflowResult.duration,
        };
      } catch (error) {
        observability.trackExecution(requestId, "failed", [String(error)]);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
          requestId,
        };
      }
    }),

  /**
   * Get available capabilities
   */
  capabilities: protectedProcedure.query(async () => {
    const capabilities = capabilityRegistry.getAllCapabilities();
    const stats = capabilityRegistry.getStatistics();

    return {
      capabilities: capabilities.map((cap) => ({
        id: cap.id,
        name: cap.name,
        description: cap.description,
        category: cap.category,
        enabled: cap.enabled,
        priority: cap.priority,
      })),
      statistics: stats,
    };
  }),

  /**
   * Get routing metrics
   */
  metrics: protectedProcedure.query(async () => {
    const routingMetrics = aiRouter.getMetrics();
    const observabilityMetrics = observability.getMetrics();
    const workflowMetrics = workflowEngine.getMetrics();

    return {
      routing: routingMetrics,
      observability: observabilityMetrics,
      workflows: workflowMetrics,
    };
  }),

  /**
   * Get system health
   */
  health: protectedProcedure.query(async () => {
    const metrics = observability.getMetrics();
    const errorAnalysis = observability.getErrorAnalysis();
    const auditSummary = safety.getAuditSummary();

    const health = {
      status: metrics.errorRate < 5 ? "healthy" : metrics.errorRate < 10 ? "degraded" : "unhealthy",
      metrics: {
        totalRequests: metrics.totalRequests,
        successRate: 100 - metrics.errorRate,
        avgLatency: metrics.avgLatency,
      },
      errors: errorAnalysis,
      security: auditSummary,
    };

    return health;
  }),

  /**
   * Explain a recommendation
   */
  explainRecommendation: protectedProcedure
    .input(
      z.object({
        query: z.string(),
        workflowResults: z.record(z.string(), z.any()),
      })
    )
    .query(async ({ input }) => {
      const response = responseGenerator.generateResponse({
        query: input.query,
        workflowResults: input.workflowResults,
        mode: "reasoning",
      });

      return {
        answer: response.answer,
        explanations: response.explanations,
        confidence: response.confidence,
      };
    }),

  /**
   * Get request history
   */
  history: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ input }) => {
      const history = aiRouter.getHistory(input.limit || 50);
      return {
        requests: history,
        total: history.length,
      };
    }),

  /**
   * Get capability statistics
   */
  capabilityStats: protectedProcedure.query(async () => {
    const stats = aiRouter.getCapabilityStats();
    const intentDistribution = aiRouter.getIntentDistribution();

    return {
      capabilities: stats,
      intents: intentDistribution,
    };
  }),

  /**
   * Admin: Get audit log
   */
  auditLog: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(1000).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check admin role
      if (ctx.user.role !== "admin") {
        throw new Error("Unauthorized");
      }

      const auditLog = safety.getAuditLog(input.limit || 100);
      const summary = safety.getAuditSummary();

      return {
        entries: auditLog,
        summary,
      };
    }),

  /**
   * Admin: Get user activity
   */
  userActivity: protectedProcedure
    .input(
      z.object({
        userId: z.string(),
        limit: z.number().min(1).max(1000).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check admin role
      if (ctx.user.role !== "admin") {
        throw new Error("Unauthorized");
      }

      const activity = safety.getUserActivity(input.userId, input.limit || 100);

      return {
        userId: input.userId,
        activity,
        totalEntries: activity.length,
      };
    }),

  /**
   * Admin: Clear metrics
   */
  clearMetrics: protectedProcedure.mutation(async ({ ctx }) => {
    // Check admin role
    if (ctx.user.role !== "admin") {
      throw new Error("Unauthorized");
    }

    aiRouter.resetMetrics();

    return {
      success: true,
      message: "Metrics cleared",
    };
  }),
});
