# UNIVERSAL SEARCH SCHEMA

**Project:** Sonesaye Social Media Platform  
**Phase:** Milestone 2, Phase 4 - Ask Sonesaye AI  
**Document Version:** 1.0

---

## Executive Summary

Universal Search Schema defines the indexing structure for 7 content types across Sonesaye platform. This schema enables unified search, ranking, and discovery across all content while maintaining type-specific metadata and relationships.

**Content Types:** Posts, Marketplace Products, Users, Pages, Groups, Videos, Arts & Culture

**Index Strategy:** Unified index with content type discrimination and type-specific fields

**Total Fields:** 45+ fields across all indexes

---

## 1. Posts Index

### Overview
Indexes all user-generated posts including text, images, videos, and reactions.

### Index Schema

```typescript
interface PostsIndex {
  // Core Fields
  id: string;                    // Unique post ID
  type: 'post';                  // Content type
  userId: string;                // Author user ID
  userName: string;              // Author name (searchable)
  userAvatar: string;            // Author avatar URL
  
  // Content Fields
  title: string;                 // Post title (searchable)
  content: string;               // Post content (searchable, full-text)
  description: string;           // Post summary
  tags: string[];                // Post tags (searchable)
  hashtags: string[];            // Hashtags (searchable)
  mentions: string[];            // Mentioned users
  
  // Media Fields
  mediaUrls: string[];           // Image/video URLs
  mediaCount: number;            // Number of media items
  mediaTypes: string[];          // Types: image, video, gif
  
  // Metadata Fields
  createdAt: number;             // Creation timestamp (sortable)
  updatedAt: number;             // Last update timestamp
  
  // Engagement Fields (Ranking)
  likes: number;                 // Like count (ranking)
  comments: number;              // Comment count (ranking)
  shares: number;                // Share count (ranking)
  views: number;                 // View count (ranking)
  engagement: number;            // Calculated engagement score (ranking)
  
  // Social Fields
  isPublic: boolean;             // Public/private flag
  language: string;              // Post language
  location?: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  
  // Ranking Fields
  relevanceScore: number;        // Search relevance (0-100)
  trendingScore: number;         // Trending indicator (0-100)
  qualityScore: number;          // Content quality (0-100)
  
  // Relationships
  relatedPostIds: string[];      // Related post IDs
  relatedUserIds: string[];      // Related user IDs
}
```

### Search Fields
- **Full-Text:** content, title, tags, hashtags
- **Keyword:** userName, mentions, location
- **Facets:** language, mediaTypes, isPublic

### Ranking Fields
- Primary: engagement (likes + comments + shares)
- Secondary: views, recency
- Tertiary: qualityScore

### Index Configuration
```json
{
  "name": "posts",
  "searchableAttributes": ["content", "title", "tags", "hashtags", "userName"],
  "filterableAttributes": ["userId", "language", "isPublic", "mediaTypes"],
  "sortableAttributes": ["createdAt", "engagement", "views"],
  "rankingRules": ["words", "typo", "proximity", "attribute", "sort", "exactness", "engagement"],
  "synonyms": {
    "like": ["love", "awesome"],
    "share": ["repost", "forward"]
  }
}
```

---

## 2. Marketplace Products Index

### Overview
Indexes all marketplace products with pricing, inventory, and seller information.

### Index Schema

```typescript
interface ProductsIndex {
  // Core Fields
  id: string;                    // Unique product ID
  type: 'product';               // Content type
  sellerId: string;              // Seller user ID
  sellerName: string;            // Seller name (searchable)
  sellerAvatar: string;          // Seller avatar URL
  
  // Product Fields
  title: string;                 // Product title (searchable)
  description: string;           // Product description (searchable, full-text)
  category: string;              // Product category (filterable)
  subcategory: string;           // Product subcategory (filterable)
  tags: string[];                // Product tags (searchable)
  sku: string;                   // Stock keeping unit
  
  // Pricing Fields
  price: number;                 // Current price (sortable)
  originalPrice: number;         // Original price
  discount: number;              // Discount percentage
  currency: string;              // Currency code
  
  // Inventory Fields
  stock: number;                 // Available stock (sortable)
  sold: number;                  // Units sold (ranking)
  
  // Media Fields
  imageUrls: string[];           // Product images
  videoUrls: string[];           // Product videos
  
  // Metadata Fields
  createdAt: number;             // Creation timestamp
  updatedAt: number;             // Last update timestamp
  
  // Rating & Reviews (Ranking)
  rating: number;                // Average rating (0-5, sortable)
  reviewCount: number;           // Number of reviews (ranking)
  
  // Engagement Fields (Ranking)
  views: number;                 // Product views (ranking)
  favorites: number;             // Favorite count (ranking)
  purchases: number;             // Purchase count (ranking)
  engagement: number;            // Calculated engagement score
  
  // Shipping Fields
  shippingPrice: number;         // Shipping cost
  shippingTime: number;          // Shipping days
  
  // Location Fields
  location?: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  
  // Ranking Fields
  relevanceScore: number;        // Search relevance (0-100)
  trendingScore: number;         // Trending indicator (0-100)
  qualityScore: number;          // Product quality (0-100)
  
  // Relationships
  relatedProductIds: string[];   // Related product IDs
  relatedSellerIds: string[];    // Related seller IDs
}
```

