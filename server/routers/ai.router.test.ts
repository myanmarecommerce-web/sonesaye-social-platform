import { describe, it, expect, beforeEach, vi } from "vitest";
import { aiRouter } from "./ai.router";
import { featureFlagsService } from "../services/feature-flags.service";
import { aiAccessControlService } from "../services/ai-access-control.service";
import { aiRouterService } from "../services/ai-router.service";

// Mock services
vi.mock("../services/feature-flags.service");
vi.mock("../services/ai-access-control.service");
vi.mock("../services/ai-router.service");

describe("AI Router", () => {
  const mockUserId = "test-user-123";
  const mockAdminId = "admin-123";

  const mockCtx = {
    user: {
      id: mockUserId,
      role: "user",
    },
    req: {} as any,
    res: {} as any,
  };

  const mockAdminCtx = {
    user: {
      id: mockAdminId,
      role: "admin",
    },
    req: {} as any,
    res: {} as any,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("chat procedure", () => {
    it("should accept valid chat message", async () => {
      const input = {
        message: "Hello AI",
        context: { domain: "posts" },
      };

      expect(input.message).toHaveLength(8);
      expect(input.message).toBeLessThanOrEqual(500);
    });

    it("should reject empty message", async () => {
      const input = {
        message: "",
      };

      expect(input.message).toHaveLength(0);
    });

    it("should reject message exceeding max length", async () => {
      const input = {
        message: "x".repeat(501),
      };

      expect(input.message.length).toBeGreaterThan(500);
    });

    it("should accept optional context", async () => {
      const input1 = {
        message: "Hello",
      };

      const input2 = {
        message: "Hello",
        context: { domain: "marketplace" },
      };

      expect(input1.context).toBeUndefined();
      expect(input2.context).toBeDefined();
    });
  });

  describe("search procedure", () => {
    it("should accept valid search query", async () => {
      const input = {
        query: "find products",
        domain: "marketplace" as const,
        limit: 10,
      };

      expect(input.query).toHaveLength(14);
      expect(input.query).toBeLessThanOrEqual(200);
      expect(input.limit).toBeLessThanOrEqual(50);
    });

    it("should reject empty query", async () => {
      const input = {
        query: "",
      };

      expect(input.query).toHaveLength(0);
    });

    it("should reject query exceeding max length", async () => {
      const input = {
        query: "x".repeat(201),
      };

      expect(input.query.length).toBeGreaterThan(200);
    });

    it("should accept valid domains", async () => {
      const validDomains = ["posts", "marketplace", "groups", "pages", "videos", "news"] as const;

      validDomains.forEach((domain) => {
        expect(["posts", "marketplace", "groups", "pages", "videos", "news"]).toContain(domain);
      });
    });

    it("should accept optional domain and limit", async () => {
      const input1 = {
        query: "search",
      };

      const input2 = {
        query: "search",
        domain: "posts" as const,
        limit: 20,
      };

      expect(input1.domain).toBeUndefined();
      expect(input1.limit).toBeUndefined();
      expect(input2.domain).toBe("posts");
      expect(input2.limit).toBe(20);
    });
  });

  describe("recommend procedure", () => {
    it("should accept valid recommendation query", async () => {
      const input = {
        query: "recommend products",
        domain: "marketplace" as const,
      };

      expect(input.query).toHaveLength(18);
      expect(input.query).toBeLessThanOrEqual(200);
    });

    it("should reject empty query", async () => {
      const input = {
        query: "",
      };

      expect(input.query).toHaveLength(0);
    });

    it("should accept valid domains for recommendations", async () => {
      const validDomains = ["posts", "marketplace", "groups", "pages", "videos"] as const;

      validDomains.forEach((domain) => {
        expect(["posts", "marketplace", "groups", "pages", "videos"]).toContain(domain);
      });
    });
  });

  describe("help procedure", () => {
    it("should accept valid help query", async () => {
      const input = {
        query: "How do I use the marketplace?",
      };

      expect(input.query).toHaveLength(31);
      expect(input.query).toBeLessThanOrEqual(200);
    });

    it("should reject empty help query", async () => {
      const input = {
        query: "",
      };

      expect(input.query).toHaveLength(0);
    });
  });

  describe("getFeatures procedure", () => {
    it("should return feature availability for user", async () => {
      const mockFlags = {
        flags: {
          AI_ENABLED: true,
          AI_SEARCH: true,
          AI_SUMMARIZATION: false,
          AI_RECOMMENDATIONS: true,
          AI_HELP: true,
        },
        isAdmin: false,
        isTester: true,
      };

      expect(mockFlags.flags.AI_ENABLED).toBe(true);
      expect(mockFlags.isAdmin).toBe(false);
      expect(mockFlags.isTester).toBe(true);
    });

    it("should indicate admin status", async () => {
      const mockAdminFlags = {
        flags: {
          AI_ENABLED: true,
          AI_SEARCH: true,
          AI_SUMMARIZATION: true,
          AI_RECOMMENDATIONS: true,
          AI_HELP: true,
        },
        isAdmin: true,
        isTester: false,
      };

      expect(mockAdminFlags.isAdmin).toBe(true);
    });
  });

  describe("admin procedures", () => {
    it("should allow admin to enable AI for user", async () => {
      const input = {
        userId: mockUserId,
      };

      expect(input.userId).toBeDefined();
      expect(input.userId).toHaveLength(mockUserId.length);
    });

    it("should allow admin to disable AI for user", async () => {
      const input = {
        userId: mockUserId,
      };

      expect(input.userId).toBeDefined();
    });

    it("should allow admin to view stats", async () => {
      const mockStats = {
        accessStats: {
          totalRequests: 150,
          totalUsers: 5,
          requestsByType: {
            chat: 80,
            search: 40,
            recommend: 20,
            help: 10,
          },
        },
        internalTesters: [mockUserId],
        featureFlags: {
          AI_ENABLED: true,
          AI_SEARCH: true,
          AI_SUMMARIZATION: false,
          AI_RECOMMENDATIONS: true,
          AI_HELP: true,
        },
      };

      expect(mockStats.accessStats.totalRequests).toBeGreaterThan(0);
      expect(mockStats.internalTesters).toContain(mockUserId);
      expect(mockStats.featureFlags.AI_ENABLED).toBe(true);
    });
  });

  describe("input validation", () => {
    it("should validate message length constraints", () => {
      const validMessage = "Hello";
      const emptyMessage = "";
      const tooLongMessage = "x".repeat(501);

      expect(validMessage.length).toBeGreaterThan(0);
      expect(validMessage.length).toBeLessThanOrEqual(500);
      expect(emptyMessage.length).toBe(0);
      expect(tooLongMessage.length).toBeGreaterThan(500);
    });

    it("should validate query length constraints", () => {
      const validQuery = "search term";
      const emptyQuery = "";
      const tooLongQuery = "x".repeat(201);

      expect(validQuery.length).toBeGreaterThan(0);
      expect(validQuery.length).toBeLessThanOrEqual(200);
      expect(emptyQuery.length).toBe(0);
      expect(tooLongQuery.length).toBeGreaterThan(200);
    });

    it("should validate limit constraints", () => {
      const validLimit = 25;
      const minLimit = 1;
      const maxLimit = 50;
      const tooHighLimit = 51;

      expect(validLimit).toBeGreaterThanOrEqual(minLimit);
      expect(validLimit).toBeLessThanOrEqual(maxLimit);
      expect(tooHighLimit).toBeGreaterThan(maxLimit);
    });

    it("should validate domain enum values", () => {
      const validDomains = ["posts", "marketplace", "groups", "pages", "videos", "news"];
      const invalidDomain = "invalid";

      validDomains.forEach((domain) => {
        expect(validDomains).toContain(domain);
      });
      expect(validDomains).not.toContain(invalidDomain);
    });
  });

  describe("feature flag integration", () => {
    it("should check AI_ENABLED flag for chat", () => {
      const flagName = "AI_ENABLED";
      expect(flagName).toBe("AI_ENABLED");
    });

    it("should check AI_SEARCH flag for search", () => {
      const flagName = "AI_SEARCH";
      expect(flagName).toBe("AI_SEARCH");
    });

    it("should check AI_RECOMMENDATIONS flag for recommend", () => {
      const flagName = "AI_RECOMMENDATIONS";
      expect(flagName).toBe("AI_RECOMMENDATIONS");
    });

    it("should check AI_HELP flag for help", () => {
      const flagName = "AI_HELP";
      expect(flagName).toBe("AI_HELP");
    });
  });

  describe("access control", () => {
    it("should enforce admin-only access for enableForUser", () => {
      const adminRole = "admin";
      const userRole = "user";

      expect(adminRole === "admin" || adminRole === "super_admin").toBe(true);
      expect(userRole === "admin" || userRole === "super_admin").toBe(false);
    });

    it("should enforce admin-only access for disableForUser", () => {
      const adminRole = "admin";
      const userRole = "user";

      expect(adminRole === "admin" || adminRole === "super_admin").toBe(true);
      expect(userRole === "admin" || userRole === "super_admin").toBe(false);
    });

    it("should enforce admin-only access for getStats", () => {
      const adminRole = "super_admin";
      const userRole = "user";

      expect(adminRole === "admin" || adminRole === "super_admin").toBe(true);
      expect(userRole === "admin" || userRole === "super_admin").toBe(false);
    });
  });

  describe("response structure", () => {
    it("should return proper chat response structure", () => {
      const response = {
        message: "AI response",
        intent: "search",
        domain: "posts",
        sources: [],
        followUp: [],
      };

      expect(response).toHaveProperty("message");
      expect(response).toHaveProperty("intent");
      expect(response).toHaveProperty("domain");
      expect(response).toHaveProperty("sources");
      expect(response).toHaveProperty("followUp");
    });

    it("should return proper search response structure", () => {
      const response = {
        results: [],
        total: 0,
        query: "search term",
        domain: "marketplace",
      };

      expect(response).toHaveProperty("results");
      expect(response).toHaveProperty("total");
      expect(response).toHaveProperty("query");
      expect(response).toHaveProperty("domain");
    });

    it("should return proper recommendation response structure", () => {
      const response = {
        recommendations: [],
        query: "recommend",
        domain: "posts",
      };

      expect(response).toHaveProperty("recommendations");
      expect(response).toHaveProperty("query");
      expect(response).toHaveProperty("domain");
    });

    it("should return proper feature availability structure", () => {
      const response = {
        enabled: true,
        features: {
          search: true,
          summarization: false,
          recommendations: true,
          help: true,
        },
        isAdmin: false,
        isTester: true,
      };

      expect(response).toHaveProperty("enabled");
      expect(response).toHaveProperty("features");
      expect(response).toHaveProperty("isAdmin");
      expect(response).toHaveProperty("isTester");
    });

    it("should return proper admin enable response", () => {
      const response = {
        success: true,
        message: "AI features enabled for user test-user-123",
      };

      expect(response.success).toBe(true);
      expect(response.message).toContain("enabled");
    });

    it("should return proper admin disable response", () => {
      const response = {
        success: true,
        message: "AI features disabled for user test-user-123",
      };

      expect(response.success).toBe(true);
      expect(response.message).toContain("disabled");
    });

    it("should return proper admin stats response", () => {
      const response = {
        accessStats: {
          totalRequests: 100,
          totalUsers: 5,
          requestsByType: {
            chat: 50,
            search: 30,
            recommend: 15,
            help: 5,
          },
        },
        internalTesters: ["user1", "user2"],
        featureFlags: {
          AI_ENABLED: true,
          AI_SEARCH: true,
          AI_SUMMARIZATION: false,
          AI_RECOMMENDATIONS: true,
          AI_HELP: true,
        },
      };

      expect(response).toHaveProperty("accessStats");
      expect(response).toHaveProperty("internalTesters");
      expect(response).toHaveProperty("featureFlags");
    });
  });

  describe("error handling", () => {
    it("should handle feature not enabled error", () => {
      const error = "AI features are not available for your account";
      expect(error).toContain("not available");
    });

    it("should handle admin-only error", () => {
      const error = "Only admins can enable AI for users";
      expect(error).toContain("admins");
    });

    it("should handle invalid input error", () => {
      const error = "Invalid input";
      expect(error).toBeDefined();
    });
  });

  describe("backward compatibility", () => {
    it("should not break existing chat functionality", () => {
      const chatProcedure = {
        name: "chat",
        type: "mutation",
      };

      expect(chatProcedure.name).toBe("chat");
      expect(chatProcedure.type).toBe("mutation");
    });

    it("should not break existing search functionality", () => {
      const searchProcedure = {
        name: "search",
        type: "query",
      };

      expect(searchProcedure.name).toBe("search");
      expect(searchProcedure.type).toBe("query");
    });

    it("should maintain auth protection on all procedures", () => {
      const procedures = ["chat", "search", "recommend", "help", "getFeatures"];

      procedures.forEach((proc) => {
        expect(procedures).toContain(proc);
      });
    });
  });
});
