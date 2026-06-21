/**
 * Search Feature Flags
 * 
 * Manages feature flags for search functionality
 * Allows gradual rollout and A/B testing of features
 * Part of Phase 4B Database Persistence Implementation
 */

export interface FeatureFlags {
  // Database persistence
  useDatabasePersistence: boolean; // Use database for search history/indexes
  fallbackOnDatabaseError: boolean; // Fallback to in-memory when DB fails
  
  // Caching
  enableSearchCache: boolean; // Enable query result caching
  cacheExpirySecs: number; // Cache expiry time in seconds
  
  // Ranking
  enableAdvancedRanking: boolean; // Use advanced ranking algorithm
  rankingWeights: {
    relevance: number;
    recency: number;
    popularity: number;
    quality: number;
  };
  
  // Indexing
  enableAutoIndexing: boolean; // Automatically index new content
  indexingBatchSize: number; // Batch size for indexing
  indexingDelayMs: number; // Delay before indexing (ms)
  
  // Analytics
  enableSearchAnalytics: boolean; // Track search analytics
  analyticsFlushIntervalMs: number; // Flush analytics interval (ms)
  
  // Trending
  enableTrendingQueries: boolean; // Track and compute trending queries
  trendingWindowsHours: number[]; // Time windows for trending (hours)
}

class FeatureFlagsService {
  private flags: FeatureFlags = {
    // Database persistence - ENABLED by default
    useDatabasePersistence: true,
    fallbackOnDatabaseError: true,
    
    // Caching - ENABLED
    enableSearchCache: true,
    cacheExpirySecs: 600, // 10 minutes
    
    // Ranking - ENABLED
    enableAdvancedRanking: true,
    rankingWeights: {
      relevance: 0.4,
      recency: 0.2,
      popularity: 0.25,
      quality: 0.15,
    },
    
    // Indexing - ENABLED
    enableAutoIndexing: true,
    indexingBatchSize: 100,
    indexingDelayMs: 1000,
    
    // Analytics - ENABLED
    enableSearchAnalytics: true,
    analyticsFlushIntervalMs: 60000, // 1 minute
    
    // Trending - ENABLED
    enableTrendingQueries: true,
    trendingWindowsHours: [1, 24, 7 * 24, 30 * 24], // 1h, 24h, 7d, 30d
  };

  /**
   * Get all feature flags
   */
  getAll(): FeatureFlags {
    return { ...this.flags };
  }

  /**
   * Get a specific feature flag
   */
  get<K extends keyof FeatureFlags>(key: K): FeatureFlags[K] {
    return this.flags[key];
  }

  /**
   * Set a feature flag
   */
  set<K extends keyof FeatureFlags>(key: K, value: FeatureFlags[K]): void {
    this.flags[key] = value;
    console.log(`[FeatureFlags] Set ${key} = ${JSON.stringify(value)}`);
  }

  /**
   * Update multiple flags
   */
  update(updates: Partial<FeatureFlags>): void {
    this.flags = { ...this.flags, ...updates };
    console.log(`[FeatureFlags] Updated flags:`, updates);
  }

  /**
   * Reset to defaults
   */
  reset(): void {
    this.flags = {
      useDatabasePersistence: true,
      fallbackOnDatabaseError: true,
      enableSearchCache: true,
      cacheExpirySecs: 600,
      enableAdvancedRanking: true,
      rankingWeights: {
        relevance: 0.4,
        recency: 0.2,
        popularity: 0.25,
        quality: 0.15,
      },
      enableAutoIndexing: true,
      indexingBatchSize: 100,
      indexingDelayMs: 1000,
      enableSearchAnalytics: true,
      analyticsFlushIntervalMs: 60000,
      enableTrendingQueries: true,
      trendingWindowsHours: [1, 24, 7 * 24, 30 * 24],
    };
    console.log('[FeatureFlags] Reset to defaults');
  }

  /**
   * Load from environment variables
   */
  loadFromEnv(): void {
    const env = process.env;
    
    if (env.SEARCH_USE_DATABASE_PERSISTENCE !== undefined) {
      this.flags.useDatabasePersistence = env.SEARCH_USE_DATABASE_PERSISTENCE === 'true';
    }
    
    if (env.SEARCH_FALLBACK_ON_ERROR !== undefined) {
      this.flags.fallbackOnDatabaseError = env.SEARCH_FALLBACK_ON_ERROR === 'true';
    }
    
    if (env.SEARCH_ENABLE_CACHE !== undefined) {
      this.flags.enableSearchCache = env.SEARCH_ENABLE_CACHE === 'true';
    }
    
    if (env.SEARCH_CACHE_EXPIRY_SECS !== undefined) {
      this.flags.cacheExpirySecs = parseInt(env.SEARCH_CACHE_EXPIRY_SECS, 10);
    }
    
    if (env.SEARCH_ENABLE_ADVANCED_RANKING !== undefined) {
      this.flags.enableAdvancedRanking = env.SEARCH_ENABLE_ADVANCED_RANKING === 'true';
    }
    
    if (env.SEARCH_ENABLE_AUTO_INDEXING !== undefined) {
      this.flags.enableAutoIndexing = env.SEARCH_ENABLE_AUTO_INDEXING === 'true';
    }
    
    if (env.SEARCH_ENABLE_ANALYTICS !== undefined) {
      this.flags.enableSearchAnalytics = env.SEARCH_ENABLE_ANALYTICS === 'true';
    }
    
    if (env.SEARCH_ENABLE_TRENDING !== undefined) {
      this.flags.enableTrendingQueries = env.SEARCH_ENABLE_TRENDING === 'true';
    }
    
    console.log('[FeatureFlags] Loaded from environment');
  }

  /**
   * Get feature flag status report
   */
  getStatus(): Record<string, any> {
    return {
      persistence: {
        useDatabasePersistence: this.flags.useDatabasePersistence,
        fallbackOnDatabaseError: this.flags.fallbackOnDatabaseError,
      },
      caching: {
        enableSearchCache: this.flags.enableSearchCache,
        cacheExpirySecs: this.flags.cacheExpirySecs,
      },
      ranking: {
        enableAdvancedRanking: this.flags.enableAdvancedRanking,
        weights: this.flags.rankingWeights,
      },
      indexing: {
        enableAutoIndexing: this.flags.enableAutoIndexing,
        batchSize: this.flags.indexingBatchSize,
        delayMs: this.flags.indexingDelayMs,
      },
      analytics: {
        enableSearchAnalytics: this.flags.enableSearchAnalytics,
        flushIntervalMs: this.flags.analyticsFlushIntervalMs,
      },
      trending: {
        enableTrendingQueries: this.flags.enableTrendingQueries,
        windowsHours: this.flags.trendingWindowsHours,
      },
    };
  }
}

// Export singleton instance
export const featureFlagsService = new FeatureFlagsService();

// Load from environment on startup
featureFlagsService.loadFromEnv();