### Search Fields
- **Full-Text:** title, description, tags, category
- **Keyword:** sellerName, sku, location
- **Facets:** category, subcategory, currency

### Ranking Fields
- Primary: engagement (purchases + favorites + views)
- Secondary: rating, reviewCount
- Tertiary: sold, trendingScore

### Index Configuration
```json
{
  "name": "products",
  "searchableAttributes": ["title", "description", "tags", "category", "sellerName"],
  "filterableAttributes": ["category", "subcategory", "price", "rating", "stock"],
  "sortableAttributes": ["price", "rating", "createdAt", "engagement"],
  "rankingRules": ["words", "typo", "proximity", "attribute", "sort", "exactness", "engagement"]
}
```

---

## 3. Users Index

### Overview
Indexes all user profiles for user discovery and mentions.

### Index Schema

```typescript
interface UsersIndex {
  // Core Fields
  id: string;                    // Unique user ID
  type: 'user';                  // Content type
  
  // Profile Fields
  username: string;              // Username (searchable)
  fullName: string;              // Full name (searchable)
  bio: string;                   // Bio/description (searchable, full-text)
  avatar: string;                // Avatar URL
  coverPhoto: string;            // Cover photo URL
  
  // Contact Fields
  email: string;                 // Email (not searchable)
  phone: string;                 // Phone (not searchable)
  
  // Social Fields
  followers: number;             // Follower count (ranking)
  following: number;             // Following count
  posts: number;                 // Post count (ranking)
  
  // Marketplace Fields (if seller)
  isSeller: boolean;             // Seller flag
  sellerRating: number;          // Seller rating (0-5, ranking)
  sellerReviews: number;         // Seller review count (ranking)
  
  // Engagement Fields (Ranking)
  engagement: number;            // Calculated engagement score
  
  // Location Fields
  location?: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  
  // Metadata Fields
  createdAt: number;             // Account creation timestamp
  updatedAt: number;             // Last profile update
  lastActive: number;            // Last activity timestamp
  
  // Ranking Fields
  relevanceScore: number;        // Search relevance (0-100)
  popularityScore: number;       // Popularity indicator (0-100)
  
  // Relationships
  relatedUserIds: string[];      // Related user IDs
}
```

### Search Fields
- **Full-Text:** fullName, username, bio
- **Keyword:** location, email
- **Facets:** isSeller, location

### Ranking Fields
- Primary: followers, engagement
- Secondary: posts, sellerRating
- Tertiary: popularityScore

### Index Configuration
```json
{
  "name": "users",
  "searchableAttributes": ["username", "fullName", "bio"],
  "filterableAttributes": ["isSeller", "location", "lastActive"],
  "sortableAttributes": ["followers", "createdAt", "engagement"],
  "rankingRules": ["words", "typo", "proximity", "attribute", "sort", "exactness", "followers"]
}
```

---

## 4. Pages Index

### Overview
Indexes community pages and brand pages for discovery.

### Index Schema

