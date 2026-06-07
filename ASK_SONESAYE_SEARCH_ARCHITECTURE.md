# Ask Sonesaye: Search & AI Backend Foundation Architecture

**Document Version:** 1.0  
**Date:** June 7, 2026  
**Author:** Manus AI  
**Status:** ARCHITECTURE DESIGN PHASE

---

## Executive Summary

"Ask Sonesaye" transforms the Sonesaye AI Assistant from a simple chatbot into a platform-wide search, discovery, and recommendation engine. The AI becomes a universal search interface that discovers content across posts, marketplace, pages, groups, videos, news, and cultural content without directly accessing application databases.

**Core Architecture Principle:** AI queries through a dedicated Search Service, never directly accessing databases. This ensures security, scalability, and permission compliance.

**Key Components:**
- Search Service (query interface)
- Content Index (searchable content catalog)
- Permission Layer (access control)
- Ranking Framework (result relevance)
- Categorization Framework (content organization)
- AI Response Pipeline (result summarization)

---

## System Architecture Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Ask Sonesaye Platform                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           User Query Layer                           │   │
│  │  User: "Find technology posts from last week"        │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↓                                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           AI Assistant Layer                         │   │
│  │  - Parse user intent                                 │   │
│  │  - Extract search parameters                         │   │
│  │  - Route to Search Service                           │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↓                                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Search Service Layer                       │   │
│  │  ┌────────────────────────────────────────────────┐  │   │
│  │  │  Query Parser                                  │  │   │
│  │  │  - Parse search query                          │  │   │
│  │  │  - Extract filters (category, date, etc.)      │  │   │
│  │  │  - Validate search parameters                  │  │   │
│  │  └────────────────────────────────────────────────┘  │   │
│  │  ┌────────────────────────────────────────────────┐  │   │
│  │  │  Permission Checker                            │  │   │
│  │  │  - Verify user access to content               │  │   │
│  │  │  - Apply privacy filters                       │  │   │
│  │  │  - Filter restricted content                   │  │   │
│  │  └────────────────────────────────────────────────┘  │   │
│  │  ┌────────────────────────────────────────────────┐  │   │
│  │  │  Content Index Query                           │  │   │
│  │  │  - Query indexed content                       │  │   │
│  │  │  - Apply filters                               │  │   │
│  │  │  - Return matching results                     │  │   │
│  │  └────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↓                                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Ranking & Filtering Layer                  │   │
│  │  - Rank results by relevance                         │   │
│  │  - Apply user preferences                           │   │
│  │  - Sort by date/popularity/custom                   │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↓                                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           AI Response Pipeline                       │   │
│  │  - Summarize results                                │   │
│  │  - Generate natural language response               │   │
│  │  - Format for user consumption                      │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↓                                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           User Response                             │   │
│  │  "I found 12 technology posts from last week..."    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow Architecture

```
Database Layer (Not accessed by AI)
    ↓
Content Index Layer (Searchable catalog)
    ↓
Search Service Layer (Query interface)
    ↓
Permission Layer (Access control)
    ↓
Ranking Layer (Relevance scoring)
    ↓
AI Response Pipeline (Summarization)
    ↓
User Response
```

---

## Search Service Architecture

### Search Service Components

The Search Service acts as the exclusive interface between AI and content. It handles query parsing, permission checking, and result retrieval.

