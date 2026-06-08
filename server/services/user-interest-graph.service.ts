/**
 * User Interest Graph Service
 *
 * Tracks and manages user interests across all platform domains.
 * Maintains weighted interest profiles for personalization.
 */

export interface InterestSignal {
  userId: string;
  category: string;
  weight: number;
  timestamp: number;
  source: "feed" | "marketplace" | "search" | "pages" | "groups" | "videos" | "arts_culture" | "ask_sonesaye";
  metadata?: Record<string, any>;
}

export interface UserInterestProfile {
  userId: string;
  interests: Map<string, number>;
  lastUpdated: number;
  totalSignals: number;
  engagementScore: number;
}

export interface InterestTrend {
  category: string;
  trend: number; // -1 to 1, negative = declining, positive = growing
  velocity: number; // rate of change
  momentum: number; // strength of trend
}

/**
 * User Interest Graph Service
 */
export class UserInterestGraphService {
  private userGraphs: Map<string, UserInterestProfile> = new Map();
  private signalHistory: Map<string, InterestSignal[]> = new Map();
  private categoryIndex: Map<string, Set<string>> = new Map();

  /**
   * Add interest signal
   */
  addSignal(signal: InterestSignal): void {
    // Get or create user profile
    let profile = this.userGraphs.get(signal.userId);
    if (!profile) {
      profile = {
        userId: signal.userId,
        interests: new Map(),
        lastUpdated: signal.timestamp,
        totalSignals: 0,
        engagementScore: 0,
      };
      this.userGraphs.set(signal.userId, profile);
    }

    // Update interest weight with decay
    const currentWeight = profile.interests.get(signal.category) || 0;
    const decayFactor = this.calculateDecayFactor(profile.lastUpdated, signal.timestamp);
    const decayedWeight = currentWeight * decayFactor;
    const newWeight = Math.min(1.0, decayedWeight + signal.weight);

    profile.interests.set(signal.category, newWeight);
    profile.totalSignals++;
    profile.lastUpdated = signal.timestamp;

    // Update engagement score
    profile.engagementScore = this.calculateEngagementScore(profile);

    // Store signal history
    if (!this.signalHistory.has(signal.userId)) {
      this.signalHistory.set(signal.userId, []);
    }
    this.signalHistory.get(signal.userId)!.push(signal);

    // Update category index
    if (!this.categoryIndex.has(signal.category)) {
      this.categoryIndex.set(signal.category, new Set());
    }
    this.categoryIndex.get(signal.category)!.add(signal.userId);
  }

  /**
   * Get user interest profile
   */
  getUserProfile(userId: string): UserInterestProfile | null {
    return this.userGraphs.get(userId) || null;
  }

  /**
   * Get user interests sorted by weight
   */
  getUserInterests(userId: string, limit: number = 10): Array<{ category: string; weight: number }> {
    const profile = this.userGraphs.get(userId);
    if (!profile) return [];

    const interests: Array<{ category: string; weight: number }> = [];

    for (const [category, weight] of profile.interests) {
      if (weight > 0.1) {
        // Only include significant interests
        interests.push({ category, weight });
      }
    }

    // Sort by weight descending
    interests.sort((a, b) => b.weight - a.weight);

    return interests.slice(0, limit);
  }

  /**
   * Get top interests across all users
   */
  getTopInterests(limit: number = 20): Array<{ category: string; userCount: number; avgWeight: number }> {
    const stats = new Map<string, { count: number; totalWeight: number }>();

    for (const profile of this.userGraphs.values()) {
      for (const [category, weight] of profile.interests) {
        const current = stats.get(category) || { count: 0, totalWeight: 0 };
        current.count++;
        current.totalWeight += weight;
        stats.set(category, current);
      }
    }

    const sorted = Array.from(stats.entries())
      .map(([category, data]) => ({
        category,
        userCount: data.count,
        avgWeight: Math.round((data.totalWeight / data.count) * 100) / 100,
      }))
      .sort((a, b) => b.userCount - a.userCount);

    return sorted.slice(0, limit);
  }

