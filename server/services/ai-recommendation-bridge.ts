/**
 * AI Recommendation Bridge
 * Allows AI to recommend products, creators, pages, groups, and content
 */

export interface ProductRecommendation {
  productId: string;
  name: string;
  price: number;
  rating: number;
  relevanceScore: number;
  reason: string;
}

export interface CreatorRecommendation {
  creatorId: string;
  username: string;
  displayName: string;
  followerCount: number;
  relevanceScore: number;
  reason: string;
}

export interface PageRecommendation {
  pageId: string;
  name: string;
  followerCount: number;
  category: string;
  relevanceScore: number;
  reason: string;
}

export interface GroupRecommendation {
  groupId: string;
  name: string;
  memberCount: number;
  category: string;
  relevanceScore: number;
  reason: string;
}

export interface ContentRecommendation {
  contentId: string;
  type: 'post' | 'reel' | 'article';
  title: string;
  author: string;
  engagementScore: number;
  relevanceScore: number;
  reason: string;
}

export interface RecommendationStats {
  productRecommendations: number;
  creatorRecommendations: number;
  pageRecommendations: number;
  groupRecommendations: number;
  contentRecommendations: number;
  totalRecommendations: number;
  averageRelevanceScore: number;
  timestamp: number;
}

export class AIRecommendationBridge {
  private recommendationHistory: Map<string, any[]> = new Map();
  private stats: RecommendationStats = {
    productRecommendations: 0,
    creatorRecommendations: 0,
    pageRecommendations: 0,
    groupRecommendations: 0,
    contentRecommendations: 0,
    totalRecommendations: 0,
    averageRelevanceScore: 0,
    timestamp: Date.now(),
  };
  private userPreferences: Map<string, Record<string, any>> = new Map();
  private recommendationIdCounter: number = 0;

  /**
   * Recommend products based on user preferences
   */
  recommendProducts(
    userId: string,
    preferences: Record<string, any>,
    limit: number = 5
  ): ProductRecommendation[] {
    const recommendations: ProductRecommendation[] = [];

    // Mock product data
    const mockProducts = [
      {
        productId: 'prod-1',
        name: 'Premium Laptop',
        price: 1200,
        rating: 4.8,
        relevanceScore: 0.9,
        reason: 'Based on your tech interest',
      },
      {
        productId: 'prod-2',
        name: 'Wireless Headphones',
        price: 150,
        rating: 4.6,
        relevanceScore: 0.85,
        reason: 'Popular in your category',
      },
      {
        productId: 'prod-3',
        name: 'Smart Watch',
        price: 300,
        rating: 4.7,
        relevanceScore: 0.88,
        reason: 'Trending in your region',
      },
      {
        productId: 'prod-4',
        name: 'USB-C Cable',
        price: 20,
        rating: 4.5,
        relevanceScore: 0.75,
        reason: 'Complements your devices',
      },
      {
        productId: 'prod-5',
        name: 'Phone Case',
        price: 30,
        rating: 4.4,
        relevanceScore: 0.8,
        reason: 'Recommended for protection',
      },
    ];

    // Sort by relevance and limit
    const sorted = mockProducts.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, limit);

    recommendations.push(...sorted);

    // Record recommendations
    this.recordRecommendations(userId, 'product', recommendations);

