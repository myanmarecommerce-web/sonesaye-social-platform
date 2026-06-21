# ASK SONESAYE API GATEWAY

**Project:** Sonesaye Social Media Platform  
**Phase:** Milestone 2, Phase 4 - Ask Sonesaye AI  
**Document Version:** 1.0

---

## Executive Summary

The Ask Sonesaye API Gateway provides a unified, single entry point for all Sonesaye services. This architecture enables seamless integration across Posts, Marketplace, Users, Pages, Groups, Videos, Arts & Culture, and future services (Chat, Wallet, Business Suite, Live Shopping) while maintaining security, rate limiting, and consistent API contracts.

**Design Pattern:** API Gateway Pattern with Service Routing  
**Services:** 7 current + 4 future services  
**Scalability:** Supports 10K to 100M+ users

---

## 1. Gateway Architecture Overview

### High-Level Architecture

```
Client Request
    ↓
API Gateway
    ├─→ Authentication Layer
    ├─→ Rate Limiting Layer
    ├─→ Request Validation
    ├─→ Service Router
    └─→ Response Aggregation
        ↓
    Service Layer
    ├─→ Posts Service
    ├─→ Marketplace Service
    ├─→ Users Service
    ├─→ Pages Service
    ├─→ Groups Service
    ├─→ Videos Service
    ├─→ Arts Service
    ├─→ Chat Service (Future)
    ├─→ Wallet Service (Future)
    ├─→ Business Suite Service (Future)
    └─→ Live Shopping Service (Future)
        ↓
    Data Layer
    ├─→ PostgreSQL
    ├─→ Redis
    ├─→ Search Index
    └─→ File Storage
        ↓
    Response
```

### Gateway Responsibilities

1. **Request Routing:** Route requests to appropriate service
2. **Authentication:** Verify user identity and permissions
3. **Rate Limiting:** Enforce rate limits per user/endpoint
4. **Request Validation:** Validate request format and parameters
5. **Response Aggregation:** Combine responses from multiple services
6. **Error Handling:** Standardize error responses
7. **Logging & Monitoring:** Track all requests and responses
8. **Caching:** Cache responses for improved performance

---

## 2. Service Routing

### Service Endpoints