  /**
   * Get interest trends for user
   */
  getInterestTrends(userId: string, timeWindowDays: number = 7): InterestTrend[] {
    const signals = this.signalHistory.get(userId) || [];
    if (signals.length === 0) return [];

    const now = Date.now();
    const cutoff = now - timeWindowDays * 24 * 60 * 60 * 1000;

    // Group signals by category
    const categorySignalsMap = new Map<string, InterestSignal[]>();

    for (const signal of signals) {
      if (signal.timestamp >= cutoff) {
        if (!categorySignalsMap.has(signal.category)) {
          categorySignalsMap.set(signal.category, []);
        }
        categorySignalsMap.get(signal.category)!.push(signal);
      }
    }

    // Calculate trends
    const trends: InterestTrend[] = [];

    for (const [category, categorySignals] of categorySignalsMap) {
      if (categorySignals.length < 2) continue;

      // Sort by timestamp
      categorySignals.sort((a: InterestSignal, b: InterestSignal) => a.timestamp - b.timestamp);

      // Calculate trend
      const firstHalf: InterestSignal[] = categorySignals.slice(0, Math.floor(categorySignals.length / 2));
      const secondHalf: InterestSignal[] = categorySignals.slice(Math.floor(categorySignals.length / 2));

      const firstAvg = firstHalf.reduce((sum: number, s: InterestSignal) => sum + s.weight, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((sum: number, s: InterestSignal) => sum + s.weight, 0) / secondHalf.length;

      const trend = secondAvg > firstAvg ? (secondAvg - firstAvg) / firstAvg : (secondAvg - firstAvg) / firstAvg;
      const velocity = (secondAvg - firstAvg) / (timeWindowDays / 2);
      const momentum = Math.abs(velocity) * categorySignals.length;

      trends.push({
        category,
        trend: Math.max(-1, Math.min(1, trend)),
        velocity,
        momentum,
      });
    }

    // Sort by momentum
    trends.sort((a, b) => b.momentum - a.momentum);

    return trends;
  }

  /**
   * Get similar users based on interests
   */
  getSimilarUsers(userId: string, limit: number = 10): Array<{ userId: string; similarity: number }> {
    const userProfile = this.userGraphs.get(userId);
    if (!userProfile) return [];

    const similarities: Array<{ userId: string; similarity: number }> = [];

    for (const [otherId, otherProfile] of this.userGraphs) {
      if (otherId === userId) continue;

      const similarity = this.calculateInterestSimilarity(userProfile, otherProfile);
      if (similarity > 0.3) {
        similarities.push({ userId: otherId, similarity });
      }
    }

    // Sort by similarity
    similarities.sort((a, b) => b.similarity - a.similarity);

    return similarities.slice(0, limit);
  }

  /**
   * Get users interested in category
   */
  getUsersByCategory(category: string, limit: number = 10): Array<{ userId: string; weight: number }> {
    const userIds = this.categoryIndex.get(category) || new Set();
    const users: Array<{ userId: string; weight: number }> = [];

    for (const userId of userIds) {
      const profile = this.userGraphs.get(userId);
      if (profile) {
        const weight = profile.interests.get(category) || 0;
        if (weight > 0.1) {
          users.push({ userId, weight });
        }
      }
    }

    // Sort by weight
    users.sort((a, b) => b.weight - a.weight);

    return users.slice(0, limit);
  }

  /**
   * Reset user interests
   */
  resetUserInterests(userId: string): void {
    this.userGraphs.delete(userId);
    this.signalHistory.delete(userId);

    // Remove from category index
    for (const userSet of this.categoryIndex.values()) {
      userSet.delete(userId);
    }
  }

  /**
   * Export user profile
   */
  exportUserProfile(userId: string): Record<string, any> | null {
    const profile = this.userGraphs.get(userId);
    if (!profile) return null;

    const interests: Record<string, number> = {};
    for (const [category, weight] of profile.interests) {
      interests[category] = weight;
    }

    return {
      userId,
      interests,
      totalSignals: profile.totalSignals,
      engagementScore: profile.engagementScore,
      lastUpdated: new Date(profile.lastUpdated).toISOString(),
    };
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalUsers: number;
    totalSignals: number;
    totalCategories: number;
    avgInterestsPerUser: number;
    avgEngagementScore: number;
  } {
    let totalSignals = 0;
    let totalEngagement = 0;

    for (const profile of this.userGraphs.values()) {
      totalSignals += profile.totalSignals;
      totalEngagement += profile.engagementScore;
    }

    const avgInterestsPerUser =
      this.userGraphs.size > 0
        ? Array.from(this.userGraphs.values()).reduce((sum, p) => sum + p.interests.size, 0) / this.userGraphs.size
        : 0;

    return {
      totalUsers: this.userGraphs.size,
      totalSignals,
      totalCategories: this.categoryIndex.size,
      avgInterestsPerUser: Math.round(avgInterestsPerUser * 100) / 100,
      avgEngagementScore: Math.round((totalEngagement / Math.max(this.userGraphs.size, 1)) * 100) / 100,
    };
  }

  /**
   * Calculate decay factor for interest weight
   */
  private calculateDecayFactor(lastUpdate: number, currentTime: number): number {
    const daysSinceUpdate = (currentTime - lastUpdate) / (24 * 60 * 60 * 1000);
    const decayRate = 0.95; // 5% decay per day
    return Math.pow(decayRate, daysSinceUpdate);
  }

  /**
   * Calculate engagement score
   */
  private calculateEngagementScore(profile: UserInterestProfile): number {
    let score = 0;

    // Score based on number of interests
    score += Math.min(profile.interests.size * 5, 30);

    // Score based on interest diversity
    const weights = Array.from(profile.interests.values());
    const avgWeight = weights.reduce((a, b) => a + b, 0) / Math.max(weights.length, 1);
    const diversity = 1 - Math.abs(avgWeight - 0.5) * 2; // 0 to 1
    score += diversity * 20;

    // Score based on total signals
    score += Math.min(profile.totalSignals * 0.5, 50);

    return Math.round(Math.min(score, 100));
  }

  /**
   * Calculate interest similarity between two profiles
   */
  private calculateInterestSimilarity(profile1: UserInterestProfile, profile2: UserInterestProfile): number {
    const interests1 = new Set(profile1.interests.keys());
    const interests2 = new Set(profile2.interests.keys());

    const intersection = new Set([...interests1].filter((x) => interests2.has(x)));
    const union = new Set([...interests1, ...interests2]);

    if (union.size === 0) return 0;

    // Jaccard similarity
    let similarity = intersection.size / union.size;

    // Weight by interest strength
    for (const interest of intersection) {
      const weight1 = profile1.interests.get(interest) || 0;
      const weight2 = profile2.interests.get(interest) || 0;
      const weightedSimilarity = Math.min(weight1, weight2);
      similarity += weightedSimilarity * 0.1;
    }

    return Math.min(similarity, 1.0);
  }

  /**
   * Clear all data
   */
  clearAll(): void {
    this.userGraphs.clear();
    this.signalHistory.clear();
    this.categoryIndex.clear();
  }
}

// Export factory function
export function createUserInterestGraphService(): UserInterestGraphService {
  return new UserInterestGraphService();
}
