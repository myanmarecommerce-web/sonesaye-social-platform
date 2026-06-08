import { describe, it, expect, beforeEach } from "vitest";
import {
  MarketplaceRecommendationEngine,
  createMarketplaceRecommendationEngine,
  MarketplaceSignal,
} from "./marketplace-recommendation.service";
import {
  PrivacyControlsService,
  createPrivacyControlsService,
} from "./privacy-controls.service";

describe("Marketplace Recommendation Engine", () => {
  let engine: MarketplaceRecommendationEngine;

  beforeEach(() => {
    engine = createMarketplaceRecommendationEngine();
  });

  it("should record user signals", () => {
    const signal: MarketplaceSignal = {
      productId: "prod-1",
      category: "electronics",
      shopId: "shop-1",
      signalType: "view",
      timestamp: Date.now(),
      value: 1,
    };

    engine.recordSignal("user-1", signal);

    const signals = engine.getUserSignals("user-1");
    expect(signals.length).toBe(1);
    expect(signals[0].productId).toBe("prod-1");
  });

  it("should get product recommendations", () => {
    const signals: MarketplaceSignal[] = [
      {
        productId: "prod-1",
        category: "electronics",
        shopId: "shop-1",
        signalType: "view",
        timestamp: Date.now(),
        value: 1,
      },
      {
        productId: "prod-2",
        category: "electronics",
        shopId: "shop-1",
        signalType: "purchase",
        timestamp: Date.now(),
        value: 5,
      },
    ];

    for (const signal of signals) {
      engine.recordSignal("user-1", signal);
    }

    const products = [
      { id: "prod-3", category: "electronics", shopId: "shop-1", popularity: 8 },
      { id: "prod-4", category: "fashion", shopId: "shop-2", popularity: 6 },
    ];

    const recommendations = engine.getProductRecommendations("user-1", products, 10);
    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations[0].score).toBeGreaterThanOrEqual(recommendations[1].score);
  });

  it("should get category recommendations", () => {
    const signals: MarketplaceSignal[] = [
      {
        productId: "prod-1",
        category: "electronics",
        shopId: "shop-1",
        signalType: "purchase",
        timestamp: Date.now(),
        value: 5,
      },
      {
        productId: "prod-2",
        category: "fashion",
        shopId: "shop-1",
        signalType: "view",
        timestamp: Date.now(),
        value: 1,
      },
    ];

    for (const signal of signals) {
      engine.recordSignal("user-1", signal);
    }

    const categories = [
      { name: "electronics", productCount: 100, avgPrice: 500 },
      { name: "fashion", productCount: 200, avgPrice: 50 },
    ];

    const recommendations = engine.getCategoryRecommendations("user-1", categories, 5);
    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations[0].category).toBe("electronics");
  });

  it("should get shop recommendations", () => {
    const signals: MarketplaceSignal[] = [
      {
        productId: "prod-1",
        category: "electronics",
        shopId: "shop-1",
        signalType: "purchase",
        timestamp: Date.now(),
        value: 5,
      },
    ];

    for (const signal of signals) {
      engine.recordSignal("user-1", signal);
    }

    const shops = [
      { id: "shop-1", name: "Tech Store", productCount: 500, avgRating: 4.8 },
      { id: "shop-2", name: "Fashion Hub", productCount: 1000, avgRating: 4.5 },
    ];

    const recommendations = engine.getShopRecommendations("user-1", shops, 5);
    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations[0].shopId).toBe("shop-1");
  });

  it("should get cold-start recommendations", () => {
    const products = [
      { id: "prod-1", category: "electronics", shopId: "shop-1", popularity: 9 },
      { id: "prod-2", category: "fashion", shopId: "shop-2", popularity: 8 },
    ];

    const recommendations = engine.getColdStartRecommendations(products, 10);
    expect(recommendations.length).toBe(2);
    expect(recommendations[0].score).toBeGreaterThanOrEqual(recommendations[1].score);
  });

  it("should get category affinity", () => {
    const signals: MarketplaceSignal[] = [
      {
        productId: "prod-1",
        category: "electronics",
        shopId: "shop-1",
        signalType: "purchase",
        timestamp: Date.now(),
        value: 5,
      },
    ];

    for (const signal of signals) {
      engine.recordSignal("user-1", signal);
    }

    const affinity = engine.getCategoryAffinity("user-1");
    expect(affinity["electronics"]).toBeGreaterThan(0);
  });

  it("should get statistics", () => {
    const signals: MarketplaceSignal[] = [
      {
        productId: "prod-1",
        category: "electronics",
        shopId: "shop-1",
        signalType: "view",
        timestamp: Date.now(),
        value: 1,
      },
      {
        productId: "prod-2",
        category: "electronics",
        shopId: "shop-1",
        signalType: "purchase",
        timestamp: Date.now(),
        value: 5,
      },
    ];

    for (const signal of signals) {
      engine.recordSignal("user-1", signal);
    }

    const stats = engine.getStatistics("user-1");
    expect(stats.totalSignals).toBe(2);
    expect(stats.signalTypes.view).toBe(1);
    expect(stats.signalTypes.purchase).toBe(1);
  });
});

