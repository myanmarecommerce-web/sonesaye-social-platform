import { describe, it, expect, beforeEach } from "vitest";
import {
  ConversationContextService,
  createConversationContextService,
  ConversationMessage,
} from "./conversation-context.service";
import { SessionMemoryService, createSessionMemoryService } from "./session-memory.service";
import { LongTermMemoryService, createLongTermMemoryService } from "./long-term-memory.service";
import { MemoryPolicyEngine, createMemoryPolicyEngine } from "./memory-policy.service";

describe("Conversation Context Service", () => {
  let service: ConversationContextService;

  beforeEach(() => {
    service = createConversationContextService();
  });

  it("should create conversation", () => {
    const context = service.createConversation("user-1", "conv-1");

    expect(context.conversationId).toBe("conv-1");
    expect(context.userId).toBe("user-1");
    expect(context.messages.length).toBe(0);
  });

  it("should add message to conversation", () => {
    service.createConversation("user-1", "conv-1");

    const message: ConversationMessage = {
      id: "msg-1",
      role: "user",
      content: "Hello",
      timestamp: Date.now(),
    };

    const context = service.addMessage("conv-1", message, "greeting");
    expect(context?.messages.length).toBe(1);
    expect(context?.activeTopic).toBe("greeting");
  });

  it("should get recent messages", () => {
    service.createConversation("user-1", "conv-1");

    for (let i = 0; i < 5; i++) {
      const message: ConversationMessage = {
        id: `msg-${i}`,
        role: "user",
        content: `Message ${i}`,
        timestamp: Date.now(),
      };
      service.addMessage("conv-1", message);
    }

    const recent = service.getRecentMessages("conv-1", 3);
    expect(recent.length).toBe(3);
  });

  it("should get conversation summary", () => {
    service.createConversation("user-1", "conv-1");

    const message: ConversationMessage = {
      id: "msg-1",
      role: "user",
      content: "Hello",
      timestamp: Date.now(),
      entities: ["entity-1"],
      intent: "greeting",
    };

    service.addMessage("conv-1", message, undefined, undefined, "greeting");

    const summary = service.getSummary("conv-1");
    expect(summary?.messageCount).toBe(1);
    expect(summary?.activeTopic).toBeNull();
    expect(summary?.currentIntent).toBe("greeting");
  });

  it("should clean expired conversations", () => {
    service.setContextTTL(1000); // 1 second
    service.createConversation("user-1", "conv-1");

    // Wait for expiration
    setTimeout(() => {
      const count = service.cleanExpired();
      expect(count).toBe(1);
    }, 1100);
  });

  it("should get statistics", () => {
    service.createConversation("user-1", "conv-1");
    service.createConversation("user-2", "conv-2");

    const stats = service.getStatistics();
    expect(stats.totalConversations).toBe(2);
  });
});

describe("Session Memory Service", () => {
  let service: SessionMemoryService;

  beforeEach(() => {
    service = createSessionMemoryService();
  });

  it("should create session memory", () => {
    const memory = service.createSessionMemory("user-1", "session-1");

    expect(memory.sessionId).toBe("session-1");
    expect(memory.userId).toBe("user-1");
  });

  it("should set current topic", () => {
    service.createSessionMemory("user-1", "session-1");

    const updated = service.setCurrentTopic("session-1", "shopping");
    expect(updated?.currentTopic).toBe("shopping");
  });

  it("should add recently viewed items", () => {
    service.createSessionMemory("user-1", "session-1");

    service.addRecentlyViewed("session-1", "item-1");
    service.addRecentlyViewed("session-1", "item-2");

    const recent = service.getRecentlyViewed("session-1", 10);
    expect(recent.length).toBe(2);
    expect(recent[0]).toBe("item-2");
  });

  it("should set recommendation flow", () => {
    service.createSessionMemory("user-1", "session-1");

    const updated = service.setRecommendationFlow("session-1", "feed_recommendations");
    expect(updated?.currentRecommendationFlow).toBe("feed_recommendations");
  });

  it("should set context data", () => {
    service.createSessionMemory("user-1", "session-1");

    service.setContextData("session-1", "filter_category", "electronics");

    const value = service.getContextData("session-1", "filter_category");
    expect(value).toBe("electronics");
  });

  it("should get session summary", () => {
    service.createSessionMemory("user-1", "session-1");
    service.setCurrentTopic("session-1", "shopping");
    service.addRecentlyViewed("session-1", "item-1");

    const summary = service.getSummary("session-1");
    expect(summary?.currentTopic).toBe("shopping");
    expect(summary?.recentlyViewedCount).toBe(1);
  });

  it("should get statistics", () => {
    service.createSessionMemory("user-1", "session-1");
    service.createSessionMemory("user-2", "session-2");

    const stats = service.getStatistics();
    expect(stats.totalSessions).toBe(2);
  });
});

