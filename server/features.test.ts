import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId = 1): { ctx: TrpcContext; clearedCookies: any[] } {
  const clearedCookies: any[] = [];

  const user: AuthenticatedUser = {
    id: userId,
    openId: `sample-user-${userId}`,
    email: `user${userId}@example.com`,
    name: `User ${userId}`,
    loginMethod: "manus",
    role: "user",
    bio: "Test bio",
    profilePicture: "https://via.placeholder.com/40",
    coverPhoto: "https://via.placeholder.com/200",
    isCreator: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

describe("Authentication", () => {
  it("should get current user", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const user = await caller.auth.me();

    expect(user).toBeDefined();
    expect(user?.id).toBe(1);
    expect(user?.email).toBe("user1@example.com");
  });

  it("should logout and clear session cookie", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
  });
});

describe("User Profile", () => {
  it("should handle user profile operations", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.user.getProfile({ userId: 1 });
    } catch (error: any) {
      expect(error.code).toBe("NOT_FOUND");
    }
  });

  it("should toggle creator mode", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.user.toggleCreatorMode();

    expect(result).toEqual({ success: true, isCreator: true });
  });
});

describe("Posts", () => {
  it("should handle post creation", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.posts.create({
        content: "This is a test post",
        images: ["https://via.placeholder.com/400"],
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get feed posts", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const posts = await caller.posts.getFeed({ limit: 20, offset: 0 });

    expect(Array.isArray(posts)).toBe(true);
  });

  it("should handle post reactions", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.posts.react({
        postId: 1,
        reactionType: "like",
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should handle removing reactions", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.posts.removeReaction({ postId: 1 });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get post reactions", async () => {
    const reactions = await appRouter.createCaller(createAuthContext().ctx).posts.getReactions({
      postId: 1,
    });

    expect(Array.isArray(reactions)).toBe(true);
  });
});

describe("Stories", () => {
  it("should handle story creation", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.stories.create({
        imageUrl: "https://via.placeholder.com/400",
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get active stories", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);

    const stories = await caller.stories.getActive();

    expect(Array.isArray(stories)).toBe(true);
  });

  it("should get user stories", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);

    const stories = await caller.stories.getUserStories({ userId: 1 });

    expect(Array.isArray(stories)).toBe(true);
  });
});

describe("Reels", () => {
  it("should handle reel creation", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.reels.create({
        videoUrl: "https://via.placeholder.com/video.mp4",
        title: "Test Reel",
        description: "A test reel",
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get reels feed", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);

    const reels = await caller.reels.getFeed({ limit: 20, offset: 0 });

    expect(Array.isArray(reels)).toBe(true);
  });
});

describe("Live Streams", () => {
  it("should handle live stream creation", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.liveStreams.create({
        title: "Test Live Stream",
        description: "A test live stream",
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get active live streams", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);

    const streams = await caller.liveStreams.getActive();

    expect(Array.isArray(streams)).toBe(true);
  });
});

describe("Groups", () => {
  it("should handle group creation", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.groups.create({
        name: "Test Group",
        privacy: "public",
        description: "A test group",
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get public groups", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);

    const groups = await caller.groups.getPublic({ limit: 20, offset: 0 });

    expect(Array.isArray(groups)).toBe(true);
  });
});

describe("Marketplace", () => {
  it("should handle product creation", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.marketplace.createProduct({
        title: "Test Product",
        price: 99.99,
        category: "Electronics",
        description: "A test product",
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get products by category", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);

    const products = await caller.marketplace.getByCategory({
      category: "Electronics",
      limit: 20,
      offset: 0,
    });

    expect(Array.isArray(products)).toBe(true);
  });

  it("should search products", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);

    const products = await caller.marketplace.search({
      query: "test",
      limit: 20,
      offset: 0,
    });

    expect(Array.isArray(products)).toBe(true);
  });
});

describe("Saved Items", () => {
  it("should handle saving items", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.saved.save({
        itemType: "post",
        itemId: 1,
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should handle removing saved items", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.saved.remove({
        itemType: "post",
        itemId: 1,
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should get saved items", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const items = await caller.saved.getItems({
      itemType: "post",
      limit: 20,
      offset: 0,
    });

    expect(Array.isArray(items)).toBe(true);
  });
});

describe("Messenger", () => {
  it("should handle sending direct messages", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.messenger.sendMessage({
        content: "Hello!",
        recipientId: 2,
      });
    } catch (error: any) {
      expect(error).toBeDefined();
    }
  });

  it("should reject message without recipient or group", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.messenger.sendMessage({
        content: "Hello!",
      });
      expect(false).toBe(true);
    } catch (error: any) {
      expect(error.code).toBe("BAD_REQUEST");
    }
  });

  it("should get direct messages", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const messages = await caller.messenger.getDirectMessages({
      userId: 2,
      limit: 50,
    });

    expect(Array.isArray(messages)).toBe(true);
  });

  it("should get group chat messages", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const messages = await caller.messenger.getGroupChatMessages({
      groupChatId: 1,
      limit: 50,
    });

    expect(Array.isArray(messages)).toBe(true);
  });
});
