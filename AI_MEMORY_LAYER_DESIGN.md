# AI MEMORY LAYER DESIGN

**Project:** Sonesaye Social Media Platform  
**Phase:** Milestone 2, Phase 4 - Ask Sonesaye AI  
**Document Version:** 1.0

---

## Executive Summary

The AI Memory Layer captures and stores user behavioral signals, interests, and preferences to power personalized recommendations, search results, and content discovery. This layer operates with privacy-first principles, transparent data handling, and user control.

**Core Components:** User Interest Profile, Behavior Tracking, Recommendation Signals, Privacy Controls

**Data Retention:** 24 months with user-configurable policies

---

## 1. User Interest Profile

### Overview
Comprehensive profile of user interests, preferences, and affinities built from behavioral signals.

### Data Structure

```typescript
interface UserInterestProfile {
  userId: string;
  lastUpdated: number;
  
  // Interest Categories (0-100 score)
  interests: {
    // Social Interests
    social: {
      entertainment: number;
      news: number;
      education: number;
      technology: number;
      business: number;
      lifestyle: number;
      sports: number;
      health: number;
      travel: number;
      food: number;
      fashion: number;
      arts: number;
      gaming: number;
      music: number;
      other: number;
    };
    
    // Marketplace Interests
    marketplace: {
      electronics: number;
      fashion: number;
      home: number;
      beauty: number;
      sports: number;
      books: number;
      toys: number;
      food: number;
      automotive: number;
      other: number;
    };
  };
  
  // Content Preferences
  preferences: {
    contentTypes: {
      text: number;           // Text posts preference
      images: number;         // Image posts preference
      videos: number;         // Video posts preference
      reels: number;          // Reels preference
      live: number;           // Live streams preference
    };
    
    engagementStyle: {
      passive: number;        // Passive consumption
      interactive: number;    // Comments, reactions
      sharing: number;        // Sharing content
      creating: number;       // Creating content
    };
    
    timePreference: {
      morning: number;        // 6am-12pm
      afternoon: number;      // 12pm-6pm
      evening: number;        // 6pm-12am
      night: number;          // 12am-6am
    };
  };
  
  // User Segments
  segments: {
    userType: 'creator' | 'consumer' | 'hybrid';
    engagementLevel: 'low' | 'medium' | 'high' | 'very_high';
    spendingLevel: 'low' | 'medium' | 'high' | 'very_high';
    trustLevel: 'low' | 'medium' | 'high';
  };
  
  // Topic Affinities
  topicAffinities: Array<{
    topic: string;
    score: number;          // 0-100
    frequency: number;      // How often engaged
    recency: number;        // Days since last engagement
  }>;
  
  // Creator Affinities
  creatorAffinities: Array<{
    creatorId: string;
    score: number;          // 0-100
    followStatus: 'following' | 'not_following';
    engagement: number;     // Engagement with creator's content
  }>;
  
  // Brand Affinities (Marketplace)
  brandAffinities: Array<{
    brandId: string;
    score: number;          // 0-100
    purchaseHistory: number;
    engagement: number;
  }>;
  
  // Metadata
  metadata: {
    createdAt: number;
    lastUpdated: number;
    version: number;
    confidence: number;     // 0-100 confidence in profile
  };
}
```

### Interest Scoring Algorithm

```
Interest Score = (
  (View Count × 0.1) +
  (Like Count × 0.3) +
  (Comment Count × 0.4) +
  (Share Count × 0.5) +
  (Time Spent × 0.2) +
  (Click-Through Rate × 0.3)
) / Total Interactions

Score Range: 0-100
Update Frequency: Real-time (with batching)
Decay: 10% per month (older signals weighted less)
```

---

## 2. Search History Storage

### Overview
Stores user search queries with context, results, and engagement for personalization.

### Data Structure