```typescript
interface ServiceRouting {
  // Posts Service
  posts: {
    path: '/api/ask/posts',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    endpoints: [
      'GET /api/ask/posts - List posts',
      'POST /api/ask/posts - Create post',
      'GET /api/ask/posts/:id - Get post',
      'PUT /api/ask/posts/:id - Update post',
      'DELETE /api/ask/posts/:id - Delete post',
      'POST /api/ask/posts/:id/like - Like post',
      'POST /api/ask/posts/:id/comment - Comment on post'
    ]
  };
  
  // Marketplace Service
  marketplace: {
    path: '/api/ask/marketplace',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    endpoints: [
      'GET /api/ask/marketplace/products - List products',
      'POST /api/ask/marketplace/products - Create product',
      'GET /api/ask/marketplace/products/:id - Get product',
      'PUT /api/ask/marketplace/products/:id - Update product',
      'DELETE /api/ask/marketplace/products/:id - Delete product',
      'POST /api/ask/marketplace/orders - Create order',
      'GET /api/ask/marketplace/orders/:id - Get order'
    ]
  };
  
  // Users Service
  users: {
    path: '/api/ask/users',
    methods: ['GET', 'POST', 'PUT'],
    endpoints: [
      'GET /api/ask/users/:id - Get user profile',
      'PUT /api/ask/users/:id - Update profile',
      'POST /api/ask/users/:id/follow - Follow user',
      'POST /api/ask/users/:id/unfollow - Unfollow user',
      'GET /api/ask/users/:id/followers - List followers',
      'GET /api/ask/users/:id/following - List following'
    ]
  };
  
  // Pages Service
  pages: {
    path: '/api/ask/pages',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    endpoints: [
      'GET /api/ask/pages - List pages',
      'POST /api/ask/pages - Create page',
      'GET /api/ask/pages/:id - Get page',
      'PUT /api/ask/pages/:id - Update page',
      'DELETE /api/ask/pages/:id - Delete page'
    ]
  };
  
  // Groups Service
  groups: {
    path: '/api/ask/groups',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    endpoints: [
      'GET /api/ask/groups - List groups',
      'POST /api/ask/groups - Create group',
      'GET /api/ask/groups/:id - Get group',
      'PUT /api/ask/groups/:id - Update group',
      'DELETE /api/ask/groups/:id - Delete group',
      'POST /api/ask/groups/:id/join - Join group',
      'POST /api/ask/groups/:id/leave - Leave group'
    ]
  };
  
  // Videos Service
  videos: {
    path: '/api/ask/videos',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    endpoints: [
      'GET /api/ask/videos - List videos',
      'POST /api/ask/videos - Upload video',
      'GET /api/ask/videos/:id - Get video',
      'PUT /api/ask/videos/:id - Update video',
      'DELETE /api/ask/videos/:id - Delete video'
    ]
  };
  
  // Arts & Culture Service
  arts: {
    path: '/api/ask/arts',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    endpoints: [
      'GET /api/ask/arts - List art',
      'POST /api/ask/arts - Create art',
      'GET /api/ask/arts/:id - Get art',
      'PUT /api/ask/arts/:id - Update art',
      'DELETE /api/ask/arts/:id - Delete art'
    ]
  };
  
  // Chat Service (Future)
  chat: {
    path: '/api/ask/chat',
    methods: ['GET', 'POST'],
    endpoints: [
      'GET /api/ask/chat/conversations - List conversations',
      'POST /api/ask/chat/messages - Send message',
      'GET /api/ask/chat/messages/:id - Get messages'
    ]
  };
  
  // Wallet Service (Future)
  wallet: {
    path: '/api/ask/wallet',
    methods: ['GET', 'POST'],
    endpoints: [
      'GET /api/ask/wallet/balance - Get balance',
      'POST /api/ask/wallet/transfer - Transfer funds',
      'GET /api/ask/wallet/transactions - List transactions'
    ]
  };
  
  // Business Suite Service (Future)
  business: {
    path: '/api/ask/business',
    methods: ['GET', 'POST', 'PUT'],
    endpoints: [
      'GET /api/ask/business/analytics - Get analytics',
      'POST /api/ask/business/campaigns - Create campaign',
      'GET /api/ask/business/reports - Get reports'
    ]
  };
  
  // Live Shopping Service (Future)
  liveShopping: {
    path: '/api/ask/live-shopping',
    methods: ['GET', 'POST'],
    endpoints: [
      'GET /api/ask/live-shopping/streams - List streams',
      'POST /api/ask/live-shopping/streams - Create stream',
      'POST /api/ask/live-shopping/purchases - Purchase item'
    ]
  };
}
```

### Request Routing Logic

```typescript
interface RequestRouter {
  route: `
    1. Extract service from request path
    2. Extract endpoint from request path
    3. Look up service handler
    4. Validate endpoint exists
    5. Route to service handler
    6. Return response
  `;
  
  // Routing Table
  routingTable: {
    '/api/ask/posts': 'PostsService',
    '/api/ask/marketplace': 'MarketplaceService',
    '/api/ask/users': 'UsersService',
    '/api/ask/pages': 'PagesService',
    '/api/ask/groups': 'GroupsService',
    '/api/ask/videos': 'VideosService',
    '/api/ask/arts': 'ArtsService',
    '/api/ask/chat': 'ChatService',
    '/api/ask/wallet': 'WalletService',
    '/api/ask/business': 'BusinessService',
    '/api/ask/live-shopping': 'LiveShoppingService'
  };
}
```

---

## 3. Authentication Layer

### Authentication Flow

```
Request with Auth Token
    ↓
Extract Token from Header
    ↓
Validate Token Format
    ↓
Verify Token Signature
    ↓
Check Token Expiration
    ↓
Extract User ID from Token
    ↓
Load User Permissions
    ↓
Check Endpoint Authorization
    ↓
Pass to Service Handler
```

### Token Structure

```typescript
interface AuthToken {
  header: {
    alg: 'HS256';
    typ: 'JWT';
  };
  
  payload: {
    userId: string;
    username: string;
    email: string;
    role: 'user' | 'admin' | 'moderator';
    permissions: string[];
    iat: number;  // Issued at
    exp: number;  // Expiration
    iss: 'sonesaye';
  };
  
  signature: string;
}
```

### Permission Model

```typescript
interface Permissions {
  // Resource Permissions
  posts: {
    create: boolean;
    read: boolean;
    update: boolean;
    delete: boolean;
  };
  
  marketplace: {
    browse: boolean;
    purchase: boolean;
    sell: boolean;
    manage_inventory: boolean;
  };
  
  // Admin Permissions
  admin: {
    manage_users: boolean;
    moderate_content: boolean;
    view_analytics: boolean;
    manage_payments: boolean;
  };
}
```