```typescript
interface SearchService {
  // Core search methods
  searchPosts(query: SearchQuery): Promise<SearchResults>;
  searchMarketplace(query: SearchQuery): Promise<SearchResults>;
  searchPages(query: SearchQuery): Promise<SearchResults>;
  searchGroups(query: SearchQuery): Promise<SearchResults>;
  searchVideos(query: SearchQuery): Promise<SearchResults>;
  searchNews(query: SearchQuery): Promise<SearchResults>;
  searchArtsContent(query: SearchQuery): Promise<SearchResults>;
  
  // Unified search
  universalSearch(query: SearchQuery): Promise<UnifiedResults>;
  
  // Discovery
  discoverTrending(category: string): Promise<DiscoveryResults>;
  discoverRecommended(userId: string): Promise<DiscoveryResults>;
}

interface SearchQuery {
  // Query parameters
  query: string; // Search text
  category?: string; // Content category
  filters?: SearchFilters;
  sortBy?: "relevance" | "date" | "popularity" | "custom";
  limit?: number; // Results limit
  offset?: number; // Pagination offset
  
  // Context
  userId: string; // User performing search
  context?: {
    previousQueries?: string[];
    userPreferences?: Record<string, any>;
    location?: string;
  };
}

interface SearchFilters {
  // Temporal filters
  dateRange?: {
    from: Date;
    to: Date;
  };
  
  // Content filters
  contentType?: string[];
  category?: string[];
  tags?: string[];
  
  // User filters
  author?: string;
  verified?: boolean;
  
  // Custom filters
  custom?: Record<string, any>;
}

interface SearchResults {
  // Results
  items: SearchResultItem[];
  
  // Metadata
  totalCount: number;
  hasMore: boolean;
  
  // Performance
  executionTime: number; // milliseconds
  
  // Audit
  searchId: string;
  timestamp: Date;
}

interface SearchResultItem {
  // Identity
  id: string;
  type: "post" | "marketplace" | "page" | "group" | "video" | "news" | "arts";
  
  // Content
  title: string;
  description: string;
  content?: string;
  
  // Metadata
  author: string;
  createdAt: Date;
  updatedAt: Date;
  
  // Engagement
  views: number;
  likes: number;
  comments: number;
  shares: number;
  
  // Relevance
  relevanceScore: number; // 0-100
  matchedFields: string[]; // Which fields matched
  
  // Access
  isPublic: boolean;
  canAccess: boolean; // User can access this result
}
```

### Search Service Implementation

```typescript
class SearchServiceImpl implements SearchService {
  constructor(
    private contentIndex: ContentIndex,
    private permissionChecker: PermissionChecker,
    private rankingEngine: RankingEngine,
    private logger: Logger
  ) {}
  
  async searchPosts(query: SearchQuery): Promise<SearchResults> {
    // 1. Parse query
    const parsed = this.parseQuery(query);
    
    // 2. Check permissions
    const allowedCategories = await this.permissionChecker.getAllowedCategories(
      query.userId,
      "posts"
    );
    
    // 3. Query index
    const indexResults = await this.contentIndex.search({
      ...parsed,
      type: "post",
      allowedCategories,
    });
    
    // 4. Rank results
    const ranked = await this.rankingEngine.rankResults(
      indexResults,
      query
    );
    
    // 5. Log search
    await this.logger.logSearch({
      searchId: generateId(),
      userId: query.userId,
      query: query.query,
      resultCount: ranked.length,
      executionTime: Date.now() - startTime,
    });
    
    return {
      items: ranked,
      totalCount: indexResults.totalCount,
      hasMore: ranked.length < indexResults.totalCount,
      executionTime: Date.now() - startTime,
      searchId: generateId(),
      timestamp: new Date(),
    };
  }
  
  async universalSearch(query: SearchQuery): Promise<UnifiedResults> {
    // Search across all content types in parallel
    const [posts, marketplace, pages, groups, videos, news, arts] = 
      await Promise.all([
        this.searchPosts(query),
        this.searchMarketplace(query),
        this.searchPages(query),
        this.searchGroups(query),
        this.searchVideos(query),
        this.searchNews(query),
        this.searchArtsContent(query),
      ]);
    
    // Combine and rank results across types
    const allResults = [
      ...posts.items,
      ...marketplace.items,
      ...pages.items,
      ...groups.items,
      ...videos.items,
      ...news.items,
      ...arts.items,
    ];
    
    const ranked = await this.rankingEngine.rankCrossTypeResults(
      allResults,
      query
    );
    
    return {
      results: {
        posts: posts.items,
        marketplace: marketplace.items,
        pages: pages.items,
        groups: groups.items,
        videos: videos.items,
        news: news.items,
        arts: arts.items,
      },
      unified: ranked,
      totalCount: allResults.length,
      timestamp: new Date(),
    };
  }
  
  private parseQuery(query: SearchQuery): ParsedQuery {
    // Extract keywords, filters, operators
    const keywords = this.extractKeywords(query.query);
    const operators = this.extractOperators(query.query);
    
    return {
      keywords,
      operators,
      filters: query.filters || {},
      sortBy: query.sortBy || "relevance",
    };
  }
}
```

---

## Content Index Architecture

### Content Index Design

