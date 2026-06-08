/**
 * Marketplace Recommendation Engine
 *
 * Recommends products, categories, and shops based on user signals.
 */

export interface MarketplaceSignal {
  productId: string;
  category: string;
  shopId: string;
  signalType: "view" | "click" | "wishlist" | "purchase";
  timestamp: number;
  value: number; // 1-10
}

export interface ProductRecommendation {
  productId: string;
  category: string;
  shopId: string;
  score: number; // 0-100
  factors: {
    affinityScore: number;
    popularityScore: number;
    recencyScore: number;
    similarityScore: number;
  };
}

export interface CategoryRecommendation {
  category: string;
  score: number; // 0-100
  productCount: number;
  avgPrice: number;
}

export interface ShopRecommendation {
  shopId: string;
  name: string;
  score: number; // 0-100
  productCount: number;
  avgRating: number;
}

/**
 * Marketplace Recommendation Engine
 */
export class MarketplaceRecommendationEngine {
  private signals: Map<string, MarketplaceSignal[]> = new Map();
  private categoryAffinities: Map<string, Record<string, number>> = new Map();
  private shopAffinities: Map<string, Record<string, number>> = new Map();

  /**
   * Record user signal
   */
  recordSignal(userId: string, signal: MarketplaceSignal): void {
    if (!this.signals.has(userId)) {
      this.signals.set(userId, []);
    }

    this.signals.get(userId)!.push(signal);

    // Update category affinity
    if (!this.categoryAffinities.has(userId)) {
      this.categoryAffinities.set(userId, {});
    }
    const categoryAff = this.categoryAffinities.get(userId)!;
    categoryAff[signal.category] = (categoryAff[signal.category] || 0) + this.getSignalWeight(signal.signalType);

    // Update shop affinity
    if (!this.shopAffinities.has(userId)) {
      this.shopAffinities.set(userId, {});
    }
    const shopAff = this.shopAffinities.get(userId)!;
    shopAff[signal.shopId] = (shopAff[signal.shopId] || 0) + this.getSignalWeight(signal.signalType);
  }

  /**
   * Get product recommendations
   */
  getProductRecommendations(
    userId: string,
    availableProducts: Array<{ id: string; category: string; shopId: string; popularity: number }>,
    limit: number = 10
  ): ProductRecommendation[] {
    const categoryAff = this.categoryAffinities.get(userId) || {};
    const shopAff = this.shopAffinities.get(userId) || {};

    const recommendations = availableProducts.map((product) => {
      const affinityScore = (categoryAff[product.category] || 0) * 10;
      const shopAffinityScore = (shopAff[product.shopId] || 0) * 5;
      const popularityScore = Math.min(product.popularity * 10, 100);
      const recencyScore = this.calculateRecencyScore(userId, product.category);
      const similarityScore = this.calculateSimilarityScore(userId, product.category);

      const score = (affinityScore + shopAffinityScore + popularityScore + recencyScore + similarityScore) / 5;

      return {
        productId: product.id,
        category: product.category,
        shopId: product.shopId,
        score: Math.min(Math.round(score), 100),
        factors: {
          affinityScore: Math.round(affinityScore),
          popularityScore: Math.round(popularityScore),
          recencyScore: Math.round(recencyScore),
          similarityScore: Math.round(similarityScore),
        },
      };
    });

    recommendations.sort((a, b) => b.score - a.score);
    return recommendations.slice(0, limit);
  }

  /**
   * Get category recommendations
   */
  getCategoryRecommendations(
    userId: string,
    availableCategories: Array<{ name: string; productCount: number; avgPrice: number }>,
    limit: number = 5
  ): CategoryRecommendation[] {
    const categoryAff = this.categoryAffinities.get(userId) || {};

    const recommendations = availableCategories.map((category) => {
      const affinity = (categoryAff[category.name] || 0) * 10;
      const score = Math.min(affinity, 100);

      return {
        category: category.name,
        score: Math.round(score),
        productCount: category.productCount,
        avgPrice: category.avgPrice,
      };
    });

    recommendations.sort((a, b) => b.score - a.score);
    return recommendations.slice(0, limit);
  }