---

## 4. Rate Limiting Layer

### Rate Limiting Strategy

```typescript
interface RateLimiting {
  // Per-User Rate Limits
  perUser: {
    requests: 1000;      // requests per hour
    window: 3600;        // seconds
  };
  
  // Per-Endpoint Rate Limits
  perEndpoint: {
    'POST /api/ask/posts': {
      requests: 10;
      window: 60;  // 10 posts per minute
    };
    'POST /api/ask/marketplace/orders': {
      requests: 5;
      window: 60;  // 5 orders per minute
    };
    'POST /api/ask/chat/messages': {
      requests: 100;
      window: 60;  // 100 messages per minute
    };
  };
  
  // Burst Allowance
  burst: {
    enabled: true;
    multiplier: 1.5;  // Allow 50% burst
  };
}
```

### Rate Limiting Implementation

```typescript
interface RateLimitingImpl {
  algorithm: `
    1. Extract user ID from token
    2. Check user rate limit (Redis)
    3. Check endpoint rate limit (Redis)
    4. If limit exceeded:
      - Return 429 Too Many Requests
      - Include Retry-After header
    5. If limit not exceeded:
      - Increment counter
      - Set TTL on counter
      - Pass to service
  `;
  
  // Response Headers
  headers: {
    'X-RateLimit-Limit': '1000';
    'X-RateLimit-Remaining': '999';
    'X-RateLimit-Reset': '1234567890';
  };
}
```

---

## 5. Request Validation

### Validation Schema

```typescript
interface RequestValidation {
  // Content-Type Validation
  contentType: `
    if POST/PUT:
      require Content-Type: application/json
  `;
  
  // Payload Validation
  payload: `
    1. Parse JSON
    2. Validate against schema
    3. Check required fields
    4. Validate field types
    5. Validate field formats
    6. Sanitize input
  `;
  
  // Query Parameter Validation
  queryParams: `
    1. Extract query parameters
    2. Validate parameter names
    3. Validate parameter values
    4. Apply defaults
  `;
  
  // Path Parameter Validation
  pathParams: `
    1. Extract path parameters
    2. Validate parameter format
    3. Validate parameter values
  `;
}
```

### Error Responses

```typescript
interface ValidationErrors {
  // 400 Bad Request
  badRequest: {
    status: 400;
    error: 'BAD_REQUEST';
    message: 'Invalid request format';
    details: [
      {
        field: 'title';
        message: 'Title is required';
      }
    ];
  };
  
  // 422 Unprocessable Entity
  unprocessable: {
    status: 422;
    error: 'UNPROCESSABLE_ENTITY';
    message: 'Validation failed';
    details: [
      {
        field: 'email';
        message: 'Invalid email format';
      }
    ];
  };
}
```

---

## 6. Response Aggregation

### Single Service Response

```typescript
interface SingleServiceResponse {
  status: 200;
  data: {
    id: string;
    type: string;
    attributes: {};
  };
  meta: {
    timestamp: number;
    requestId: string;
  };
}
```

### Multi-Service Response

```typescript
interface MultiServiceResponse {
  status: 200;
  data: [
    {
      service: 'posts';
      results: [];
      count: number;
    },
    {
      service: 'marketplace';
      results: [];
      count: number;
    }
  ];
  meta: {
    timestamp: number;
    requestId: string;
    totalResults: number;
  };
}
```

### Error Response

```typescript
interface ErrorResponse {
  status: 400 | 401 | 403 | 404 | 429 | 500;
  error: string;
  message: string;
  requestId: string;
  timestamp: number;
}
```

---

## 7. Logging & Monitoring

### Request Logging

```typescript
interface RequestLogging {
  fields: {
    timestamp: number;
    requestId: string;
    userId: string;
    method: string;
    path: string;
    statusCode: number;
    duration: number;  // milliseconds
    service: string;
    endpoint: string;
    error?: string;
  };
}
```

### Monitoring Metrics

```typescript
interface MonitoringMetrics {
  // Latency
  latency: {
    p50: number;
    p95: number;
    p99: number;
  };
  
  // Throughput
  throughput: {
    requestsPerSecond: number;
    successRate: number;
    errorRate: number;
  };
  
  // Errors
  errors: {
    '4xx': number;
    '5xx': number;
    timeouts: number;
  };
  
  // Rate Limiting
  rateLimiting: {
    limitedRequests: number;
    limitedUsers: number;
  };
}
```

---