```typescript
interface SearchHistoryEntry {
  id: string;
  userId: string;
  
  // Query Information
  query: string;
  queryType: 'text' | 'voice' | 'image';
  queryLanguage: string;
  
  // Search Context
  context: {
    timestamp: number;
    device: 'mobile' | 'tablet' | 'desktop';
    location?: {
      latitude: number;
      longitude: number;
    };
    sessionId: string;
  };
  
  // Search Results
  results: {
    resultCount: number;
    resultTypes: string[];  // ['post', 'product', 'user', ...]
    topResults: Array<{
      id: string;
      type: string;
      rank: number;
      clicked: boolean;
      timeSpent: number;
    }>;
  };
  
  // User Engagement
  engagement: {
    resultClicked: boolean;
    resultSaved: boolean;
    resultShared: boolean;
    timeToFirstClick: number;
    totalTimeSpent: number;
  };
  
  // Metadata
  metadata: {
    successful: boolean;    // Did user find what they wanted?
    refined: boolean;       // Did user refine the search?
    refinedQuery?: string;
  };
}

interface SearchHistory {
  userId: string;
  entries: SearchHistoryEntry[];
  
  // Aggregated Statistics
  stats: {
    totalSearches: number;
    uniqueQueries: number;
    successRate: number;    // % of successful searches
    avgTimePerSearch: number;
    topQueries: Array<{
      query: string;
      count: number;
      successRate: number;
    }>;
  };
}
```

### Storage Policy
- **Retention:** 24 months
- **Archival:** Older than 12 months moved to cold storage
- **Deletion:** User can delete all history or specific entries
- **Export:** User can export all search history

---

## 3. Marketplace Behavior Tracking

### Overview
Tracks user shopping behavior, purchase history, and marketplace preferences.

### Data Structure

```typescript
interface MarketplaceBehavior {
  userId: string;
  
  // Browse Behavior
  browsing: {
    totalBrowses: number;
    avgTimePerBrowse: number;
    favoriteCategories: string[];
    browseFrequency: {
      daily: number;
      weekly: number;
      monthly: number;
    };
  };
  
  // Search Behavior
  searching: {
    totalSearches: number;
    topSearchQueries: string[];
    searchSuccessRate: number;
  };
  
  // Purchase History
  purchases: Array<{
    id: string;
    productId: string;
    sellerId: string;
    category: string;
    price: number;
    timestamp: number;
    rating?: number;
    review?: string;
  }>;
  
  // Cart Behavior
  cart: {
    totalAdditions: number;
    totalRemovals: number;
    avgCartValue: number;
    abandonedCarts: number;
    conversionRate: number;
  };
  
  // Wishlist / Favorites
  favorites: Array<{
    productId: string;
    addedAt: number;
    purchased: boolean;
  }>;
  
  // Seller Preferences
  sellerPreferences: Array<{
    sellerId: string;
    purchases: number;
    avgRating: number;
    trustScore: number;
  }>;
  
  // Price Sensitivity
  priceSensitivity: {
    avgPriceRange: [number, number];
    discountSensitivity: number;  // 0-100
    priceAlertCount: number;
  };
  
  // Shipping Preferences
  shippingPreferences: {
    preferredShipping: 'standard' | 'express' | 'overnight';
    maxShippingCost: number;
    freeShippingPreference: boolean;
  };
  
  // Metadata
  metadata: {
    totalSpent: number;
    totalOrders: number;
    avgOrderValue: number;
    lastPurchase: number;
    customerLifetimeValue: number;
  };
}
```

### Tracking Events
- Product view (category, price, seller)
- Product search
- Add to cart
- Remove from cart
- Wishlist add/remove
- Purchase
- Review/rating
- Return
- Refund

---

## 4. Social Behavior Tracking

### Overview
Tracks user social interactions, content consumption, and engagement patterns.

### Data Structure