describe("Privacy Controls Service", () => {
  let service: PrivacyControlsService;

  beforeEach(() => {
    service = createPrivacyControlsService();
  });

  it("should initialize privacy settings", () => {
    const settings = service.initializeSettings("user-1");

    expect(settings.userId).toBe("user-1");
    expect(settings.personalizationEnabled).toBe(true);
    expect(settings.dataCollectionEnabled).toBe(true);
  });

  it("should disable personalization", () => {
    service.initializeSettings("user-1");
    const updated = service.disablePersonalization("user-1");

    expect(updated?.personalizationEnabled).toBe(false);
    expect(service.isPersonalizationEnabled("user-1")).toBe(false);
  });

  it("should enable personalization", () => {
    service.initializeSettings("user-1");
    service.disablePersonalization("user-1");
    const updated = service.enablePersonalization("user-1");

    expect(updated?.personalizationEnabled).toBe(true);
    expect(service.isPersonalizationEnabled("user-1")).toBe(true);
  });

  it("should disable data collection", () => {
    service.initializeSettings("user-1");
    const updated = service.disableDataCollection("user-1");

    expect(updated?.dataCollectionEnabled).toBe(false);
    expect(service.isDataCollectionEnabled("user-1")).toBe(false);
  });

  it("should export interests", () => {
    service.initializeSettings("user-1");

    const export_data = service.exportInterests(
      "user-1",
      { technology: 0.9 },
      { creator_1: 0.8 },
      { product_1: 0.7 },
      { group_1: 0.6 },
      { page_1: 0.5 },
      { art_1: 0.4 }
    );

    expect(export_data.userId).toBe("user-1");
    expect(export_data.interests.technology).toBe(0.9);
  });

  it("should get export history", () => {
    service.initializeSettings("user-1");

    service.exportInterests("user-1", { technology: 0.9 }, {}, {}, {}, {}, {});
    service.exportInterests("user-1", { photography: 0.8 }, {}, {}, {}, {}, {});

    const history = service.getExportHistory("user-1", 5);
    expect(history.length).toBe(2);
  });

  it("should reset interests", () => {
    service.initializeSettings("user-1");

    const result = service.resetInterests("user-1");
    expect(result).toBe(true);

    const history = service.getResetHistory("user-1");
    expect(history.length).toBe(1);
  });

  it("should get privacy summary", () => {
    service.initializeSettings("user-1");
    service.disablePersonalization("user-1");
    service.resetInterests("user-1");

    const summary = service.getPrivacySummary("user-1");
    expect(summary?.personalizationEnabled).toBe(false);
    expect(summary?.resetCount).toBe(1);
  });

  it("should delete user data", () => {
    service.initializeSettings("user-1");

    const result = service.deleteUserData("user-1");
    expect(result).toBe(true);

    const settings = service.getSettings("user-1");
    expect(settings).toBeNull();
  });

  it("should get statistics", () => {
    service.initializeSettings("user-1");
    service.initializeSettings("user-2");

    const stats = service.getStatistics();
    expect(stats.totalUsers).toBe(2);
    expect(stats.personalizationEnabled).toBe(2);
  });

  it("should allow interest export", () => {
    service.initializeSettings("user-1");
    service.disallowInterestExport("user-1");

    const updated = service.allowInterestExport("user-1");
    expect(updated?.interestExportAllowed).toBe(true);
  });

  it("should prevent export when not allowed", () => {
    service.initializeSettings("user-1");
    service.disallowInterestExport("user-1");

    expect(() => {
      service.exportInterests("user-1", {}, {}, {}, {}, {}, {});
    }).toThrow();
  });
});

describe("Integration Tests", () => {
  it("should work together: marketplace engine + privacy controls", () => {
    const marketplaceEngine = createMarketplaceRecommendationEngine();
    const privacyService = createPrivacyControlsService();

    // Initialize privacy settings
    privacyService.initializeSettings("user-1");

    // Record marketplace signals
    const signal: MarketplaceSignal = {
      productId: "prod-1",
      category: "electronics",
      shopId: "shop-1",
      signalType: "purchase",
      timestamp: Date.now(),
      value: 5,
    };

    marketplaceEngine.recordSignal("user-1", signal);

    // Check privacy settings
    expect(privacyService.isPersonalizationEnabled("user-1")).toBe(true);

    // Get recommendations
    const products = [
      { id: "prod-2", category: "electronics", shopId: "shop-1", popularity: 8 },
    ];

    const recommendations = marketplaceEngine.getProductRecommendations("user-1", products, 10);
    expect(recommendations.length).toBeGreaterThan(0);

    // Disable personalization
    privacyService.disablePersonalization("user-1");
    expect(privacyService.isPersonalizationEnabled("user-1")).toBe(false);
  });
});
