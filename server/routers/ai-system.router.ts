/**
 * AI System Router
 * tRPC router for SYSTEM_AI endpoints
 */

import { z } from 'zod';
import { publicProcedure, router } from '../_core/trpc';
import { SystemAIAccountService } from '../services/system-ai-account.service';
import { AIConversationService } from '../services/ai-conversation.service';
import { AIChatMemoryBridge } from '../services/ai-chat-memory-bridge';
import { AIContactProvisioningService } from '../services/ai-contact-provisioning.service';
import { AIRecommendationBridge } from '../services/ai-recommendation-bridge';
import { AIPlatformHelpService } from '../services/ai-platform-help.service';

// Initialize services
const systemAIService = new SystemAIAccountService();
const conversationService = new AIConversationService();
const memoryBridge = new AIChatMemoryBridge();
const provisioningService = new AIContactProvisioningService();
const recommendationBridge = new AIRecommendationBridge();
const helpService = new AIPlatformHelpService();

// Ensure SYSTEM_AI is available on startup
systemAIService.ensureAvailability();

export const aiSystemRouter = router({
  // Profile endpoints
  profile: publicProcedure.query(async () => {
    return systemAIService.getSystemProfile();
  }),

  status: publicProcedure.query(async () => {
    return systemAIService.getHealthStatus();
  }),

  // Chat endpoints
  chat: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        message: z.string(),
        conversationId: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      let conversationId = input.conversationId;

      if (!conversationId) {
        const conv = conversationService.createConversation(input.userId);
        conversationId = conv.id;
      }

      const userMessage = conversationService.processMessage(
        conversationId,
        input.userId,
        input.message
      );

      const response = conversationService.buildResponse(
        conversationId,
        `Response to: ${input.message}`,
        0.85
      );

      systemAIService.recordConversation(input.userId);

      return {
        conversationId,
        userMessage,
        response,
      };
    }),

  conversations: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      return conversationService.getUserConversations(input.userId);
    }),

  conversationHistory: publicProcedure
    .input(
      z.object({
        conversationId: z.string(),
        limit: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      return conversationService.getConversationHistory(
        input.conversationId,
        input.limit
      );
    }),

  // Recommendation endpoints
  recommend: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        type: z.enum(['products', 'creators', 'pages', 'groups', 'content']),
        limit: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const limit = input.limit || 5;

      switch (input.type) {
        case 'products':
          return recommendationBridge.recommendProducts(input.userId, {}, limit);
        case 'creators':
          return recommendationBridge.recommendCreators(input.userId, [], limit);
        case 'pages':
          return recommendationBridge.recommendPages(input.userId, '', limit);
        case 'groups':
          return recommendationBridge.recommendGroups(input.userId, [], limit);
        case 'content':
          return recommendationBridge.recommendContent(input.userId, 'all', limit);
        default:
          return [];
      }
    }),

  recommendationHistory: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        limit: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      return recommendationBridge.getRecommendationHistory(
        input.userId,
        input.limit
      );
    }),

  // Help endpoints
  help: publicProcedure
    .input(z.object({ question: z.string() }))
    .query(async ({ input }) => {
      return helpService.answerPlatformQuestions(input.question);
    }),

  helpTopics: publicProcedure
    .input(
      z.object({
        category: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      return helpService.getHelpTopics(input.category);
    }),

  featureExplanation: publicProcedure
    .input(z.object({ featureName: z.string() }))
    .query(async ({ input }) => {
      return helpService.explainFeature(input.featureName);
    }),

  userGuide: publicProcedure
    .input(z.object({ featureName: z.string(), userId: z.string().optional() }))
    .query(async ({ input }) => {
      return helpService.guideUser(input.userId || '', input.featureName);
    }),

  trackHelpRequest: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        question: z.string(),
        category: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return helpService.trackHelpRequest(
        input.userId,
        input.question,
        input.category
      );
    }),

  // Memory endpoints
  context: publicProcedure
    .input(
      z.object({
        conversationId: z.string(),
        userId: z.string(),
        data: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      if (input.data) {
        memoryBridge.syncMemory(input.conversationId, input.userId, input.data);
      }

      return memoryBridge.loadContext(input.conversationId, input.userId);
    }),

  memoryStats: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      return memoryBridge.getMemoryStats(input.userId);
    }),

  // Provisioning endpoints
  provision: publicProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => {
      return provisioningService.provisionForUser(input.userId);
    }),

  provisioningStatus: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      return provisioningService.getProvisioningStatus(input.userId);
    }),

  // Metrics endpoints
  metrics: publicProcedure.query(async () => {
    return systemAIService.getMetrics();
  }),

  recommendationStats: publicProcedure.query(async () => {
    return recommendationBridge.getRecommendationStats();
  }),

  helpStats: publicProcedure.query(async () => {
    return helpService.getHelpStats();
  }),

  provisioningStats: publicProcedure.query(async () => {
    return provisioningService.getProvisioningStats();
  }),

  // Search endpoint
  search: publicProcedure
    .input(
      z.object({
        query: z.string(),
        type: z.enum(['help', 'features', 'all']).optional(),
      })
    )
    .query(async ({ input }) => {
      const type = input.type || 'all';

      const results: any = {};

      if (type === 'help' || type === 'all') {
        results.helpTopics = helpService.searchHelpTopics(input.query);
      }

      systemAIService.recordSearchRequest();

      return results;
    }),

  // Feedback endpoint
  feedback: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        requestId: z.string(),
        helpful: z.boolean(),
      })
    )
    .mutation(async ({ input }) => {
      helpService.markHelpful(input.requestId, input.helpful);
      return { success: true };
    }),

  // Welcome message endpoint
  welcome: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      return {
        message: 'Welcome to Myanmarecommerce! I am Ask Sonesaye, your AI assistant.',
        suggestions: [
          'Search for products',
          'Discover creators',
          'Join groups',
          'Get help',
        ],
      };
    }),
});