```typescript
interface SocialBehavior {
  userId: string;
  
  // Content Consumption
  consumption: {
    totalPostsViewed: number;
    avgTimePerPost: number;
    contentTypesPreferred: {
      text: number;
      image: number;
      video: number;
      reel: number;
      live: number;
    };
    topicPreferences: Array<{
      topic: string;
      viewCount: number;
      engagementRate: number;
    }>;
  };
  
  // Engagement Patterns
  engagement: {
    totalLikes: number;
    totalComments: number;
    totalShares: number;
    totalSaves: number;
    avgEngagementPerPost: number;
    engagementRate: number;  // % of viewed posts engaged with
  };
  
  // Creation Behavior
  creation: {
    totalPostsCreated: number;
    avgEngagementPerOwnPost: number;
    contentTypeDistribution: {
      text: number;
      image: number;
      video: number;
      reel: number;
    };
    postingFrequency: number;  // posts per week
    bestPerformingTopic: string;
  };
  
  // Social Network
  network: {
    followers: number;
    following: number;
    mutualConnections: number;
    groupMemberships: number;
    pageFollows: number;
  };
  
  // Creator Affinity
  creatorAffinities: Array<{
    creatorId: string;
    following: boolean;
    viewCount: number;
    engagementCount: number;
    affinity: number;  // 0-100
  }>;
  
  // Hashtag Preferences
  hashtagPreferences: Array<{
    hashtag: string;
    viewCount: number;
    engagementCount: number;
    frequency: number;
  }>;
  
  // Time Preferences
  timePreferences: {
    mostActiveTime: string;  // e.g., "evening"
    mostActiveDays: string[];
    avgSessionDuration: number;
    sessionsPerDay: number;
  };
}
```

### Tracking Events
- Post view
- Like/unlike
- Comment
- Share
- Save
- Post creation
- Follow/unfollow
- Group join/leave
- Page follow/unfollow

---

## 5. Recommendation Signals

### Overview
Aggregated signals used by recommendation engine to generate personalized recommendations.

### Data Structure

```typescript
interface RecommendationSignals {
  userId: string;
  
  // Collaborative Filtering Signals
  collaborative: {
    similarUsers: Array<{
      userId: string;
      similarity: number;  // 0-100
    }>;
    userClusters: string[];  // User segment IDs
  };
  
  // Content-Based Signals
  contentBased: {
    preferredCategories: Array<{
      category: string;
      score: number;  // 0-100
    }>;
    preferredTopics: Array<{
      topic: string;
      score: number;  // 0-100
    }>;
    contentTypeAffinities: {
      text: number;
      image: number;
      video: number;
      reel: number;
    };
  };
  
  // Social Graph Signals
  socialGraph: {
    friendActivity: Array<{
      friendId: string;
      recentActivity: string;
      timestamp: number;
    }>;
    influencerFollows: Array<{
      influencerId: string;
      engagement: number;
    }>;
  };
  
  // Marketplace Signals
  marketplace: {
    purchaseHistory: Array<{
      category: string;
      frequency: number;
      avgPrice: number;
    }>;
    browsedCategories: Array<{
      category: string;
      frequency: number;
    }>;
    wishlistItems: Array<{
      productId: string;
      category: string;
      addedAt: number;
    }>;
  };
  
  // Trending Signals
  trending: {
    trendingTopics: Array<{
      topic: string;
      trendingScore: number;
      userAffinity: number;
    }>;
    viralContent: Array<{
      contentId: string;
      viralScore: number;
      userRelevance: number;
    }>;
  };
  
  // Contextual Signals
  contextual: {
    currentLocation?: {
      latitude: number;
      longitude: number;
    };
    device: 'mobile' | 'tablet' | 'desktop';
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    dayOfWeek: number;  // 0-6
  };
}
```

---

## 6. Privacy Controls

### Overview
User-centric privacy controls with transparency and data minimization.

### Data Structure