The Content Index is a searchable catalog of all platform content. It's built from database content but AI never queries the database directly.

```typescript
interface ContentIndex {
  // Indexing
  indexPost(post: Post): Promise<void>;
  indexMarketplaceItem(item: MarketplaceItem): Promise<void>;
  indexPage(page: Page): Promise<void>;
  indexGroup(group: Group): Promise<void>;
  indexVideo(video: Video): Promise<void>;
  indexNews(news: News): Promise<void>;
  indexArtsContent(arts: ArtsContent): Promise<void>;
  
  // Searching
  search(query: IndexQuery): Promise<IndexResults>;
  
  // Maintenance
  reindex(): Promise<void>;
  deleteIndex(id: string): Promise<void>;
  updateIndex(id: string, data: any): Promise<void>;
}

interface IndexedContent {
  // Identity
  id: string;
  type: "post" | "marketplace" | "page" | "group" | "video" | "news" | "arts";
  
  // Searchable fields
  title: string;
  description: string;
  content: string;
  tags: string[];
  category: string;
  
  // Metadata
  author: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
  
  // Engagement metrics
  views: number;
  likes: number;
  comments: number;
  shares: number;
  
  // Access control
  isPublic: boolean;
  allowedUsers?: string[];
  allowedGroups?: string[];
  
  // Indexing
  indexedAt: Date;
  indexVersion: number;
  
  // Categorization
  categories: string[];
  subcategories: string[];
}

interface IndexQuery {
  // Search parameters
  keywords: string[];
  type?: string;
  category?: string;
  
  // Filters
  dateRange?: { from: Date; to: Date };
  authorId?: string;
  tags?: string[];
  
  // Pagination
  limit: number;
  offset: number;
  
  // Sorting
  sortBy: "relevance" | "date" | "popularity";
  
  // Permissions
  allowedCategories?: string[];
  userId?: string;
}

interface IndexResults {
  items: IndexedContent[];
  totalCount: number;
  executionTime: number;
}
```

### Index Storage Strategy

```
Content Index Storage:
├── Posts Index
│   ├── Full-text search
│   ├── Category index
│   ├── Author index
│   ├── Date index
│   └── Tag index
├── Marketplace Index
│   ├── Product search
│   ├── Category index
│   ├── Price range index
│   └── Seller index
├── Pages Index
│   ├── Full-text search
│   ├── Category index
│   └── Author index
├── Groups Index
│   ├── Group name search
│   ├── Category index
│   └── Member count index
├── Videos Index
│   ├── Video title search
│   ├── Category index
│   ├── Duration index
│   └── View count index
├── News Index
│   ├── News title search
│   ├── Category index
│   ├── Source index
│   └── Date index
└── Arts Index
    ├── Arts title search
    ├── Category index
    ├── Artist index
    └── Medium index
```

### Index Synchronization

```typescript
interface IndexSynchronizer {
  // Real-time sync
  onPostCreated(post: Post): Promise<void>;
  onPostUpdated(post: Post): Promise<void>;
  onPostDeleted(postId: string): Promise<void>;
  
  // Batch sync
  syncAllContent(): Promise<void>;
  syncCategory(category: string): Promise<void>;
  
  // Maintenance
  rebuildIndex(): Promise<void>;
  validateIndex(): Promise<ValidationResult>;
}

// Example: Real-time sync when post is created
class IndexSynchronizerImpl implements IndexSynchronizer {
  async onPostCreated(post: Post): Promise<void> {
    const indexed: IndexedContent = {
      id: post.id,
      type: "post",
      title: post.title,
      description: post.description,
      content: post.content,
      tags: post.tags,
      category: post.category,
      author: post.author.name,
      authorId: post.authorId,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      views: post.views,
      likes: post.likes,
      comments: post.comments,
      shares: post.shares,
      isPublic: post.isPublic,
      allowedUsers: post.allowedUsers,
      allowedGroups: post.allowedGroups,
      indexedAt: new Date(),
      indexVersion: 1,
      categories: [post.category],
      subcategories: post.subcategories || [],
    };
    
    await this.contentIndex.indexPost(indexed);
  }
}
```

---

## Unified Search Interface

### Search API Design

