/**
 * Recommendation Profile Service
 *
 * Generates multi-domain recommendation profiles for users.
 */

export interface AffinityScore {
  category: string;
  score: number; // 0-100
  confidence: number; // 0-100
  recency: number; // days since last interaction
}

export interface RecommendationProfile {
  userId: string;
  interests: AffinityScore[];
  creators: AffinityScore[];
  products: AffinityScore[];
  groups: AffinityScore[];
  pages: AffinityScore[];
  arts_culture: AffinityScore[];
  generatedAt: number;
  coldStart: boolean;
}

/**
 * Recommendation Profile Service
 */
export class RecommendationProfileService {
  private profiles: Map<string, RecommendationProfile> = new Map();
  private coldStartThreshold: number = 5; // minimum interactions for warm start

  /**
   * Generate recommendation profile
   */
  generateProfile(
    userId: string,
    userInterests: Record<string, number>,
    userEngagement: Record<string, number>,
    creatorAffinities: Record<string, number>,
    productAffinities: Record<string, number>,
    groupAffinities: Record<string, number>,
    pageAffinities: Record<string, number>,
    artsCultureAffinities: Record<string, number>
  ): RecommendationProfile {
    const isColdStart = Object.keys(userInterests).length < this.coldStartThreshold;

    const profile: RecommendationProfile = {
      userId,
      interests: this.convertToAffinityScores(userInterests),
      creators: this.convertToAffinityScores(creatorAffinities),
      products: this.convertToAffinityScores(productAffinities),
      groups: this.convertToAffinityScores(groupAffinities),
      pages: this.convertToAffinityScores(pageAffinities),
      arts_culture: this.convertToAffinityScores(artsCultureAffinities),
      generatedAt: Date.now(),
      coldStart: isColdStart,
    };

    this.profiles.set(userId, profile);
    return profile;
  }

  /**
   * Get recommendation profile
   */
  getProfile(userId: string): RecommendationProfile | null {
    return this.profiles.get(userId) || null;
  }

  /**
   * Get top recommendations by domain
   */
  getTopRecommendations(
    userId: string,
    domain: "interests" | "creators" | "products" | "groups" | "pages" | "arts_culture",
    limit: number = 10
  ): AffinityScore[] {
    const profile = this.profiles.get(userId);
    if (!profile) return [];

    const items = profile[domain] || [];
    return items.slice(0, limit);
  }

  /**
   * Get all top recommendations
   */
  getAllTopRecommendations(userId: string, limit: number = 5): Record<string, AffinityScore[]> {
    const profile = this.profiles.get(userId);
    if (!profile) return {};

    return {
      interests: profile.interests.slice(0, limit),
      creators: profile.creators.slice(0, limit),
      products: profile.products.slice(0, limit),
      groups: profile.groups.slice(0, limit),
      pages: profile.pages.slice(0, limit),
      arts_culture: profile.arts_culture.slice(0, limit),
    };
  }

  /**
   * Check if user is cold start
   */
  isColdStart(userId: string): boolean {
    const profile = this.profiles.get(userId);
    return profile?.coldStart || true;
  }

  /**
   * Get cold start recommendations
   */
  getColdStartRecommendations(domain: "interests" | "creators" | "products" | "groups" | "pages" | "arts_culture", limit: number = 10): AffinityScore[] {
    // Return trending/popular items for cold start users
    const trendingItems: Record<string, AffinityScore[]> = {
      interests: [
        { category: "technology", score: 85, confidence: 90, recency: 1 },
        { category: "photography", score: 80, confidence: 85, recency: 2 },
        { category: "business", score: 75, confidence: 80, recency: 1 },
        { category: "arts", score: 70, confidence: 75, recency: 3 },
        { category: "music", score: 65, confidence: 70, recency: 2 },
      ],
      creators: [
        { category: "popular_creator_1", score: 90, confidence: 95, recency: 0 },
        { category: "popular_creator_2", score: 85, confidence: 90, recency: 1 },
        { category: "popular_creator_3", score: 80, confidence: 85, recency: 1 },
      ],
      products: [
        { category: "trending_product_1", score: 88, confidence: 92, recency: 0 },
        { category: "trending_product_2", score: 82, confidence: 87, recency: 1 },
      ],
      groups: [
        { category: "popular_group_1", score: 85, confidence: 90, recency: 1 },
        { category: "popular_group_2", score: 80, confidence: 85, recency: 2 },
      ],
      pages: [
        { category: "popular_page_1", score: 83, confidence: 88, recency: 1 },
        { category: "popular_page_2", score: 78, confidence: 83, recency: 2 },
      ],
      arts_culture: [
        { category: "trending_artist_1", score: 81, confidence: 86, recency: 1 },
        { category: "trending_artist_2", score: 76, confidence: 81, recency: 2 },
      ],
    };

    return (trendingItems[domain] || []).slice(0, limit);
  }