```typescript
interface PagesIndex {
  // Core Fields
  id: string;                    // Unique page ID
  type: 'page';                  // Content type
  creatorId: string;             // Creator user ID
  creatorName: string;           // Creator name
  
  // Page Fields
  title: string;                 // Page title (searchable)
  description: string;           // Page description (searchable, full-text)
  category: string;              // Page category (filterable)
  tags: string[];                // Page tags (searchable)
  
  // Media Fields
  coverPhoto: string;            // Cover photo URL
  logo: string;                  // Page logo URL
  
  // Metadata Fields
  createdAt: number;             // Creation timestamp
  updatedAt: number;             // Last update timestamp
  
  // Engagement Fields (Ranking)
  followers: number;             // Follower count (ranking)
  likes: number;                 // Like count (ranking)
  posts: number;                 // Post count (ranking)
  engagement: number;            // Calculated engagement score
  
  // Location Fields
  location?: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  
  // Ranking Fields
  relevanceScore: number;        // Search relevance (0-100)
  trendingScore: number;         // Trending indicator (0-100)
  
  // Relationships
  relatedPageIds: string[];      // Related page IDs
  relatedUserIds: string[];      // Related user IDs
}
```

### Search Fields
- **Full-Text:** title, description, tags, category
- **Keyword:** creatorName, location
- **Facets:** category, location

### Ranking Fields
- Primary: followers, engagement
- Secondary: posts, likes
- Tertiary: trendingScore

---

## 5. Groups Index

### Overview
Indexes community groups for group discovery.

### Index Schema

```typescript
interface GroupsIndex {
  // Core Fields
  id: string;                    // Unique group ID
  type: 'group';                 // Content type
  creatorId: string;             // Creator user ID
  creatorName: string;           // Creator name
  
  // Group Fields
  name: string;                  // Group name (searchable)
  description: string;           // Group description (searchable, full-text)
  category: string;              // Group category (filterable)
  tags: string[];                // Group tags (searchable)
  
  // Media Fields
  coverPhoto: string;            // Cover photo URL
  icon: string;                  // Group icon URL
  
  // Metadata Fields
  createdAt: number;             // Creation timestamp
  updatedAt: number;             // Last update timestamp
  
  // Engagement Fields (Ranking)
  members: number;               // Member count (ranking)
  posts: number;                 // Post count (ranking)
  engagement: number;            // Calculated engagement score
  
  // Privacy Fields
  isPublic: boolean;             // Public/private flag
  
  // Location Fields
  location?: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  
  // Ranking Fields
  relevanceScore: number;        // Search relevance (0-100)
  trendingScore: number;         // Trending indicator (0-100)
  
  // Relationships
  relatedGroupIds: string[];     // Related group IDs
}
```

### Search Fields
- **Full-Text:** name, description, tags, category
- **Keyword:** creatorName, location
- **Facets:** category, isPublic, location

### Ranking Fields
- Primary: members, engagement
- Secondary: posts
- Tertiary: trendingScore

---

## 6. Videos Index

### Overview
Indexes video content for video discovery.

### Index Schema

```typescript
interface VideosIndex {
  // Core Fields
  id: string;                    // Unique video ID
  type: 'video';                 // Content type
  userId: string;                // Creator user ID
  userName: string;              // Creator name (searchable)
  
  // Video Fields
  title: string;                 // Video title (searchable)
  description: string;           // Video description (searchable, full-text)
  tags: string[];                // Video tags (searchable)
  hashtags: string[];            // Hashtags (searchable)
  
  // Video Metadata
  duration: number;              // Video duration in seconds
  thumbnail: string;             // Thumbnail URL
  videoUrl: string;              // Video URL
  
  // Metadata Fields
  createdAt: number;             // Creation timestamp
  updatedAt: number;             // Last update timestamp
  
  // Engagement Fields (Ranking)
  views: number;                 // View count (ranking)
  likes: number;                 // Like count (ranking)
  comments: number;              // Comment count (ranking)
  shares: number;                // Share count (ranking)
  engagement: number;            // Calculated engagement score
  
  // Content Fields
  language: string;              // Video language
  category: string;              // Video category (filterable)
  
  // Ranking Fields
  relevanceScore: number;        // Search relevance (0-100)
  trendingScore: number;         // Trending indicator (0-100)
  qualityScore: number;          // Video quality (0-100)
  
  // Relationships
  relatedVideoIds: string[];     // Related video IDs
}
```

### Search Fields
- **Full-Text:** title, description, tags, hashtags
- **Keyword:** userName, category, language
- **Facets:** category, language, duration

### Ranking Fields
- Primary: views, engagement
- Secondary: likes, comments
- Tertiary: trendingScore

---

## 7. Arts & Culture Index

### Overview
Indexes arts, culture, and creative content for discovery.

### Index Schema