```typescript
// Universal search endpoint
POST /api/trpc/sonesaye.search

Request:
{
  query: string; // "technology posts from last week"
  category?: string; // Optional category filter
  filters?: {
    dateRange?: { from: Date; to: Date };
    author?: string;
    tags?: string[];
  };
  sortBy?: "relevance" | "date" | "popularity";
  limit?: number;
  offset?: number;
}

Response:
{
  results: {
    posts: SearchResultItem[];
    marketplace: SearchResultItem[];
    pages: SearchResultItem[];
    groups: SearchResultItem[];
    videos: SearchResultItem[];
    news: SearchResultItem[];
    arts: SearchResultItem[];
  };
  unified: SearchResultItem[]; // All results ranked together
  totalCount: number;
  metadata: {
    executionTime: number;
    searchId: string;
    timestamp: Date;
  };
}

// Category-specific search endpoints
POST /api/trpc/sonesaye.searchPosts
POST /api/trpc/sonesaye.searchMarketplace
POST /api/trpc/sonesaye.searchPages
POST /api/trpc/sonesaye.searchGroups
POST /api/trpc/sonesaye.searchVideos
POST /api/trpc/sonesaye.searchNews
POST /api/trpc/sonesaye.searchArts

// Discovery endpoints
GET /api/trpc/sonesaye.discoverTrending
GET /api/trpc/sonesaye.discoverRecommended
GET /api/trpc/sonesaye.discoverByCategory
```

### Search Router Implementation

```typescript
export const searchRouter = router({
  search: publicProcedure
    .input(z.object({
      query: z.string().min(1).max(500),
      category: z.string().optional(),
      filters: z.object({
        dateRange: z.object({
          from: z.date(),
          to: z.date(),
        }).optional(),
        author: z.string().optional(),
        tags: z.array(z.string()).optional(),
      }).optional(),
      sortBy: z.enum(["relevance", "date", "popularity"]).optional(),
      limit: z.number().min(1).max(100).optional(),
      offset: z.number().min(0).optional(),
    }))
    .query(async ({ input, ctx }) => {
      const searchService = new SearchServiceImpl(
        contentIndex,
        permissionChecker,
        rankingEngine,
        logger
      );
      
      return await searchService.universalSearch({
        query: input.query,
        category: input.category,
        filters: input.filters,
        sortBy: input.sortBy || "relevance",
        limit: input.limit || 20,
        offset: input.offset || 0,
        userId: ctx.user?.id || "anonymous",
      });
    }),
  
  searchPosts: publicProcedure
    .input(z.object({
      query: z.string().min(1).max(500),
      filters: z.object({}).optional(),
      sortBy: z.enum(["relevance", "date", "popularity"]).optional(),
      limit: z.number().optional(),
      offset: z.number().optional(),
    }))
    .query(async ({ input, ctx }) => {
      const searchService = new SearchServiceImpl(
        contentIndex,
        permissionChecker,
        rankingEngine,
        logger
      );
      
      return await searchService.searchPosts({
        query: input.query,
        filters: input.filters,
        sortBy: input.sortBy || "relevance",
        limit: input.limit || 20,
        offset: input.offset || 0,
        userId: ctx.user?.id || "anonymous",
      });
    }),
  
  // Similar implementations for other content types...
});
```

---

## Permission & Ranking Framework

### Permission Layer

```typescript
interface PermissionChecker {
  // Check if user can access content
  canAccessContent(
    userId: string,
    contentId: string,
    contentType: string
  ): Promise<boolean>;
  
  // Get allowed categories for user
  getAllowedCategories(
    userId: string,
    contentType: string
  ): Promise<string[]>;
  
  // Filter results by permission
  filterByPermission(
    userId: string,
    results: SearchResultItem[]
  ): Promise<SearchResultItem[]>;
  
  // Check if content is visible to user
  isContentVisible(
    userId: string,
    content: IndexedContent
  ): Promise<boolean>;
}

class PermissionCheckerImpl implements PermissionChecker {
  async canAccessContent(
    userId: string,
    contentId: string,
    contentType: string
  ): Promise<boolean> {
    // Get content
    const content = await this.getContent(contentId, contentType);
    
    // Check if public
    if (content.isPublic) return true;
    
    // Check if user is author
    if (content.authorId === userId) return true;
    
    // Check if user is in allowed users
    if (content.allowedUsers?.includes(userId)) return true;
    
    // Check if user is in allowed groups
    const userGroups = await this.getUserGroups(userId);
    if (content.allowedGroups?.some(g => userGroups.includes(g))) {
      return true;
    }
    
    return false;
  }
  
  async filterByPermission(
    userId: string,
    results: SearchResultItem[]
  ): Promise<SearchResultItem[]> {
    const filtered = await Promise.all(
      results.map(async (item) => {
        const canAccess = await this.canAccessContent(
          userId,
          item.id,
          item.type
        );
        return canAccess ? item : null;
      })
    );
    
    return filtered.filter((item): item is SearchResultItem => item !== null);
  }
}
```

