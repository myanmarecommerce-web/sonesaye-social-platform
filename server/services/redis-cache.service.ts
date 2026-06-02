import { createClient, type RedisClientType } from 'redis';
import { FeedPost, FEED_CONSTANTS } from './feed-scoring.service';

// ============================================================================
// REDIS CLIENT
// ============================================================================

let redisClient: RedisClientType | null = null;

export function getRedisClient(): any {
  if (!redisClient) {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisClient = createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries: number) => {
          const delay = Math.min(retries * 50, 2000);
          return delay;
        },
      },
    });

    redisClient.on('error', (err: any) => {
      console.error('Redis error:', err);
    });

    redisClient.on('ready', () => {
      console.log('✅ Redis connected');
    });

    redisClient.connect().catch(console.error);
  }

  return redisClient;
}

// ============================================================================
// CACHE KEYS
// ============================================================================

export const CACHE_KEYS = {
  // Feed caches
  FOLLOWING_FEED: (userId: string) => `feed:following:${userId}`,
  FOR_YOU_FEED: (userId: string) => `feed:for_you:${userId}`,
  TRENDING_FEED: () => `feed:trending`,
  EXPLORE_FEED: () => `feed:explore`,

  // User preferences
  USER_PREFERENCES: (userId: string) => `user:preferences:${userId}`,
  USER_FOLLOWING: (userId: string) => `user:following:${userId}`,
  USER_FOLLOWERS: (userId: string) => `user:followers:${userId}`,
  USER_BLOCKED: (userId: string) => `user:blocked:${userId}`,
  USER_MUTED: (userId: string) => `user:muted:${userId}`,

  // Post data
  POST_DATA: (postId: string) => `post:${postId}`,
  POST_ENGAGEMENT: (postId: string) => `post:engagement:${postId}`,
  POST_COMMENTS: (postId: string) => `post:comments:${postId}`,

  // Trending data
  TRENDING_POSTS: () => `trending:posts`,
  TRENDING_HASHTAGS: () => `trending:hashtags`,
  TRENDING_USERS: () => `trending:users`,

  // Analytics
  USER_ENGAGEMENT_HISTORY: (userId: string) => `analytics:engagement:${userId}`,
  POST_ANALYTICS: (postId: string) => `analytics:post:${postId}`,

  // Rate limiting
  RATE_LIMIT: (userId: string, action: string) => `ratelimit:${userId}:${action}`,

  // Locks
  FEED_GENERATION_LOCK: (userId: string, feedType: string) => `lock:feed:${userId}:${feedType}`,
};

// ============================================================================
// FEED CACHING
// ============================================================================

/**
 * Cache feed items in Redis
 */
export async function cacheFeedInRedis(
  userId: string,
  feedType: 'following' | 'for_you' | 'trending' | 'explore',
  posts: FeedPost[],
  ttl: number = FEED_CONSTANTS.FEED_CACHE_TTL,
): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = getCacheKeyForFeedType(userId, feedType);

  try {
    // Store as JSON array
    const serialized = JSON.stringify(posts);
    await redis.setex(cacheKey, ttl, serialized);
    console.log(`✅ Cached ${posts.length} posts for ${feedType} feed`);
  } catch (error) {
    console.error(`Error caching feed: ${error}`);
  }
}

/**
 * Get cached feed from Redis
 */
export async function getCachedFeedFromRedis(
  userId: string,
  feedType: 'following' | 'for_you' | 'trending' | 'explore',
): Promise<FeedPost[] | null> {
  const redis = getRedisClient();
  const cacheKey = getCacheKeyForFeedType(userId, feedType);

  try {
    const cached = await redis.get(cacheKey);
    if (!cached) return null;

    const posts = JSON.parse(cached) as FeedPost[];
    console.log(`✅ Retrieved ${posts.length} posts from cache`);
    return posts;
  } catch (error) {
    console.error(`Error retrieving cached feed: ${error}`);
    return null;
  }
}

/**
 * Invalidate feed cache
 */
export async function invalidateFeedCache(
  userId: string,
  feedType?: 'following' | 'for_you' | 'trending' | 'explore',
): Promise<void> {
  const redis = getRedisClient();

  try {
    if (feedType) {
      const cacheKey = getCacheKeyForFeedType(userId, feedType);
      await redis.del(cacheKey);
      console.log(`✅ Invalidated ${feedType} feed cache for user ${userId}`);
    } else {
      // Invalidate all feed types for user
      const keys = [
        CACHE_KEYS.FOLLOWING_FEED(userId),
        CACHE_KEYS.FOR_YOU_FEED(userId),
      ];
      if (keys.length > 0) {
        await redis.del(...keys);
        console.log(`✅ Invalidated all feed caches for user ${userId}`);
      }
    }
  } catch (error) {
    console.error(`Error invalidating feed cache: ${error}`);
  }
}

/**
 * Helper to get cache key based on feed type
 */