```typescript
interface ArtsIndex {
  // Core Fields
  id: string;                    // Unique content ID
  type: 'art';                   // Content type
  creatorId: string;             // Creator user ID
  creatorName: string;           // Creator name (searchable)
  
  // Content Fields
  title: string;                 // Content title (searchable)
  description: string;           // Content description (searchable, full-text)
  category: string;              // Art category (filterable)
  subcategory: string;           // Art subcategory (filterable)
  tags: string[];                // Art tags (searchable)
  
  // Media Fields
  imageUrls: string[];           // Art images
  videoUrls: string[];           // Art videos
  
  // Metadata Fields
  createdAt: number;             // Creation timestamp
  updatedAt: number;             // Last update timestamp
  
  // Engagement Fields (Ranking)
  views: number;                 // View count (ranking)
  likes: number;                 // Like count (ranking)
  favorites: number;             // Favorite count (ranking)
  shares: number;                // Share count (ranking)
  engagement: number;            // Calculated engagement score
  
  // Marketplace Fields (if for sale)
  isForSale: boolean;            // For sale flag
  price?: number;                // Price if for sale
  
  // Location Fields
  location?: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  
  // Ranking Fields
  relevanceScore: number;        // Search relevance (0-100)
  trendingScore: number;         // Trending indicator (0-100)
  qualityScore: number;          // Content quality (0-100)
  
  // Relationships
  relatedArtIds: string[];       // Related art IDs
  relatedCreatorIds: string[];   // Related creator IDs
}
```

### Search Fields
- **Full-Text:** title, description, tags, category
- **Keyword:** creatorName, location
- **Facets:** category, subcategory, isForSale, location

### Ranking Fields
- Primary: engagement (likes + favorites + views)
- Secondary: views, shares
- Tertiary: qualityScore

---

## Index Relationships

### Cross-Index Navigation

```
Posts
  ↓ userId → Users
  ↓ mentions → Users
  ↓ relatedPostIds → Posts

Products
  ↓ sellerId → Users
  ↓ relatedProductIds → Products

Users
  ↓ relatedUserIds → Users

Pages
  ↓ creatorId → Users
  ↓ relatedPageIds → Pages

Groups
  ↓ creatorId → Users
  ↓ relatedGroupIds → Groups

Videos
  ↓ userId → Users
  ↓ relatedVideoIds → Videos

Arts
  ↓ creatorId → Users
  ↓ relatedArtIds → Arts
```

---

## Unified Search Query

### Query Structure

```typescript
interface SearchQuery {
  q: string;                     // Search query
  type?: string;                 // Content type filter (optional)
  filters?: {
    category?: string;
    language?: string;
    dateRange?: [number, number];
    priceRange?: [number, number];
    rating?: number;
    location?: {
      latitude: number;
      longitude: number;
      radius: number;
    };
  };
  sort?: 'relevance' | 'recent' | 'popular' | 'trending';
  limit?: number;                // Results per page (default: 20)
  offset?: number;               // Pagination offset (default: 0)
}
```

### Response Structure

```typescript
interface SearchResponse {
  query: string;
  total: number;
  results: Array<
    PostsIndex | ProductsIndex | UsersIndex | PagesIndex | GroupsIndex | VideosIndex | ArtsIndex
  >;
  facets: {
    types: Array<{ type: string; count: number }>;
    categories: Array<{ category: string; count: number }>;
    languages: Array<{ language: string; count: number }>;
  };
  suggestions: string[];         // Query suggestions
  executionTime: number;         // Query execution time (ms)
}
```

---

## Performance Targets

| Metric | Target | Status |
|--------|--------|--------|
| Query Latency (p95) | <500ms | 🔄 |
| Index Size | <1GB | 🔄 |
| Indexing Latency | <5s | 🔄 |
| Query Throughput | >1000 QPS | 🔄 |
| Relevance Score | >0.85 | 🔄 |

---

## Implementation Notes

1. **Unified Index:** All content types in single index with type discrimination
2. **Field Naming:** Consistent naming across all indexes for easier querying
3. **Ranking:** Engagement-based ranking with type-specific adjustments
4. **Relationships:** Cross-index relationships for related content discovery
5. **Scalability:** Schema supports growth from 10K to 100M+ documents

---

**Schema Version:** 1.0  
**Last Updated:** June 21, 2026  
**Status:** ✅ Ready for Implementation