### Ranking Framework

```typescript
interface RankingEngine {
  // Rank search results
  rankResults(
    results: SearchResultItem[],
    query: SearchQuery
  ): Promise<SearchResultItem[]>;
  
  // Rank cross-type results
  rankCrossTypeResults(
    results: SearchResultItem[],
    query: SearchQuery
  ): Promise<SearchResultItem[]>;
  
  // Calculate relevance score
  calculateRelevanceScore(
    item: SearchResultItem,
    query: SearchQuery
  ): Promise<number>;
}

interface RankingFactors {
  // Text relevance (0-40 points)
  textRelevance: number;
  
  // Engagement (0-30 points)
  engagement: number;
  
  // Recency (0-20 points)
  recency: number;
  
  // User preference (0-10 points)
  userPreference: number;
}

class RankingEngineImpl implements RankingEngine {
  async rankResults(
    results: SearchResultItem[],
    query: SearchQuery
  ): Promise<SearchResultItem[]> {
    // Calculate scores for each result
    const scored = await Promise.all(
      results.map(async (item) => ({
        ...item,
        relevanceScore: await this.calculateRelevanceScore(item, query),
      }))
    );
    
    // Sort by relevance score
    return scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }
  
  async calculateRelevanceScore(
    item: SearchResultItem,
    query: SearchQuery
  ): Promise<number> {
    const factors: RankingFactors = {
      textRelevance: await this.calculateTextRelevance(item, query),
      engagement: this.calculateEngagement(item),
      recency: this.calculateRecency(item),
      userPreference: await this.calculateUserPreference(item, query),
    };
    
    // Weighted sum
    return (
      factors.textRelevance * 0.4 +
      factors.engagement * 0.3 +
      factors.recency * 0.2 +
      factors.userPreference * 0.1
    );
  }
  
  private calculateEngagement(item: SearchResultItem): number {
    const totalEngagement = item.likes + item.comments + item.shares;
    return Math.min(totalEngagement / 1000 * 30, 30); // Cap at 30
  }
  
  private calculateRecency(item: SearchResultItem): number {
    const daysSinceCreation = Math.floor(
      (Date.now() - item.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    );
    
    if (daysSinceCreation === 0) return 20; // Today
    if (daysSinceCreation <= 7) return 15; // This week
    if (daysSinceCreation <= 30) return 10; // This month
    if (daysSinceCreation <= 90) return 5; // This quarter
    return 0; // Older
  }
}
```

---

## Content Categorization Framework

### Category Structure