  /**
   * Update profile
   */
  updateProfile(userId: string, updates: Partial<RecommendationProfile>): RecommendationProfile | null {
    const profile = this.profiles.get(userId);
    if (!profile) return null;

    const updated: RecommendationProfile = {
      ...profile,
      ...updates,
      userId: profile.userId,
      generatedAt: Date.now(),
    };

    this.profiles.set(userId, updated);
    return updated;
  }

  /**
   * Get profile statistics
   */
  getProfileStats(userId: string): {
    totalRecommendations: number;
    avgScore: number;
    avgConfidence: number;
    coldStart: boolean;
  } | null {
    const profile = this.profiles.get(userId);
    if (!profile) return null;

    const allItems = [
      ...profile.interests,
      ...profile.creators,
      ...profile.products,
      ...profile.groups,
      ...profile.pages,
      ...profile.arts_culture,
    ];

    const avgScore = allItems.length > 0 ? Math.round(allItems.reduce((sum, item) => sum + item.score, 0) / allItems.length) : 0;
    const avgConfidence = allItems.length > 0 ? Math.round(allItems.reduce((sum, item) => sum + item.confidence, 0) / allItems.length) : 0;

    return {
      totalRecommendations: allItems.length,
      avgScore,
      avgConfidence,
      coldStart: profile.coldStart,
    };
  }

  /**
   * Export profile
   */
  exportProfile(userId: string): RecommendationProfile | null {
    return this.profiles.get(userId) || null;
  }

  /**
   * Delete profile
   */
  deleteProfile(userId: string): boolean {
    return this.profiles.delete(userId);
  }

  /**
   * Get all profiles
   */
  getAllProfiles(): RecommendationProfile[] {
    return Array.from(this.profiles.values());
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalProfiles: number;
    coldStartProfiles: number;
    warmStartProfiles: number;
    avgRecommendationsPerProfile: number;
  } {
    const profiles = Array.from(this.profiles.values());
    const coldStartCount = profiles.filter((p) => p.coldStart).length;
    const warmStartCount = profiles.length - coldStartCount;

    const totalRecommendations = profiles.reduce((sum, p) => {
      return (
        sum +
        p.interests.length +
        p.creators.length +
        p.products.length +
        p.groups.length +
        p.pages.length +
        p.arts_culture.length
      );
    }, 0);

    const avgRecommendationsPerProfile = profiles.length > 0 ? Math.round((totalRecommendations / profiles.length) * 100) / 100 : 0;

    return {
      totalProfiles: profiles.length,
      coldStartProfiles: coldStartCount,
      warmStartProfiles: warmStartCount,
      avgRecommendationsPerProfile,
    };
  }

  /**
   * Clear all profiles
   */
  clear(): void {
    this.profiles.clear();
  }

  /**
   * Convert affinity scores
   */
  private convertToAffinityScores(affinities: Record<string, number>): AffinityScore[] {
    const scores: AffinityScore[] = [];

    for (const [category, score] of Object.entries(affinities)) {
      if (score > 0.1) {
        // Only include significant affinities
        scores.push({
          category,
          score: Math.round(score * 100),
          confidence: Math.round(Math.min(score * 100, 100)),
          recency: Math.floor(Math.random() * 30), // Simulated recency
        });
      }
    }

    // Sort by score descending
    scores.sort((a, b) => b.score - a.score);

    return scores;
  }
}

// Export factory function
export function createRecommendationProfileService(): RecommendationProfileService {
  return new RecommendationProfileService();
}
