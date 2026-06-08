import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import { aiRouterService } from "../services/ai-router.service";
import { featureFlagsService } from "../services/feature-flags.service";
import { aiAccessControlService } from "../services/ai-access-control.service";

/**
 * Ask Sonesaye AI Router
 *
 * Provides tRPC procedures for:
 * - Chat with AI
 * - Search across platform
 * - Get recommendations
 * - Platform help
 */

export const aiRouter = router({
  /**
   * Chat with Ask Sonesaye
   *
   * POST /api/trpc/ai.chat
   */
  chat: protectedProcedure
    .input(
      z.object({
        message: z.string().min(1).max(500),
        context: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if AI is enabled for user
      const userRole = ctx.user.role || undefined;
      if (!featureFlagsService.isFeatureEnabled(ctx.user.id, "AI_ENABLED", userRole || undefined)) {
        throw new Error("AI features are not available for your account");
      }

      const response = await aiRouterService.processChat({
        userId: ctx.user.id,
        userRole: userRole,
        message: input.message,
        context: input.context,
      });

      return response;
    }),

  /**
   * Search across platform with AI
   *
   * POST /api/trpc/ai.search
   */
  search: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(200),
        domain: z
          .enum(["posts", "marketplace", "groups", "pages", "videos", "news"])
          .optional(),
        limit: z.number().min(1).max(50).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check if search is enabled
      const userRole = ctx.user.role || undefined;
      if (!featureFlagsService.isFeatureEnabled(ctx.user.id, "AI_SEARCH", userRole)) {
        throw new Error("Search feature is not available");
      }

      const response = await aiRouterService.processSearch({
        userId: ctx.user.id,
        userRole: userRole,
        query: input.query,
        domain: input.domain,
        limit: input.limit,
      });

      return response;
    }),

  /**
   * Get recommendations
   *
   * POST /api/trpc/ai.recommend
   */
  recommend: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(200),
        domain: z
          .enum(["posts", "marketplace", "groups", "pages", "videos"])
          .optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check if recommendations are enabled
      const userRole = ctx.user.role || undefined;
      if (
        !featureFlagsService.isFeatureEnabled(
          ctx.user.id,
          "AI_RECOMMENDATIONS",
          userRole
        )
      ) {
        throw new Error("Recommendation feature is not available");
      }

      const response = await aiRouterService.processRecommendation({
        userId: ctx.user.id,
        userRole: userRole,
        query: input.query,
        domain: input.domain,
      });

      return response;
    }),

  /**
   * Get platform help
   *
   * POST /api/trpc/ai.help
   */
  help: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(200),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check if help is enabled
      const userRole = ctx.user.role || undefined;
      if (!featureFlagsService.isFeatureEnabled(ctx.user.id, "AI_HELP", userRole)) {
        throw new Error("Help feature is not available");
      }

      const response = await aiRouterService.processChat({
        userId: ctx.user.id,
        userRole: userRole,
        message: input.query,
      });

      return response;
    }),

  /**
   * Get feature availability for current user
   *
   * GET /api/trpc/ai.getFeatures
   */
  getFeatures: protectedProcedure.query(({ ctx }) => {
    const userRole = ctx.user.role || undefined;
    const flags = featureFlagsService.getFeatureFlags(ctx.user.id, userRole);

    return {
      enabled: flags.flags.AI_ENABLED,
      features: {
        search: flags.flags.AI_SEARCH,
        summarization: flags.flags.AI_SUMMARIZATION,
        recommendations: flags.flags.AI_RECOMMENDATIONS,
        help: flags.flags.AI_HELP,
      },
      isAdmin: flags.isAdmin,
      isTester: flags.isTester,
    };
  }),

  /**
   * Admin: Enable feature for user
   *
   * POST /api/trpc/ai.admin.enableForUser (admin only)
   */
  admin: router({
    enableForUser: protectedProcedure
      .input(
        z.object({
          userId: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Check admin role
        const isAdmin = ctx.user.role === "admin" || ctx.user.role === "super_admin";
        if (!isAdmin) {
          throw new Error("Only admins can enable AI for users");
        }

        // Add user to internal testers
        featureFlagsService.addInternalTester(input.userId);

        return {
          success: true,
          message: `AI features enabled for user ${input.userId}`,
        };
      }),

    disableForUser: protectedProcedure
      .input(
        z.object({
          userId: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Check admin role
        const isAdmin = ctx.user.role === "admin" || ctx.user.role === "super_admin";
        if (!isAdmin) {
          throw new Error("Only admins can disable AI for users");
        }

        // Remove user from internal testers
        featureFlagsService.removeInternalTester(input.userId);

        return {
          success: true,
          message: `AI features disabled for user ${input.userId}`,
        };
      }),

    getStats: protectedProcedure.query(async ({ ctx }) => {
      // Check admin role
      const isAdmin = ctx.user.role === "admin" || ctx.user.role === "super_admin";
      if (!isAdmin) {
        throw new Error("Only admins can view stats");
      }

      const accessStats = aiAccessControlService.getAccessStatistics();
      const testers = featureFlagsService.getInternalTesters();

      return {
        accessStats,
        internalTesters: testers,
        featureFlags: featureFlagsService.getFeatureFlagStatus(),
      };
    }),
  }),
});