## 8. Security Measures

### Security Layers

```typescript
interface SecurityLayers {
  // Layer 1: TLS/SSL
  encryption: 'TLS 1.3';
  
  // Layer 2: Authentication
  authentication: 'JWT with HS256';
  
  // Layer 3: Authorization
  authorization: 'Role-based access control';
  
  // Layer 4: Input Validation
  validation: 'Schema validation + sanitization';
  
  // Layer 5: Rate Limiting
  rateLimiting: 'Per-user + per-endpoint';
  
  // Layer 6: CORS
  cors: {
    allowedOrigins: ['https://sonesaye.com'];
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE'];
    allowedHeaders: ['Content-Type', 'Authorization'];
  };
  
  // Layer 7: API Key Validation
  apiKey: 'Required for service-to-service calls';
  
  // Layer 8: Request Signing
  signing: 'HMAC-SHA256 for sensitive operations';
}
```

---

## 9. Caching Strategy

### Cache Layers

```typescript
interface CachingStrategy {
  // Layer 1: Browser Cache
  browserCache: {
    ttl: 3600;  // 1 hour
    headers: {
      'Cache-Control': 'public, max-age=3600';
    };
  };
  
  // Layer 2: CDN Cache
  cdnCache: {
    ttl: 1800;  // 30 minutes
    regions: ['us', 'eu', 'asia'];
  };
  
  // Layer 3: API Gateway Cache (Redis)
  gatewayCache: {
    ttl: 300;  // 5 minutes
    keyPattern: '{service}:{endpoint}:{userId}:{params}';
  };
  
  // Layer 4: Service Cache
  serviceCache: {
    ttl: 60;  // 1 minute
    keyPattern: '{resource}:{id}';
  };
}
```

### Cache Invalidation

```typescript
interface CacheInvalidation {
  strategy: `
    1. On data mutation (POST/PUT/DELETE)
    2. Invalidate related cache keys
    3. Propagate to all cache layers
    4. Update CDN cache
  `;
  
  // Cache Key Patterns
  patterns: {
    post: 'post:{postId}';
    product: 'product:{productId}';
    user: 'user:{userId}';
    feed: 'feed:{userId}';
    search: 'search:{query}:{userId}';
  };
}
```

---

## 10. Scalability & Performance

### Horizontal Scaling

```typescript
interface HorizontalScaling {
  // Load Balancing
  loadBalancer: {
    algorithm: 'Round-robin with health checks';
    instances: 'Auto-scale 2-100 instances';
    healthCheck: 'Every 10 seconds';
  };
  
  // Service Replication
  services: {
    posts: 'Min 2, Max 50 instances';
    marketplace: 'Min 2, Max 50 instances';
    users: 'Min 2, Max 20 instances';
    search: 'Min 1, Max 10 instances';
  };
}
```

### Performance Targets

| Metric | Target | Status |
|--------|--------|--------|
| Gateway Latency | <50ms | 🔄 |
| P95 Latency | <500ms | 🔄 |
| Throughput | >10,000 RPS | 🔄 |
| Availability | 99.99% | 🔄 |
| Error Rate | <0.1% | 🔄 |

---

## 11. Future Service Integration

### Integration Process

```typescript
interface FutureServiceIntegration {
  process: `
    1. Define service interface
    2. Implement service handlers
    3. Register service in routing table
    4. Add authentication rules
    5. Add rate limiting rules
    6. Add monitoring
    7. Deploy service
    8. Update API documentation
  `;
  
  // Example: Chat Service
  chatService: {
    path: '/api/ask/chat';
    handlers: [
      'getConversations',
      'sendMessage',
      'getMessages',
      'createGroup',
      'addMember'
    ];
    rateLimit: {
      sendMessage: '100 per minute';
      getConversations: '1000 per hour';
    };
  };
}
```

---

## 12. API Documentation

### OpenAPI Specification

```yaml
openapi: 3.0.0
info:
  title: Ask Sonesaye API Gateway
  version: 1.0.0
servers:
  - url: https://api.sonesaye.com/api/ask
paths:
  /posts:
    get:
      summary: List posts
      parameters:
        - name: limit
          in: query
          schema:
            type: integer
            default: 20
        - name: offset
          in: query
          schema:
            type: integer
            default: 0
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PostList'
        '401':
          description: Unauthorized
        '429':
          description: Too Many Requests
```

---

**Design Version:** 1.0  
**Last Updated:** June 21, 2026  
**Status:** ✅ Ready for Implementation