function getCacheKeyForFeedType(
  userId: string,
  feedType: 'following' | 'for_you' | 'trending' | 'explore',
): string {
  switch (feedType) {
    case 'following':
      return CACHE_KEYS.FOLLOWING_FEED(userId);
    case 'for_you':
      return CACHE_KEYS.FOR_YOU_FEED(userId);
    case 'trending':
      return CACHE_KEYS.TRENDING_FEED();
    case 'explore':
      return CACHE_KEYS.EXPLORE_FEED();
  }
}

// ============================================================================
// USER PREFERENCES CACHING
// ============================================================================

/**
 * Cache user preferences
 */
export async function cacheUserPreferences(
  userId: string,
  preferences: any,
  ttl: number = 24 * 60 * 60, // 24 hours
): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.USER_PREFERENCES(userId);

  try {
    await redis.setex(cacheKey, ttl, JSON.stringify(preferences));
  } catch (error) {
    console.error(`Error caching user preferences: ${error}`);
  }
}

/**
 * Get cached user preferences
 */
export async function getCachedUserPreferences(userId: string): Promise<any | null> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.USER_PREFERENCES(userId);

  try {
    const cached = await redis.get(cacheKey);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error(`Error retrieving cached user preferences: ${error}`);
    return null;
  }
}

/**
 * Cache user following list
 */
export async function cacheUserFollowing(
  userId: string,
  followingIds: string[],
  ttl: number = 60 * 60, // 1 hour
): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.USER_FOLLOWING(userId);

  try {
    // Use Redis set for efficient lookups
    if (followingIds.length > 0) {
      await (redis as any).sadd(cacheKey, ...followingIds);
      await (redis as any).expire(cacheKey, ttl);
    }
  } catch (error) {
    console.error(`Error caching user following: ${error}`);
  }
}

/**
 * Get cached user following list
 */
export async function getCachedUserFollowing(userId: string): Promise<Set<string> | null> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.USER_FOLLOWING(userId);

  try {
    const members = await redis.smembers(cacheKey);
    return members.length > 0 ? new Set(members) : null;
  } catch (error) {
    console.error(`Error retrieving cached user following: ${error}`);
    return null;
  }
}

/**
 * Check if user is following another user (using cache)
 */
export async function isUserFollowingCached(userId: string, targetUserId: string): Promise<boolean> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.USER_FOLLOWING(userId);

  try {
    const isMember = await redis.sismember(cacheKey, targetUserId);
    return isMember === 1;
  } catch (error) {
    console.error(`Error checking user following: ${error}`);
    return false;
  }
}

// ============================================================================
// POST CACHING
// ============================================================================

/**
 * Cache post data
 */
export async function cachePostData(
  postId: string,
  post: FeedPost,
  ttl: number = 60 * 60, // 1 hour
): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.POST_DATA(postId);

  try {
    await redis.setex(cacheKey, ttl, JSON.stringify(post));
  } catch (error) {
    console.error(`Error caching post data: ${error}`);
  }
}

/**
 * Get cached post data
 */
export async function getCachedPostData(postId: string): Promise<FeedPost | null> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.POST_DATA(postId);

  try {
    const cached = await redis.get(cacheKey);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error(`Error retrieving cached post data: ${error}`);
    return null;
  }
}

/**
 * Cache post engagement metrics
 */
export async function cachePostEngagement(
  postId: string,
  engagement: {
    likeCount: number;
    commentCount: number;
    shareCount: number;
    saveCount: number;
    viewCount: number;
  },
  ttl: number = 5 * 60, // 5 minutes (frequent updates)
): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.POST_ENGAGEMENT(postId);

  try {
    await redis.setex(cacheKey, ttl, JSON.stringify(engagement));
  } catch (error) {
    console.error(`Error caching post engagement: ${error}`);
  }
}

/**
 * Get cached post engagement
 */
export async function getCachedPostEngagement(
  postId: string,
): Promise<{
  likeCount: number;
  commentCount: number;
  shareCount: number;
  saveCount: number;
  viewCount: number;
} | null> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.POST_ENGAGEMENT(postId);

  try {
    const cached = await redis.get(cacheKey);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error(`Error retrieving cached post engagement: ${error}`);
    return null;
  }
}

/**
 * Increment post engagement counter in Redis
 */
export async function incrementPostEngagement(
  postId: string,
  engagementType: 'likes' | 'comments' | 'shares' | 'saves' | 'views',
  amount: number = 1,
): Promise<number> {
  const redis = getRedisClient();
  const cacheKey = `post:engagement:${postId}:${engagementType}`;

  try {
    const newValue = await redis.incrby(cacheKey, amount);
    // Set expiry if it doesn't exist
    await redis.expire(cacheKey, 60 * 60); // 1 hour
    return newValue;
  } catch (error) {
    console.error(`Error incrementing post engagement: ${error}`);
    return 0;
  }
}

// ============================================================================
// TRENDING CACHING
// ============================================================================

/**
 * Cache trending posts
 */
export async function cacheTrendingPosts(
  posts: FeedPost[],
  ttl: number = 15 * 60, // 15 minutes
): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.TRENDING_POSTS();

  try {
    await redis.setex(cacheKey, ttl, JSON.stringify(posts));
  } catch (error) {
    console.error(`Error caching trending posts: ${error}`);
  }
}

