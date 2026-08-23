import { postsRouter } from "./routers/posts.router";
import { commentsRouter } from "./routers/comments.router";
import { COOKIE_NAME, getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

// Import all sub-routers
import { authRouter } from "./routers/auth.router";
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
import { inventoryRouter } from "./routers/inventory.router";
import { relationshipsRouter } from "./routers/relationships.router";

export const appRouter = router({
  auth: authRouter,
  comments: commentsRouter,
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
  inventory: inventoryRouter,
  relationships: relationshipsRouter,

  // User Profile
  user: router({
    getProfile: protectedProcedure
      .input(z.object({ userId: z.string().optional() }))
      .query(async ({ input, ctx }) => {
        const userId = input.userId || ctx.user.id;
        const user = await db.getUserById(userId);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });

      const database = await db.getDb();

      const isFollowing =
        ctx.user.id === userId
          ? false
          : await db.isFollowing(ctx.user.id, userId);

      if (!database) {
        return {
          ...user,
          postsCount: 0,
          followersCount: 0,
          followingCount: 0,
          isFollowing,
        };
      }

      const { posts } = await import("../drizzle/schema-feed");
      const { relationships } = await import("../drizzle/schema-social");
      const { eq, count } = await import("drizzle-orm");

      const [postResult, followerResult, followingResult] = await Promise.all([
        database.select({ count: count() })
          .from(posts)
          .where(eq(posts.userId, userId)),

        database.select({ count: count() })
          .from(relationships)
          .where(eq(relationships.followingId, userId)),

        database.select({ count: count() })
          .from(relationships)
          .where(eq(relationships.followerId, userId)),
      ]);

      return {
        ...user,
        postsCount: Number(postResult[0]?.count ?? 0),
        followersCount: Number(followerResult[0]?.count ?? 0),
        followingCount: Number(followingResult[0]?.count ?? 0),
        isFollowing,
      };
      }),

    updateProfile: protectedProcedure
      .input(z.object({
        displayName: z.string().min(1).max(255).optional(),
        bio: z.string().optional(),
        profilePicture: z.string().optional(),
        coverPhoto: z.string().optional(),
        onboardingCompleted: z.boolean().optional(),
        accountPurpose: z.enum(['personal', 'business']).optional(),
        gender: z.string().max(20).optional(),
        businessCategories: z.array(z.string()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const updates: Record<string, unknown> = {};

        if (input.displayName !== undefined) updates.displayName = input.displayName;
        if (input.bio !== undefined) updates.bio = input.bio;
        if (input.profilePicture !== undefined) updates.avatar = input.profilePicture;
        if (input.onboardingCompleted !== undefined) {
          updates.onboardingCompleted = input.onboardingCompleted;
        }
        if (input.accountPurpose !== undefined) {
          updates.accountPurpose = input.accountPurpose;
        }
        if (input.gender !== undefined) updates.gender = input.gender;
        if (input.businessCategories !== undefined) {
          updates.businessCategories = input.businessCategories;
        }

        const user = await db.updateUser(ctx.user.id, updates);

        if (!user) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to update profile',
          });
        }

        return { success: true, user };
      }),

    follow: protectedProcedure
      .input(z.object({ userId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        return await db.followUser(ctx.user.id, input.userId);
      }),

    unfollow: protectedProcedure
      .input(z.object({ userId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        return await db.unfollowUser(ctx.user.id, input.userId);
      }),

    toggleCreatorMode: protectedProcedure
      .mutation(async ({ ctx }) => {
        // Toggle creator mode for user
        return { success: true, isCreator: true };
      }),
  }),

  posts: postsRouter,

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