describe("Long-Term Memory Service", () => {
  let service: LongTermMemoryService;

  beforeEach(() => {
    service = createLongTermMemoryService();
  });

  it("should create user memory", () => {
    const memory = service.createUserMemory("user-1");

    expect(memory.userId).toBe("user-1");
    expect(Object.keys(memory.preferences).length).toBe(0);
  });

  it("should store preference", () => {
    service.createUserMemory("user-1");

    const updated = service.storePreference("user-1", "pref_theme", "dark");
    expect(updated?.preferences["pref_theme"]).toBe("dark");
  });

  it("should store interest", () => {
    service.createUserMemory("user-1");

    const updated = service.storeInterest("user-1", "technology", 0.9);
    expect(updated?.interests["technology"]).toBe(0.9);
  });

  it("should follow topic", () => {
    service.createUserMemory("user-1");

    const updated = service.followTopic("user-1", "AI");
    expect(updated?.followedTopics).toContain("AI");
  });

  it("should unfollow topic", () => {
    service.createUserMemory("user-1");
    service.followTopic("user-1", "AI");

    const updated = service.unfollowTopic("user-1", "AI");
    expect(updated?.followedTopics).not.toContain("AI");
  });

  it("should store creator preference", () => {
    service.createUserMemory("user-1");

    const updated = service.storeCreatorPreference("user-1", "creator-1", 0.85);
    expect(updated?.creatorPreferences["creator-1"]).toBe(0.85);
  });

  it("should store marketplace preference", () => {
    service.createUserMemory("user-1");

    const updated = service.storeMarketplacePreference("user-1", "marketplace_currency", "USD");
    expect(updated?.marketplacePreferences["marketplace_currency"]).toBe("USD");
  });

  it("should get memory summary", () => {
    service.createUserMemory("user-1");
    service.storePreference("user-1", "pref_theme", "dark");
    service.storeInterest("user-1", "technology", 0.9);

    const summary = service.getSummary("user-1");
    expect(summary?.preferencesCount).toBe(1);
    expect(summary?.interestsCount).toBe(1);
  });

  it("should export memory", () => {
    service.createUserMemory("user-1");
    service.storePreference("user-1", "pref_theme", "dark");

    const exported = service.exportMemory("user-1");
    expect(exported?.preferences["pref_theme"]).toBe("dark");
  });

  it("should get statistics", () => {
    service.createUserMemory("user-1");
    service.createUserMemory("user-2");

    const stats = service.getStatistics();
    expect(stats.totalUsers).toBe(2);
  });
});

describe("Memory Policy Engine", () => {
  let engine: MemoryPolicyEngine;

  beforeEach(() => {
    engine = createMemoryPolicyEngine();
  });

  it("should allow valid preference storage", () => {
    const result = engine.checkMemoryStorage("preference", "pref_theme", "dark");

    expect(result.allowed).toBe(true);
  });

  it("should reject password storage", () => {
    const result = engine.checkMemoryStorage("preference", "user_password", "secret123");

    expect(result.allowed).toBe(false);
  });

  it("should reject token storage", () => {
    const result = engine.checkMemoryStorage("preference", "auth_token", "abc123xyz");

    expect(result.allowed).toBe(false);
  });

  it("should allow interest storage", () => {
    const result = engine.checkMemoryStorage("interest", "interest_technology", 0.9);

    expect(result.allowed).toBe(true);
  });

  it("should allow topic storage", () => {
    const result = engine.checkMemoryStorage("topic", "topic_ai", true);

    expect(result.allowed).toBe(true);
  });

  it("should add blocked keyword", () => {
    engine.addBlockedKeyword("credit_card_number");

    const result = engine.checkMemoryStorage("preference", "credit_card_number", "1234");
    expect(result.allowed).toBe(false);
  });

  it("should add allowed prefix", () => {
    engine.addAllowedPrefix("custom_");

    const result = engine.checkMemoryStorage("preference", "custom_setting", "value");
    expect(result.allowed).toBe(true);
  });

  it("should get statistics", () => {
    const stats = engine.getStatistics();

    expect(stats.totalCategories).toBeGreaterThan(0);
    expect(stats.blockedKeywords).toBeGreaterThan(0);
  });

  it("should reset to defaults", () => {
    engine.addBlockedKeyword("test_keyword");
    engine.resetToDefaults();

    const keywords = engine.getBlockedKeywords();
    expect(keywords).not.toContain("test_keyword");
  });
});

describe("Integration Tests", () => {
  it("should work together: conversation + session + long-term memory", () => {
    const conversationService = createConversationContextService();
    const sessionService = createSessionMemoryService();
    const longTermService = createLongTermMemoryService();

    // Create conversation
    conversationService.createConversation("user-1", "conv-1");

    // Create session
    sessionService.createSessionMemory("user-1", "session-1");

    // Create long-term memory
    longTermService.createUserMemory("user-1");

    // Add conversation message
    const message: ConversationMessage = {
      id: "msg-1",
      role: "user",
      content: "I like technology",
      timestamp: Date.now(),
      intent: "preference",
    };

    conversationService.addMessage("conv-1", message);

    // Store in long-term memory
    longTermService.storeInterest("user-1", "technology", 0.9);

    // Update session
    sessionService.setCurrentTopic("session-1", "technology");

    // Verify all systems work together
    const convSummary = conversationService.getSummary("conv-1");
    const sessionSummary = sessionService.getSummary("session-1");
    const memorySummary = longTermService.getSummary("user-1");

    expect(convSummary?.messageCount).toBe(1);
    expect(sessionSummary?.currentTopic).toBe("technology");
    expect(memorySummary?.interestsCount).toBe(1);
  });

  it("should enforce policies during memory operations", () => {
    const policyEngine = createMemoryPolicyEngine();
    const longTermService = createLongTermMemoryService();

    longTermService.createUserMemory("user-1");

    // Check policy before storing
    const checkResult = policyEngine.checkMemoryStorage("preference", "pref_setting", "value");
    expect(checkResult.allowed).toBe(true);

    // Store if allowed
    if (checkResult.allowed) {
      longTermService.storePreference("user-1", "pref_setting", "value");
    }

    const summary = longTermService.getSummary("user-1");
    expect(summary?.preferencesCount).toBe(1);
  });
});
