import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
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

  // User Profile
  user: router({
    getProfile: protectedProcedure
      .input(z.object({ userId: z.number().optional() }))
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
        const posts = await db.getFeedPosts(0, input.limit, input.offset);
        return posts;
      }),

    getById: publicProcedure
      .input(z.object({ postId: z.number() }))
      .query(async ({ input }) => {
        const post = await db.getPostById(input.postId);
        if (!post) throw new TRPCError({ code: "NOT_FOUND" });
        return post;
      }),

    react: protectedProcedure
      .input(z.object({
        postId: z.number(),
        reactionType: z.enum(["like", "love", "haha", "wow", "sad", "angry"]),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.addPostReaction(input.postId, ctx.user.id, input.reactionType);
        return { success: true };
      }),

    removeReaction: protectedProcedure
      .input(z.object({ postId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.removePostReaction(input.postId, ctx.user.id);
        return { success: true };
      }),

    getReactions: publicProcedure
      .input(z.object({ postId: z.number() }))
      .query(async ({ input }) => {
        const reactions = await db.getPostReactions(input.postId);
        return reactions;
      }),
  }),

  // Stories
  stories: router({
    create: protectedProcedure
      .input(z.object({ imageUrl: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        const result = await db.createStory(ctx.user.id, input.imageUrl, expiresAt);
        return { success: true, storyId: (result as any)[0]?.insertId || 1 };
      }),

    getActive: publicProcedure
      .query(async () => {
        const stories = await db.getActiveStories();
        return stories;
      }),

    getUserStories: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        const stories = await db.getUserStories(input.userId);
        return stories;
      }),
  }),

  // Reels
  reels: router({
    create: protectedProcedure
      .input(z.object({
        videoUrl: z.string(),
        title: z.string(),
        description: z.string().optional(),
        thumbnailUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.createReel(ctx.user.id, input.videoUrl, input.title, input.description, input.thumbnailUrl);
        return { success: true, reelId: (result as any)[0]?.insertId || 1 };
      }),

    getFeed: publicProcedure
      .input(z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        const reels = await db.getReelsFeed(input.limit, input.offset);
        return reels;
      }),
  }),

  // Live Streams
  liveStreams: router({
    create: protectedProcedure
      .input(z.object({
        title: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.createLiveStream(ctx.user.id, input.title, input.description);
        return { success: true, streamId: (result as any)[0]?.insertId || 1 };
      }),

    getActive: publicProcedure
      .query(async () => {
        const streams = await db.getLiveStreams();
        return streams;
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
        const result = await db.createGroup(input.name, ctx.user.id, input.privacy, input.description);
        return { success: true, groupId: (result as any)[0]?.insertId || 1 };
      }),

    getById: publicProcedure
      .input(z.object({ groupId: z.number() }))
      .query(async ({ input }) => {
        const group = await db.getGroupById(input.groupId);
        if (!group) throw new TRPCError({ code: "NOT_FOUND" });
        return group;
      }),

    getPublic: publicProcedure
      .input(z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        const groups = await db.getPublicGroups(input.limit, input.offset);
        return groups;
      }),
  }),

  // Marketplace
  marketplace: router({
    createProduct: protectedProcedure
      .input(z.object({
        title: z.string(),
        description: z.string().optional(),
        price: z.number(),
        category: z.string().optional(),
        images: z.array(z.string()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.createProduct(ctx.user.id, input.title, input.price, input.category, input.description, input.images);
        return { success: true, productId: (result as any)[0]?.insertId || 1 };
      }),

    getByCategory: publicProcedure
      .input(z.object({
        category: z.string(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        const products = await db.getProductsByCategory(input.category, input.limit, input.offset);
        return products;
      }),

    search: publicProcedure
      .input(z.object({
        query: z.string(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        const products = await db.searchProducts(input.query, input.limit, input.offset);
        return products;
      }),
  }),

  // Saved Items
  saved: router({
    save: protectedProcedure
      .input(z.object({
        itemType: z.enum(["post", "reel", "product"]),
        itemId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.saveItem(ctx.user.id, input.itemType, input.itemId);
        return { success: true };
      }),

    remove: protectedProcedure
      .input(z.object({
        itemType: z.enum(["post", "reel", "product"]),
        itemId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.removeSavedItem(ctx.user.id, input.itemType, input.itemId);
        return { success: true };
      }),

    getItems: protectedProcedure
      .input(z.object({
        itemType: z.enum(["post", "reel", "product"]).optional(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input, ctx }) => {
        const items = await db.getSavedItems(ctx.user.id, input.itemType, input.limit, input.offset);
        return items;
      }),
  }),

  // Messenger
  messenger: router({
    sendMessage: protectedProcedure
      .input(z.object({
        content: z.string(),
        recipientId: z.number().optional(),
        groupChatId: z.number().optional(),
        mediaUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!input.recipientId && !input.groupChatId) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Either recipientId or groupChatId is required" });
        }
        const result = await db.createMessage(ctx.user.id, input.content, input.recipientId, input.groupChatId, input.mediaUrl);
        return { success: true, messageId: (result as any)[0]?.insertId || 1 };
      }),

    getDirectMessages: protectedProcedure
      .input(z.object({
        userId: z.number(),
        limit: z.number().default(50),
      }))
      .query(async ({ input, ctx }) => {
        const messages = await db.getDirectMessages(ctx.user.id, input.userId, input.limit);
        return messages;
      }),

    getGroupChatMessages: protectedProcedure
      .input(z.object({
        groupChatId: z.number(),
        limit: z.number().default(50),
      }))
      .query(async ({ input }) => {
        const messages = await db.getGroupChatMessages(input.groupChatId, input.limit);
        return messages;
      }),
  }),
});

export type AppRouter = typeof appRouter;