  /**
   * Get shop recommendations
   */
  getShopRecommendations(
    userId: string,
    availableShops: Array<{ id: string; name: string; productCount: number; avgRating: number }>,
    limit: number = 5
  ): ShopRecommendation[] {
    const shopAff = this.shopAffinities.get(userId) || {};

    const recommendations = availableShops.map((shop) => {
      const affinity = (shopAff[shop.id] || 0) * 10;
      const ratingScore = shop.avgRating * 10;
      const score = (affinity + ratingScore) / 2;

      return {
        shopId: shop.id,
        name: shop.name,
        score: Math.min(Math.round(score), 100),
        productCount: shop.productCount,
        avgRating: shop.avgRating,
      };
    });

    recommendations.sort((a, b) => b.score - a.score);
    return recommendations.slice(0, limit);
  }

  /**
   * Get cold-start recommendations
   */
  getColdStartRecommendations(
    availableProducts: Array<{ id: string; category: string; shopId: string; popularity: number }>,
    limit: number = 10
  ): ProductRecommendation[] {
    const recommendations = availableProducts
      .map((product) => ({
        productId: product.id,
        category: product.category,
        shopId: product.shopId,
        score: Math.min(product.popularity * 10, 100),
        factors: {
          affinityScore: 50,
          popularityScore: Math.min(product.popularity * 10, 100),
          recencyScore: 75,
          similarityScore: 50,
        },
      }))
      .sort((a, b) => b.score - a.score);

    return recommendations.slice(0, limit);
  }

  /**
   * Get user signals
   */
  getUserSignals(userId: string): MarketplaceSignal[] {
    return this.signals.get(userId) || [];
  }

  /**
   * Get category affinity
   */
  getCategoryAffinity(userId: string): Record<string, number> {
    return this.categoryAffinities.get(userId) || {};
  }

  /**
   * Get shop affinity
   */
  getShopAffinity(userId: string): Record<string, number> {
    return this.shopAffinities.get(userId) || {};
  }

  /**
   * Get statistics
   */
  getStatistics(userId: string): {
    totalSignals: number;
    signalTypes: Record<string, number>;
    topCategories: Array<{ category: string; score: number }>;
    topShops: Array<{ shopId: string; score: number }>;
  } {
    const signals = this.signals.get(userId) || [];
    const categoryAff = this.categoryAffinities.get(userId) || {};
    const shopAff = this.shopAffinities.get(userId) || {};

    const signalTypes: Record<string, number> = { view: 0, click: 0, wishlist: 0, purchase: 0 };
    for (const signal of signals) {
      signalTypes[signal.signalType]++;
    }

    const topCategories = Object.entries(categoryAff)
      .map(([category, score]) => ({ category, score: Math.round(score) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const topShops = Object.entries(shopAff)
      .map(([shopId, score]) => ({ shopId, score: Math.round(score) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return {
      totalSignals: signals.length,
      signalTypes,
      topCategories,
      topShops,
    };
  }

  /**
   * Clear user data
   */
  clearUserData(userId: string): void {
    this.signals.delete(userId);
    this.categoryAffinities.delete(userId);
    this.shopAffinities.delete(userId);
  }

  /**
   * Get signal weight
   */
  private getSignalWeight(signalType: string): number {
    const weights: Record<string, number> = {
      view: 1,
      click: 2,
      wishlist: 3,
      purchase: 5,
    };
    return weights[signalType] || 1;
  }

  /**
   * Calculate recency score
   */
  private calculateRecencyScore(userId: string, category: string): number {
    const signals = this.signals.get(userId) || [];
    const categorySignals = signals.filter((s) => s.category === category);

    if (categorySignals.length === 0) return 30;

    const latestSignal = categorySignals[categorySignals.length - 1];
    const ageInDays = (Date.now() - latestSignal.timestamp) / (24 * 60 * 60 * 1000);

    if (ageInDays <= 1) return 100;
    if (ageInDays <= 7) return Math.round(100 - (ageInDays - 1) * (50 / 6));
    if (ageInDays <= 30) return Math.round(50 - (ageInDays - 7) * (20 / 23));
    return Math.max(10, Math.round(30 - ageInDays * 0.5));
  }

  /**
   * Calculate similarity score
   */
  private calculateSimilarityScore(userId: string, category: string): number {
    const categoryAff = this.categoryAffinities.get(userId) || {};
    const userCategories = Object.keys(categoryAff);

    if (userCategories.length === 0) return 50;

    // Check if category is similar to user's top categories
    const topCategories = Object.entries(categoryAff)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat]) => cat);

    if (topCategories.includes(category)) return 90;
    if (userCategories.includes(category)) return 70;
    return 40;
  }
}

// Export factory function
export function createMarketplaceRecommendationEngine(): MarketplaceRecommendationEngine {
  return new MarketplaceRecommendationEngine();
}
