import { COOKIE_NAME, getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

// Import all sub-routers
import { feedRouter } from "./routers/feed.router";
import { reelsRouter } from "./routers/reels.router";
import { chatRouter } from "./routers/chat.router";
import { aiRouter } from "./routers/ai.router";
import { marketplaceRouter } from "./routers/marketplace.router";
import { adminReviewRouter } from "./routers/admin-review.router";
import { notificationsRouter } from "./routers/notifications.router";
import { verifiedBadgeRouter } from "./routers/verified-badge.router";
import { userVerificationRouter } from "./routers/user-verification.router";
import { documentUploadRouter } from "./routers/document-upload.router";
import { verificationStatusRouter } from "./routers/verification-status.router";
import { presenceRouter } from "./routers/presence.router";
import { knowledgeRouter } from "./routers/knowledge.router";
import { mlRankingRouter } from "./routers/ml-ranking.router";
import { aiSystemRouter } from "./routers/ai-system.router";
import { liveShoppingRouter } from "./routers/live-shopping.router";
import { liveShoppingOverlayRouter } from "./routers/live-shopping-overlay.router";
import { checkoutRouter } from "./routers/checkout.router";
import { adminOrdersRouter } from "./routers/admin-orders.router";
import { askSoneSayeRouter } from "./routers/ask-sonesaye.router";
import { businessSuiteRouter } from "./routers/business-suite.router";
import { creatorEconomyRouter } from "./routers/creator-economy.router";
import { betaProgramRouter } from "./routers/beta-program.router";
import { growthRetentionRouter } from "./routers/growth-retention.router";
import { performanceOptimizationRouter } from "./routers/performance-optimization.router";
import { aiAssistantEvolutionRouter } from "./routers/ai-assistant-evolution.router";
import { liveShoppingOptimizationRouter } from "./routers/live-shopping-optimization.router";
import { platformGovernanceRouter } from "./routers/platform-governance.router";
import { scalabilityValidationRouter } from "./routers/scalability-validation.router";
import { phase21ReportingRouter } from "./routers/phase21-reporting.router";
import { searchV2Router } from "./routers/search-v2.router";
import { businessDashboardRouter } from "./routers/business-dashboard.router";
import { walletRouter } from "./routers/wallet.router";

export const appRouter = router({
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  chat: chatRouter,
  ai: aiRouter,
  aiSystem: aiSystemRouter,
  knowledge: knowledgeRouter,
  ml: mlRankingRouter,
  liveShopping: liveShoppingRouter,
  liveShoppingOverlay: liveShoppingOverlayRouter,
  checkout: checkoutRouter,
  adminOrders: adminOrdersRouter,
  askSoneSaye: askSoneSayeRouter,
  business: businessSuiteRouter,
  creatorEconomy: creatorEconomyRouter,
  betaProgram: betaProgramRouter,
  growthRetention: growthRetentionRouter,
  performanceOptimization: performanceOptimizationRouter,
  aiAssistantEvolution: aiAssistantEvolutionRouter,
  liveShoppingOptimization: liveShoppingOptimizationRouter,
  platformGovernance: platformGovernanceRouter,
  scalabilityValidation: scalabilityValidationRouter,
  phase21Reporting: phase21ReportingRouter,
  searchV2: searchV2Router,

  // User Profile
  user: router({
    getProfile: protectedProcedure
      .input(z.object({ userId: z.string().optional() }))
      .query(async ({ input, ctx }) => {
        const userId = input.userId || ctx.user.id;
        const user = await db.getUserById(userId);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });
        return user;
      }),

    updateProfile: protectedProcedure
      .input(z.object({
        bio: z.string().optional(),
        profilePicture: z.string().optional(),
        coverPhoto: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // In production, use db.updateUser
        return { success: true };
      }),

    toggleCreatorMode: protectedProcedure
      .mutation(async ({ ctx }) => {
        // Toggle creator mode for user
        return { success: true, isCreator: true };
      }),
  }),

  // Posts
  posts: router({
    create: protectedProcedure
      .input(z.object({
        content: z.string(),
        images: z.array(z.string()).optional(),
        videos: z.array(z.string()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.createPost(ctx.user.id, input.content, input.images, input.videos);
        return { success: true, postId: (result as any)[0]?.insertId || 1 };
      }),

    getFeed: protectedProcedure
      .input(z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        const feedPosts = await db.getFeedPosts(0, input.limit, input.offset);
        const postsArray = Array.isArray(feedPosts) ? feedPosts : [];
        return {
          posts: postsArray,
          hasMore: postsArray.length >= input.limit,
        };
      }),

    getById: publicProcedure
      .input(z.object({ postId: z.string() }))
      .query(async ({ input }) => {
        const post = await db.getPostById(input.postId);
        if (!post) throw new TRPCError({ code: "NOT_FOUND" });
        return post;
      }),

    react: protectedProcedure
      .input(z.object({
        postId: z.string(),
        reactionType: z.enum(["like", "love", "haha", "wow", "sad", "angry"]),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.addPostReaction(input.postId, ctx.user.id, input.reactionType);
        return { success: true };
      }),

    removeReaction: protectedProcedure
      .input(z.object({ postId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        await db.removePostReaction(input.postId, ctx.user.id);
        return { success: true };
      }),

    getReactions: publicProcedure
      .input(z.object({ postId: z.string() }))
      .query(async ({ input }) => {
        const reactions = await db.getPostReactions(input.postId);
        return reactions;
      }),

    share: protectedProcedure
      .input(z.object({
        postId: z.string(),
        caption: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Share post logic
        return { success: true };
      }),

    like: protectedProcedure
      .input(z.object({ postId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        await db.addPostReaction(input.postId, ctx.user.id, 'like');
        return { success: true, postId: input.postId, likeCount: 1 };
      }),

    unlike: protectedProcedure
      .input(z.object({ postId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        await db.removePostReaction(input.postId, ctx.user.id);
        return { success: true, postId: input.postId, likeCount: 0 };
      }),
  }),

  // Stories
  stories: router({
    create: protectedProcedure
      .input(z.object({
        content: z.string(),
        mediaUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Create story logic
        return { success: true, storyId: "story-1" };
      }),

    getStories: protectedProcedure
      .query(async ({ ctx }) => {
        // Get stories logic
        return [];
      }),

    deleteStory: protectedProcedure
      .input(z.object({ storyId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        // Delete story logic
        return { success: true };
      }),
  }),

  // Reels - use dedicated router
  reels: reelsRouter,

  // Feed - use dedicated router
  feed: feedRouter,

  // Business Dashboard
  businessDashboard: businessDashboardRouter,

  // Wallet - use dedicated router
  wallet: walletRouter,

  // Marketplace - use dedicated router
  marketplace: marketplaceRouter,

  // Admin Review - use dedicated router
  adminReview: adminReviewRouter,

  // Notifications - use dedicated router
  notifications: notificationsRouter,

  // Verified Badge - use dedicated router
  verifiedBadge: verifiedBadgeRouter,

  // User Verification - use dedicated router
  userVerification: userVerificationRouter,

  // Document Upload - use dedicated router
  documentUpload: documentUploadRouter,

  // Verification Status - use dedicated router
  verificationStatus: verificationStatusRouter,
  presence: presenceRouter,

  // Saved items
  saved: router({
    getItems: protectedProcedure
      .input(z.object({
        itemType: z.string().optional(),
        limit: z.number().optional(),
        offset: z.number().optional(),
      }))
      .query(async ({ ctx, input }) => {
        return [];
      }),

    remove: protectedProcedure
      .input(z.object({
        itemType: z.string().optional(),
        itemId: z.union([z.string(), z.number()]),
      }))
      .mutation(async ({ ctx, input }) => {
        return { success: true };
      }),
  }),

  // Groups
  groups: router({
    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        description: z.string().optional(),
        privacy: z.enum(["public", "private"]),
      }))
      .mutation(async ({ input, ctx }) => {
        // Create group logic
        return { success: true, groupId: "group-1" };
      }),

    getGroups: protectedProcedure
      .query(async ({ ctx }) => {
        // Get groups logic
        return [];
      }),

    getPublic: publicProcedure
      .input(z.object({
        limit: z.number().optional(),
        offset: z.number().optional(),
      }))
      .query(async ({ input }) => {
        // Get public groups logic
        return [];
      }),

    joinGroup: protectedProcedure
      .input(z.object({ groupId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        // Join group logic
        return { success: true };
      }),

    leaveGroup: protectedProcedure
      .input(z.object({ groupId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        // Leave group logic
        return { success: true };
      }),
  }),

  // Live
  live: router({
    startLiveStream: protectedProcedure
      .input(z.object({
        title: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Start live stream logic
        return { success: true, liveId: "live-1" };
      }),

    getLiveStreams: publicProcedure
      .query(async () => {
        // Get live streams logic
        return [];
      }),

    endLiveStream: protectedProcedure
      .input(z.object({ liveId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        // End live stream logic
        return { success: true };
      }),
  }),

  // Sonesaye Chat (new - primary)
  sonesaye: router({
    sendMessage: protectedProcedure
      .input(z.object({
        userId: z.string(),
        message: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.sendDirectMessage(ctx.user.id, input.userId, input.message);
        return { success: true, messageId: (result as any)[0]?.insertId || 1 };
      }),

    getDirectMessages: protectedProcedure
      .input(z.object({
        userId: z.string(),
        limit: z.number().default(50),
      }))
      .query(async ({ input, ctx }) => {
        const messages = await db.getDirectMessages(ctx.user.id, input.userId, input.limit);
        return messages;
      }),

    getGroupChatMessages: protectedProcedure
      .input(z.object({
        groupChatId: z.string(),
        limit: z.number().default(50),
      }))
      .query(async ({ input }) => {
        const messages = await db.getGroupChatMessages(input.groupChatId, input.limit);
        return messages;
      }),
  }),

  // Messenger (legacy - backward compatibility alias)
  messenger: router({
    sendMessage: protectedProcedure
      .input(z.object({
        userId: z.string(),
        message: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.sendDirectMessage(ctx.user.id, input.userId, input.message);
        return { success: true, messageId: (result as any)[0]?.insertId || 1 };
      }),

    getDirectMessages: protectedProcedure
      .input(z.object({
        userId: z.string(),
        limit: z.number().default(50),
      }))
      .query(async ({ input, ctx }) => {
        const messages = await db.getDirectMessages(ctx.user.id, input.userId, input.limit);
        return messages;
      }),

    getGroupChatMessages: protectedProcedure
      .input(z.object({
        groupChatId: z.string(),
        limit: z.number().default(50),
      }))
      .query(async ({ input }) => {
        const messages = await db.getGroupChatMessages(input.groupChatId, input.limit);
        return messages;
      }),
  }),});

export type AppRouter = typeof appRouter;