```typescript
interface PrivacyControls {
  userId: string;
  
  // Data Collection Preferences
  dataCollection: {
    trackBrowsingHistory: boolean;
    trackSearchHistory: boolean;
    trackPurchaseHistory: boolean;
    trackLocationData: boolean;
    trackDeviceInfo: boolean;
    allowThirdPartySharing: boolean;
  };
  
  // Personalization Preferences
  personalization: {
    enableRecommendations: boolean;
    enablePersonalizedAds: boolean;
    enableSearchPersonalization: boolean;
    enableContentPersonalization: boolean;
  };
  
  // Data Retention Policies
  retention: {
    searchHistoryRetention: number;      // days (default: 730)
    browsingHistoryRetention: number;    // days (default: 730)
    purchaseHistoryRetention: number;    // days (default: 730)
    interactionHistoryRetention: number; // days (default: 730)
  };
  
  // Data Access
  dataAccess: {
    canViewProfile: boolean;
    canViewInterests: boolean;
    canViewSearchHistory: boolean;
    canViewBehavior: boolean;
  };
  
  // Data Deletion
  dataDeletion: {
    deleteSearchHistory: boolean;
    deleteBrowsingHistory: boolean;
    deletePurchaseHistory: boolean;
    deleteAllPersonalData: boolean;
  };
  
  // Transparency
  transparency: {
    showRecommendationReason: boolean;
    showDataUsage: boolean;
    showThirdPartyAccess: boolean;
  };
  
  // Metadata
  metadata: {
    createdAt: number;
    lastUpdated: number;
    consentVersion: number;
  };
}
```

### Privacy Principles

1. **Data Minimization:** Collect only necessary data
2. **Transparency:** Clear communication about data usage
3. **User Control:** Users control their data
4. **Purpose Limitation:** Data used only for stated purposes
5. **Storage Limitation:** Data deleted after retention period
6. **Security:** Data encrypted at rest and in transit
7. **Compliance:** GDPR, CCPA, and local regulations

---

## 7. Data Retention Policy

### Retention Schedule

| Data Type | Retention Period | Archival | Deletion |
|-----------|-----------------|----------|----------|
| Search History | 24 months | 12 months | Auto-delete |
| Browsing History | 24 months | 12 months | Auto-delete |
| Purchase History | 36 months | 24 months | User request |
| Interaction History | 24 months | 12 months | Auto-delete |
| Interest Profile | Indefinite | N/A | User request |
| Behavior Signals | 24 months | 12 months | Auto-delete |

### Deletion Process

1. **User Initiates:** User requests data deletion via privacy settings
2. **Confirmation:** System confirms deletion request
3. **Execution:** Data marked for deletion
4. **Verification:** Deletion verified across all systems
5. **Notification:** User notified of completion

### Data Anonymization

After retention period expires:
1. Personally identifiable information removed
2. Data aggregated for analytics
3. Stored in anonymized format
4. Retained for 12 additional months

---

## 8. Implementation Architecture

### Data Flow

```
User Action
    ↓
Event Capture
    ↓
Privacy Check (User Consent?)
    ↓
Data Processing
    ↓
Signal Generation
    ↓
Recommendation Engine
    ↓
Personalized Results
```

### Storage Architecture

```
Real-Time Layer (Redis)
  ↓ (Hot data, <24 hours)
  ↓
Primary Storage (PostgreSQL)
  ↓ (Active data, <12 months)
  ↓
Archive Storage (S3)
  ↓ (Cold data, 12-24 months)
  ↓
Deletion (Auto-purge after retention)
```

### Processing Pipeline

```
Event Stream (Kafka)
    ↓
Stream Processor (Flink/Spark)
    ↓
Signal Generator
    ↓
Recommendation Engine
    ↓
Cache Layer (Redis)
    ↓
API Response
```

---

## 9. Performance Targets

| Metric | Target | Status |
|--------|--------|--------|
| Interest Profile Update | <5s | 🔄 |
| Signal Generation | <1s | 🔄 |
| Recommendation Latency | <500ms | 🔄 |
| Data Retention Compliance | 100% | 🔄 |
| Privacy Control Enforcement | 100% | 🔄 |

---

## 10. Security Considerations

1. **Encryption:** AES-256 for data at rest, TLS 1.3 for data in transit
2. **Access Control:** Role-based access control (RBAC)
3. **Audit Logging:** All data access logged and audited
4. **Data Anonymization:** PII removed where possible
5. **Compliance:** GDPR, CCPA, LGPD compliant

---

**Design Version:** 1.0  
**Last Updated:** June 21, 2026  
**Status:** ✅ Ready for Implementation
