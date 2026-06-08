/**
 * Arts & Culture Analytics Service
 *
 * Tracks and analyzes:
 * - Search volume
 * - Discovery volume
 * - Recommendation clicks
 * - Creator profile views
 * - Category popularity
 * - Engagement rates
 * - Retention metrics
 */

export interface AnalyticsEvent {
  type: "search" | "discovery" | "recommendation_click" | "profile_view" | "engagement" | "retention";
  category: string;
  creatorId?: string;
  contentId?: string;
  timestamp: number;
  metadata?: Record<string, any>;
}

export interface AnalyticsDashboard {
  topArtists: Array<{ id: string; name: string; views: number; engagement: number }>;
  topCategories: Array<{ category: string; volume: number; engagement: number }>;
  fastestGrowingCreators: Array<{ id: string; name: string; growthRate: number }>;
  trendingContent: Array<{ id: string; title: string; type: string; momentum: number }>;
  searchVolume: number;
  discoveryVolume: number;
  recommendationClickRate: number;
  engagementRate: number;
}

/**
 * Arts & Culture Analytics Service
 */
export class ArtsCultureAnalyticsService {
  private events: AnalyticsEvent[] = [];
  private creatorStats: Map<string, { views: number; engagement: number; lastSeen: number }> = new Map();
  private categoryStats: Map<string, { volume: number; engagement: number }> = new Map();
  private contentStats: Map<string, { views: number; clicks: number; momentum: number }> = new Map();

  /**
   * Track event
   */
  trackEvent(event: AnalyticsEvent): void {
    this.events.push(event);

    // Update creator stats
    if (event.creatorId) {
      const current = this.creatorStats.get(event.creatorId) || { views: 0, engagement: 0, lastSeen: 0 };

      if (event.type === "profile_view") {
        current.views++;
      } else if (event.type === "engagement") {
        current.engagement++;
      }

      current.lastSeen = event.timestamp;
      this.creatorStats.set(event.creatorId, current);
    }

    // Update category stats
    if (event.category) {
      const current = this.categoryStats.get(event.category) || { volume: 0, engagement: 0 };

      if (event.type === "search" || event.type === "discovery") {
        current.volume++;
      } else if (event.type === "engagement") {
        current.engagement++;
      }

      this.categoryStats.set(event.category, current);
    }

    // Update content stats
    if (event.contentId) {
      const current = this.contentStats.get(event.contentId) || { views: 0, clicks: 0, momentum: 0 };

      if (event.type === "discovery") {
        current.views++;
      } else if (event.type === "recommendation_click") {
        current.clicks++;
      }

      current.momentum = current.clicks / Math.max(current.views, 1);
      this.contentStats.set(event.contentId, current);
    }
  }

  /**
   * Get dashboard metrics
   */
  getDashboard(): AnalyticsDashboard {
    const topArtists = this.getTopArtists(10);
    const topCategories = this.getTopCategories(10);
    const fastestGrowingCreators = this.getFastestGrowingCreators(10);
    const trendingContent = this.getTrendingContent(10);

    const searchVolume = this.events.filter((e) => e.type === "search").length;
    const discoveryVolume = this.events.filter((e) => e.type === "discovery").length;
    const recommendationClicks = this.events.filter((e) => e.type === "recommendation_click").length;
    const totalRecommendations = this.events.filter((e) => e.type === "discovery").length;
    const recommendationClickRate = totalRecommendations > 0 ? (recommendationClicks / totalRecommendations) * 100 : 0;

    const engagementEvents = this.events.filter((e) => e.type === "engagement").length;
    const totalEvents = this.events.length;
    const engagementRate = totalEvents > 0 ? (engagementEvents / totalEvents) * 100 : 0;

    return {
      topArtists,
      topCategories,
      fastestGrowingCreators,
      trendingContent,
      searchVolume,
      discoveryVolume,
      recommendationClickRate: Math.round(recommendationClickRate),
      engagementRate: Math.round(engagementRate),
    };
  }

  /**
   * Get top artists
   */
  private getTopArtists(limit: number = 10): Array<{ id: string; name: string; views: number; engagement: number }> {
    const artists: Array<{ id: string; name: string; views: number; engagement: number }> = [];

    for (const [creatorId, stats] of this.creatorStats) {
      artists.push({
        id: creatorId,
        name: `Creator ${creatorId}`,
        views: stats.views,
        engagement: stats.engagement,
      });
    }

    // Sort by views
    artists.sort((a, b) => b.views - a.views);

    return artists.slice(0, limit);
  }

  /**
   * Get top categories
   */
  private getTopCategories(limit: number = 10): Array<{ category: string; volume: number; engagement: number }> {
    const categories: Array<{ category: string; volume: number; engagement: number }> = [];

    for (const [category, stats] of this.categoryStats) {
      categories.push({
        category,
        volume: stats.volume,
        engagement: stats.engagement,
      });
    }

    // Sort by volume
    categories.sort((a, b) => b.volume - a.volume);

    return categories.slice(0, limit);
  }