```typescript
interface ContentCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  
  // Hierarchy
  parentId?: string;
  subcategories: ContentCategory[];
  
  // Configuration
  isActive: boolean;
  displayOrder: number;
  
  // Metadata
  contentCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// Platform categories
const PLATFORM_CATEGORIES = {
  NEWS: {
    id: "news",
    name: "News",
    description: "Latest news and updates",
    subcategories: [
      "Breaking News",
      "Technology News",
      "Business News",
      "Entertainment News",
      "Sports News",
    ],
  },
  MARKETPLACE: {
    id: "marketplace",
    name: "Marketplace",
    description: "Buy and sell products",
    subcategories: [
      "Electronics",
      "Clothing",
      "Home & Garden",
      "Sports & Outdoors",
      "Books & Media",
    ],
  },
  TECHNOLOGY: {
    id: "technology",
    name: "Technology",
    description: "Technology discussions and articles",
    subcategories: [
      "Software Development",
      "Web Development",
      "Mobile Development",
      "AI & Machine Learning",
      "Cloud Computing",
    ],
  },
  EDUCATION: {
    id: "education",
    name: "Education",
    description: "Learning and educational content",
    subcategories: [
      "Online Courses",
      "Tutorials",
      "Study Materials",
      "Research",
      "Certifications",
    ],
  },
  BUSINESS: {
    id: "business",
    name: "Business",
    description: "Business and entrepreneurship",
    subcategories: [
      "Startups",
      "Marketing",
      "Finance",
      "Management",
      "Networking",
    ],
  },
  ARTS_CULTURE: {
    id: "arts_culture",
    name: "Arts & Culture",
    description: "Art, culture, and creative content",
    subcategories: [
      "Visual Arts",
      "Music",
      "Literature",
      "Film & Video",
      "Performing Arts",
    ],
  },
  ENTERTAINMENT: {
    id: "entertainment",
    name: "Entertainment",
    description: "Entertainment and lifestyle",
    subcategories: [
      "Movies & TV",
      "Gaming",
      "Celebrity News",
      "Lifestyle",
      "Travel",
    ],
  },
  SPORTS: {
    id: "sports",
    name: "Sports",
    description: "Sports and athletics",
    subcategories: [
      "Football",
      "Basketball",
      "Tennis",
      "Cricket",
      "Other Sports",
    ],
  },
};
```

### Categorization Service

```typescript
interface CategorizationService {
  // Categorize content
  categorizeContent(content: any): Promise<string[]>;
  
  // Get category recommendations
  getCategoryRecommendations(content: any): Promise<CategoryRecommendation[]>;
  
  // Validate categories
  validateCategories(categories: string[]): Promise<boolean>;
}

interface CategoryRecommendation {
  category: string;
  confidence: number; // 0-100
  reason: string;
}

class CategorizationServiceImpl implements CategorizationService {
  async categorizeContent(content: any): Promise<string[]> {
    // Analyze content
    const recommendations = await this.getCategoryRecommendations(content);
    
    // Return top recommendations
    return recommendations
      .filter(r => r.confidence > 60)
      .map(r => r.category);
  }
  
  async getCategoryRecommendations(
    content: any
  ): Promise<CategoryRecommendation[]> {
    // Use keyword matching and ML to categorize
    const keywords = this.extractKeywords(content);
    const recommendations: CategoryRecommendation[] = [];
    
    for (const category of Object.values(PLATFORM_CATEGORIES)) {
      const confidence = this.calculateCategoryConfidence(
        keywords,
        category
      );
      
      if (confidence > 0) {
        recommendations.push({
          category: category.id,
          confidence,
          reason: `Matched keywords: ${keywords.join(", ")}`,
        });
      }
    }
    
    return recommendations.sort((a, b) => b.confidence - a.confidence);
  }
  
  private calculateCategoryConfidence(
    keywords: string[],
    category: ContentCategory
  ): number {
    // Simple keyword matching
    const categoryKeywords = [
      category.name.toLowerCase(),
      ...category.subcategories.map(s => s.toLowerCase()),
    ];
    
    const matches = keywords.filter(k =>
      categoryKeywords.some(ck => ck.includes(k) || k.includes(ck))
    );
    
    return (matches.length / keywords.length) * 100;
  }
}
```

---

## AI Response Pipeline

### Response Generation Flow

```
Search Results
    ↓
[Result Filtering]
    ├─ Remove duplicates
    ├─ Apply permissions
    └─ Limit to top N
    ↓
[Result Summarization]
    ├─ Extract key information
    ├─ Generate snippets
    └─ Highlight matches
    ↓
[Response Generation]
    ├─ Natural language generation
    ├─ Format results
    └─ Add recommendations
    ↓
[Response Validation]
    ├─ Safety check
    ├─ Accuracy check
    └─ Completeness check
    ↓
User Response
```

### Response Pipeline Implementation