    return recommendations;
  }

  /**
   * Recommend creators based on user interests
   */
  recommendCreators(
    userId: string,
    interests: string[],
    limit: number = 5
  ): CreatorRecommendation[] {
    const recommendations: CreatorRecommendation[] = [];

    // Mock creator data
    const mockCreators = [
      {
        creatorId: 'creator-1',
        username: 'tech_guru',
        displayName: 'Tech Guru',
        followerCount: 50000,
        relevanceScore: 0.92,
        reason: 'Expert in technology',
      },
      {
        creatorId: 'creator-2',
        username: 'lifestyle_pro',
        displayName: 'Lifestyle Pro',
        followerCount: 30000,
        relevanceScore: 0.85,
        reason: 'Popular lifestyle content',
      },
      {
        creatorId: 'creator-3',
        username: 'travel_buddy',
        displayName: 'Travel Buddy',
        followerCount: 40000,
        relevanceScore: 0.88,
        reason: 'Great travel recommendations',
      },
      {
        creatorId: 'creator-4',
        username: 'food_lover',
        displayName: 'Food Lover',
        followerCount: 35000,
        relevanceScore: 0.82,
        reason: 'Amazing food content',
      },
      {
        creatorId: 'creator-5',
        username: 'fitness_coach',
        displayName: 'Fitness Coach',
        followerCount: 25000,
        relevanceScore: 0.8,
        reason: 'Professional fitness guidance',
      },
    ];

    // Sort by relevance and limit
    const sorted = mockCreators.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, limit);

    recommendations.push(...sorted);

    // Record recommendations
    this.recordRecommendations(userId, 'creator', recommendations);

    return recommendations;
  }

  /**
   * Recommend pages based on user interests
   */
  recommendPages(
    userId: string,
    category: string,
    limit: number = 5
  ): PageRecommendation[] {
    const recommendations: PageRecommendation[] = [];

    // Mock page data
    const mockPages = [
      {
        pageId: 'page-1',
        name: 'Tech News Daily',
        followerCount: 100000,
        category: 'technology',
        relevanceScore: 0.9,
        reason: 'Latest tech updates',
      },
      {
        pageId: 'page-2',
        name: 'Business Insights',
        followerCount: 80000,
        category: 'business',
        relevanceScore: 0.85,
        reason: 'Business trends and tips',
      },
      {
        pageId: 'page-3',
        name: 'Health & Wellness',
        followerCount: 60000,
        category: 'health',
        relevanceScore: 0.88,
        reason: 'Health and wellness tips',
      },
      {
        pageId: 'page-4',
        name: 'Entertainment Hub',
        followerCount: 120000,
        category: 'entertainment',
        relevanceScore: 0.82,
        reason: 'Entertainment news',
      },
      {
        pageId: 'page-5',
        name: 'Education Plus',
        followerCount: 70000,
        category: 'education',
        relevanceScore: 0.87,
        reason: 'Educational content',
      },
    ];

    // Filter by category if provided
    let filtered = mockPages;
    if (category) {
      filtered = mockPages.filter((p) => p.category === category);
    }

    // Sort by relevance and limit
    const sorted = filtered.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, limit);

    recommendations.push(...sorted);

    // Record recommendations
    this.recordRecommendations(userId, 'page', recommendations);

    return recommendations;
  }

  /**
   * Recommend groups based on user interests
   */
  recommendGroups(
    userId: string,
    interests: string[],
    limit: number = 5
  ): GroupRecommendation[] {
    const recommendations: GroupRecommendation[] = [];

    // Mock group data
    const mockGroups = [
      {
        groupId: 'group-1',
        name: 'Tech Enthusiasts',
        memberCount: 50000,
        category: 'technology',
        relevanceScore: 0.91,
        reason: 'Active tech community',
      },
      {
        groupId: 'group-2',
        name: 'Entrepreneurs Network',
        memberCount: 30000,
        category: 'business',
        relevanceScore: 0.86,
        reason: 'Business networking',
      },
      {
        groupId: 'group-3',
        name: 'Fitness Buddies',
        memberCount: 40000,
        category: 'health',
        relevanceScore: 0.89,
        reason: 'Fitness community',
      },
      {
        groupId: 'group-4',
        name: 'Foodies United',
        memberCount: 35000,
        category: 'food',
        relevanceScore: 0.84,
        reason: 'Food lovers community',
      },
      {
        groupId: 'group-5',
        name: 'Travel Adventurers',
        memberCount: 45000,
        category: 'travel',
        relevanceScore: 0.88,
        reason: 'Travel community',
      },
    ];

    // Sort by relevance and limit
    const sorted = mockGroups.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, limit);

    recommendations.push(...sorted);

    // Record recommendations
    this.recordRecommendations(userId, 'group', recommendations);

    return recommendations;
  }

  /**
   * Recommend content based on user interests
   */
  recommendContent(
    userId: string,
    contentType: 'post' | 'reel' | 'article' | 'all' = 'all',
    limit: number = 10
  ): ContentRecommendation[] {
    const recommendations: ContentRecommendation[] = [];

    // Mock content data
    const mockContent = [
      {
        contentId: 'content-1',
        type: 'post' as const,
        title: 'Latest AI Breakthroughs',
        author: 'Tech Expert',
        engagementScore: 0.95,
        relevanceScore: 0.92,
        reason: 'Trending in your interests',
      },
      {
        contentId: 'content-2',
        type: 'reel' as const,
        title: 'Quick Fitness Tips',
        author: 'Fitness Coach',
        engagementScore: 0.88,
        relevanceScore: 0.85,
        reason: 'Popular fitness content',
      },
      {
        contentId: 'content-3',
        type: 'article' as const,
        title: 'Business Growth Strategies',
        author: 'Business Analyst',
        engagementScore: 0.90,
        relevanceScore: 0.87,
        reason: 'Relevant to your interests',
      },
      {
        contentId: 'content-4',
        type: 'post' as const,
        title: 'Travel Destination Guide',
        author: 'Travel Blogger',
        engagementScore: 0.85,
        relevanceScore: 0.83,
        reason: 'Popular travel content',
      },
      {
        contentId: 'content-5',
        type: 'reel' as const,
        title: 'Cooking Tutorial',
        author: 'Chef Master',
        engagementScore: 0.82,
        relevanceScore: 0.80,
        reason: 'Trending cooking content',
      },
    ];

    // Filter by type if specified
    let filtered = mockContent;
    if (contentType !== 'all') {
      filtered = mockContent.filter((c) => c.type === contentType);
    }

    // Sort by relevance and limit
    const sorted = filtered.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, limit);

    recommendations.push(...sorted);

    // Record recommendations
    this.recordRecommendations(userId, 'content', recommendations);

    return recommendations;
  }

  /**
   * Record recommendations
   */
  private recordRecommendations(userId: string, type: string, recommendations: any[]): void {
    const history = this.recommendationHistory.get(userId) || [];

    for (const rec of recommendations) {
      history.push({
        id: `rec-${++this.recommendationIdCounter}`,
        type,
        recommendation: rec,
        timestamp: Date.now(),
      });
    }

    // Keep only last 1000 recommendations per user
    if (history.length > 1000) {
      history.splice(0, history.length - 1000);
    }

    this.recommendationHistory.set(userId, history);

    // Update stats
    this.updateStats(type, recommendations);
  }

  /**
   * Update statistics
   */
  private updateStats(type: string, recommendations: any[]): void {
    const count = recommendations.length;

    if (type === 'product') {
      this.stats.productRecommendations += count;
    } else if (type === 'creator') {
      this.stats.creatorRecommendations += count;
    } else if (type === 'page') {
      this.stats.pageRecommendations += count;
    } else if (type === 'group') {
      this.stats.groupRecommendations += count;
    } else if (type === 'content') {
      this.stats.contentRecommendations += count;
    }

    this.stats.totalRecommendations += count;

    // Calculate average relevance score
    const totalScore = recommendations.reduce((sum, r) => sum + (r.relevanceScore || 0), 0);
    const avgScore = count > 0 ? totalScore / count : 0;

    if (this.stats.totalRecommendations > 0) {
      this.stats.averageRelevanceScore =
        (this.stats.averageRelevanceScore * (this.stats.totalRecommendations - count) + totalScore) /
        this.stats.totalRecommendations;
    }

    this.stats.timestamp = Date.now();
  }

  /**
   * Get recommendation statistics
   */
  getRecommendationStats(): RecommendationStats {
    return { ...this.stats };
  }

  /**
   * Get recommendation history for user
   */
  getRecommendationHistory(userId: string, limit: number = 50): any[] {
    const history = this.recommendationHistory.get(userId) || [];
    return history.slice(-limit);
  }

  /**
   * Store user preferences
   */
  storeUserPreferences(userId: string, preferences: Record<string, any>): void {
    this.userPreferences.set(userId, preferences);
  }

  /**
   * Get user preferences
   */
  getUserPreferences(userId: string): Record<string, any> {
    return this.userPreferences.get(userId) || {};
  }

  /**
   * Reset all recommendations
   */
  reset(): void {
    this.recommendationHistory.clear();
    this.userPreferences.clear();
    this.recommendationIdCounter = 0;
    this.stats = {
      productRecommendations: 0,
      creatorRecommendations: 0,
      pageRecommendations: 0,
      groupRecommendations: 0,
      contentRecommendations: 0,
      totalRecommendations: 0,
      averageRelevanceScore: 0,
      timestamp: Date.now(),
    };
  }
}