  /**
   * Get fastest growing creators
   */
  private getFastestGrowingCreators(limit: number = 10): Array<{ id: string; name: string; growthRate: number }> {
    const creators: Array<{ id: string; name: string; growthRate: number }> = [];

    // Calculate growth rate (engagement / views)
    for (const [creatorId, stats] of this.creatorStats) {
      const growthRate = stats.views > 0 ? stats.engagement / stats.views : 0;

      creators.push({
        id: creatorId,
        name: `Creator ${creatorId}`,
        growthRate: Math.round(growthRate * 100),
      });
    }

    // Sort by growth rate
    creators.sort((a, b) => b.growthRate - a.growthRate);

    return creators.slice(0, limit);
  }

  /**
   * Get trending content
   */
  private getTrendingContent(limit: number = 10): Array<{ id: string; title: string; type: string; momentum: number }> {
    const trending: Array<{ id: string; title: string; type: string; momentum: number }> = [];

    for (const [contentId, stats] of this.contentStats) {
      trending.push({
        id: contentId,
        title: `Content ${contentId}`,
        type: "content",
        momentum: Math.round(stats.momentum * 100),
      });
    }

    // Sort by momentum
    trending.sort((a, b) => b.momentum - a.momentum);

    return trending.slice(0, limit);
  }

  /**
   * Get search trends
   */
  getSearchTrends(limit: number = 10): Array<{ query: string; volume: number }> {
    const trends = new Map<string, number>();

    for (const event of this.events) {
      if (event.type === "search" && event.metadata?.query) {
        const query = event.metadata.query;
        trends.set(query, (trends.get(query) || 0) + 1);
      }
    }

    const sorted = Array.from(trends.entries()).sort((a, b) => b[1] - a[1]);

    return sorted.slice(0, limit).map(([query, volume]) => ({ query, volume }));
  }

  /**
   * Get category trends
   */
  getCategoryTrends(limit: number = 10): Array<{ category: string; trend: number }> {
    const trends: Array<{ category: string; trend: number }> = [];

    for (const [category, stats] of this.categoryStats) {
      trends.push({
        category,
        trend: Math.round((stats.engagement / Math.max(stats.volume, 1)) * 100),
      });
    }

    // Sort by trend
    trends.sort((a, b) => b.trend - a.trend);

    return trends.slice(0, limit);
  }

  /**
   * Get creator insights
   */
  getCreatorInsights(creatorId: string): {
    views: number;
    engagement: number;
    engagementRate: number;
    lastActive: number;
  } | null {
    const stats = this.creatorStats.get(creatorId);
    if (!stats) return null;

    return {
      views: stats.views,
      engagement: stats.engagement,
      engagementRate: Math.round((stats.engagement / Math.max(stats.views, 1)) * 100),
      lastActive: stats.lastSeen,
    };
  }

  /**
   * Get overall statistics
   */
  getOverallStats(): {
    totalEvents: number;
    totalSearches: number;
    totalDiscoveries: number;
    totalRecommendationClicks: number;
    totalProfileViews: number;
    totalEngagements: number;
    averageEngagementRate: number;
  } {
    const stats = {
      totalEvents: this.events.length,
      totalSearches: 0,
      totalDiscoveries: 0,
      totalRecommendationClicks: 0,
      totalProfileViews: 0,
      totalEngagements: 0,
      averageEngagementRate: 0,
    };

    for (const event of this.events) {
      switch (event.type) {
        case "search":
          stats.totalSearches++;
          break;
        case "discovery":
          stats.totalDiscoveries++;
          break;
        case "recommendation_click":
          stats.totalRecommendationClicks++;
          break;
        case "profile_view":
          stats.totalProfileViews++;
          break;
        case "engagement":
          stats.totalEngagements++;
          break;
      }
    }

    if (stats.totalEvents > 0) {
      stats.averageEngagementRate = Math.round((stats.totalEngagements / stats.totalEvents) * 100);
    }

    return stats;
  }

  /**
   * Get time-based analytics
   */
  getTimeBasedAnalytics(startTime: number, endTime: number): {
    period: string;
    searchVolume: number;
    discoveryVolume: number;
    engagementRate: number;
  } {
    const periodEvents = this.events.filter((e) => e.timestamp >= startTime && e.timestamp <= endTime);

    const searchVolume = periodEvents.filter((e) => e.type === "search").length;
    const discoveryVolume = periodEvents.filter((e) => e.type === "discovery").length;
    const engagementEvents = periodEvents.filter((e) => e.type === "engagement").length;
    const engagementRate = periodEvents.length > 0 ? (engagementEvents / periodEvents.length) * 100 : 0;

    return {
      period: `${new Date(startTime).toISOString()} - ${new Date(endTime).toISOString()}`,
      searchVolume,
      discoveryVolume,
      engagementRate: Math.round(engagementRate),
    };
  }

  /**
   * Clear analytics
   */
  clearAnalytics(): void {
    this.events = [];
    this.creatorStats.clear();
    this.categoryStats.clear();
    this.contentStats.clear();
  }

  /**
   * Export events
   */
  exportEvents(): AnalyticsEvent[] {
    return [...this.events];
  }
}

// Export factory function
export function createArtsCultureAnalyticsService(): ArtsCultureAnalyticsService {
  return new ArtsCultureAnalyticsService();
}