/**
 * Get cached trending posts
 */
export async function getCachedTrendingPosts(): Promise<FeedPost[] | null> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.TRENDING_POSTS();

  try {
    const cached = await redis.get(cacheKey);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error(`Error retrieving cached trending posts: ${error}`);
    return null;
  }
}

/**
 * Cache trending hashtags
 */
export async function cacheTrendingHashtags(
  hashtags: Array<{ name: string; count: number; score: number }>,
  ttl: number = 30 * 60, // 30 minutes
): Promise<void> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.TRENDING_HASHTAGS();

  try {
    await redis.setex(cacheKey, ttl, JSON.stringify(hashtags));
  } catch (error) {
    console.error(`Error caching trending hashtags: ${error}`);
  }
}

/**
 * Get cached trending hashtags
 */
export async function getCachedTrendingHashtags(): Promise<
  Array<{ name: string; count: number; score: number }> | null
> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.TRENDING_HASHTAGS();

  try {
    const cached = await redis.get(cacheKey);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error(`Error retrieving cached trending hashtags: ${error}`);
    return null;
  }
}

// ============================================================================
// RATE LIMITING
// ============================================================================

/**
 * Check rate limit
 */
export async function checkRateLimit(
  userId: string,
  action: string,
  limit: number = 100,
  window: number = 60, // seconds
): Promise<boolean> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.RATE_LIMIT(userId, action);

  try {
    const current = await redis.incr(cacheKey);
    if (current === 1) {
      await redis.expire(cacheKey, window);
    }
    return current <= limit;
  } catch (error) {
    console.error(`Error checking rate limit: ${error}`);
    return true; // Allow on error
  }
}

/**
 * Get remaining rate limit
 */
export async function getRateLimitRemaining(
  userId: string,
  action: string,
  limit: number = 100,
): Promise<number> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.RATE_LIMIT(userId, action);

  try {
    const current = await redis.get(cacheKey);
    const used = current ? parseInt(current) : 0;
    return Math.max(0, limit - used);
  } catch (error) {
    console.error(`Error getting rate limit remaining: ${error}`);
    return limit;
  }
}

// ============================================================================
// DISTRIBUTED LOCKING
// ============================================================================

/**
 * Acquire distributed lock for feed generation
 */
export async function acquireFeedGenerationLock(
  userId: string,
  feedType: string,
  ttl: number = 30, // seconds
): Promise<string | null> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.FEED_GENERATION_LOCK(userId, feedType);
  const lockId = `${Date.now()}-${Math.random()}`;

  try {
    const acquired = await redis.set(cacheKey, lockId, 'EX', ttl, 'NX');
    return acquired ? lockId : null;
  } catch (error) {
    console.error(`Error acquiring feed generation lock: ${error}`);
    return null;
  }
}

/**
 * Release distributed lock
 */
export async function releaseFeedGenerationLock(
  userId: string,
  feedType: string,
  lockId: string,
): Promise<boolean> {
  const redis = getRedisClient();
  const cacheKey = CACHE_KEYS.FEED_GENERATION_LOCK(userId, feedType);

  try {
    // Only delete if lock ID matches (prevent accidental deletion)
    const current = await redis.get(cacheKey);
    if (current === lockId) {
      await redis.del(cacheKey);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Error releasing feed generation lock: ${error}`);
    return false;
  }
}

// ============================================================================
// CACHE STATISTICS
// ============================================================================

/**
 * Get cache statistics
 */
export async function getCacheStats(): Promise<{
  memoryUsage: string;
  connectedClients: number;
  commandsProcessed: number;
  hitRate: number;
}> {
  const redis = getRedisClient();

  try {
    const info = await redis.info('stats');
    const memory = await redis.info('memory');

    const lines = info.split('\r\n');
    const memoryLines = memory.split('\r\n');

    const stats = {
      memoryUsage: '',
      connectedClients: 0,
      commandsProcessed: 0,
      hitRate: 0,
    };

    for (const line of memoryLines) {
      if (line.startsWith('used_memory_human:')) {
        stats.memoryUsage = line.split(':')[1];
      }
    }

    for (const line of lines) {
      if (line.startsWith('connected_clients:')) {
        stats.connectedClients = parseInt(line.split(':')[1]);
      }
      if (line.startsWith('total_commands_processed:')) {
        stats.commandsProcessed = parseInt(line.split(':')[1]);
      }
    }

    return stats;
  } catch (error) {
    console.error(`Error getting cache stats: ${error}`);
    return {
      memoryUsage: 'N/A',
      connectedClients: 0,
      commandsProcessed: 0,
      hitRate: 0,
    };
  }
}

/**
 * Clear all cache (use with caution!)
 */
export async function clearAllCache(): Promise<void> {
  const redis = getRedisClient();

  try {
    await redis.flushdb();
    console.log('✅ All cache cleared');
  } catch (error) {
    console.error(`Error clearing cache: ${error}`);
  }
}

/**
 * Disconnect Redis client
 */
export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    console.log('✅ Redis disconnected');
  }
}