```typescript
interface AIResponsePipeline {
  // Generate response from search results
  generateResponse(
    results: SearchResults,
    query: SearchQuery
  ): Promise<AIResponse>;
  
  // Summarize results
  summarizeResults(results: SearchResultItem[]): Promise<string>;
  
  // Generate recommendations
  generateRecommendations(
    results: SearchResults,
    query: SearchQuery
  ): Promise<string[]>;
}

interface AIResponse {
  // Response content
  message: string;
  summary: string;
  
  // Results
  results: SearchResultItem[];
  
  // Metadata
  resultCount: number;
  searchTime: number;
  
  // Recommendations
  recommendations: string[];
  
  // Follow-up suggestions
  followUpQuestions: string[];
}

class AIResponsePipelineImpl implements AIResponsePipeline {
  async generateResponse(
    results: SearchResults,
    query: SearchQuery
  ): Promise<AIResponse> {
    // Filter results
    const filtered = await this.filterResults(results.items);
    
    // Summarize
    const summary = await this.summarizeResults(filtered);
    
    // Generate message
    const message = await this.generateMessage(
      summary,
      filtered,
      query
    );
    
    // Generate recommendations
    const recommendations = await this.generateRecommendations(
      results,
      query
    );
    
    // Generate follow-up questions
    const followUpQuestions = this.generateFollowUpQuestions(
      query,
      filtered
    );
    
    return {
      message,
      summary,
      results: filtered,
      resultCount: filtered.length,
      searchTime: results.executionTime,
      recommendations,
      followUpQuestions,
    };
  }
  
  async generateMessage(
    summary: string,
    results: SearchResultItem[],
    query: SearchQuery
  ): Promise<string> {
    // Use LLM to generate natural language response
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `You are Sonesaye AI, a helpful search assistant. 
            Generate a natural, conversational response summarizing the search results.
            Be concise and highlight the most relevant information.`,
        },
        {
          role: "user",
          content: `User searched for: "${query.query}"
            
Found ${results.length} results:
${results.map(r => `- ${r.title}: ${r.description}`).join("\n")}

Summary: ${summary}

Generate a helpful response for the user.`,
        },
      ],
    });
    
    return response.choices[0].message.content;
  }
  
  async summarizeResults(results: SearchResultItem[]): Promise<string> {
    if (results.length === 0) {
      return "No results found.";
    }
    
    const topResults = results.slice(0, 5);
    const summaries = topResults.map(r => `${r.title}: ${r.description}`);
    
    return `Found ${results.length} results. Top matches: ${summaries.join("; ")}`;
  }
  
  private generateFollowUpQuestions(
    query: SearchQuery,
    results: SearchResultItem[]
  ): string[] {
    // Generate related search suggestions
    return [
      `Show me more ${query.category || "results"}`,
      `Filter by date range`,
      `Sort by popularity`,
      `Show related topics`,
    ];
  }
}
```

---

## Implementation Roadmap

### Phase 11C: Foundation (2 weeks)

**Week 1:**
- Implement Search Service
- Build Content Index
- Create Search APIs
- Implement Permission Layer

**Week 2:**
- Implement Ranking Framework
- Build Categorization Service
- Create AI Response Pipeline
- Comprehensive testing

### Phase 11D: Advanced Features (2 weeks)

**Week 1:**
- Discovery features
- Recommendation engine
- Advanced filtering
- Performance optimization

**Week 2:**
- Analytics and insights
- User preferences
- Trending detection
- Production hardening

### Phase 11E: Production Launch (1 week)

- Final testing
- Security audit
- Performance testing
- Production deployment

---

## Backward Compatibility

### Existing Systems Unaffected

- Chat system remains unchanged
- Existing APIs remain unchanged
- Database access patterns unchanged
- User experience unchanged (search is new feature)

### New Systems

- Search Service (new)
- Content Index (new)
- Search APIs (new)
- Categorization Service (new)

---

## Success Criteria

**Architecture Approval:**
- [ ] Search Service architecture approved
- [ ] Content Index design approved
- [ ] Permission model verified
- [ ] Ranking framework approved
- [ ] No breaking changes identified
- [ ] Backward compatibility confirmed

**Implementation Readiness:**
- [ ] All components designed
- [ ] API contracts defined
- [ ] Database schema finalized
- [ ] Team trained on architecture
- [ ] Implementation roadmap confirmed

---

## Next Steps

1. **Review & Approval** - Architecture review with team
2. **Refinement** - Address any feedback
3. **Phase 11D** - Begin implementation
4. **Testing** - Comprehensive testing
5. **Production Launch** - Deploy to production

---

**Architecture Designed:** June 7, 2026  
**Estimated Implementation:** 2 weeks (Phase 11D)  
**Estimated Launch:** 3 weeks (Phase 11D + 11E)
