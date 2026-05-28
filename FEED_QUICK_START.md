# 🚀 Feed System Quick Start

## 5-Minute Setup

### 1. Database Setup

```bash
# Create database
createdb myanmarecommerce_social

# Run migrations
pnpm drizzle-kit generate
pnpm drizzle-kit migrate

# Apply feed optimization indexes
psql myanmarecommerce_social < drizzle/migrations/0002_feed_optimization.sql
```

### 2. Redis Setup

```bash
# Docker
docker run -d -p 6379:6379 redis:7-alpine

# Or Homebrew
brew install redis
redis-server
```

### 3. Environment Variables

```bash
# .env
DATABASE_URL=postgresql://user:password@localhost:5432/myanmarecommerce_social
REDIS_URL=redis://localhost:6379
NODE_ENV=development
```

### 4. Start Services

```bash
# Terminal 1: Backend
pnpm run dev

# Terminal 2: Frontend
pnpm run dev:client

# Terminal 3: Go ranking service (optional)
cd services/feed-ranking-service
go run main.go
```

### 5. Test Feed APIs

```bash
# Get following feed
curl -X POST http://localhost:3000/api/trpc/feed.getFollowingFeed \
  -H "Content-Type: application/json" \
  -d '{"limit": 20, "offset": 0}'

# Get trending feed
curl -X POST http://localhost:3000/api/trpc/feed.getTrendingFeed \
  -H "Content-Type: application/json" \
  -d '{"limit": 20, "offset": 0, "timeframe": "day"}'
```

---

## Component Usage

### Frontend

```typescript
import InfiniteFeed from '@/components/Feed/InfiniteFeed';

export default function FeedPage() {
  return (
    <div>
      <InfiniteFeed feedType="following" pageSize={20} />
    </div>
  );
}
```

### Backend

```typescript
// Get feed
const feed = await generateFollowingFeed(userId, 50, 0);

// Track view
await trackPostView(userId, postId, timeSpent);

// Refresh cache
await invalidateFeedCache(userId, 'following');
```

---

## Key Files

| File | Purpose |
|------|---------|
| `server/services/feed-scoring.service.ts` | Feed algorithms |
| `server/services/redis-cache.service.ts` | Caching layer |
| `server/routers/feed.router.ts` | tRPC APIs |
| `client/src/components/Feed/InfiniteFeed.tsx` | Frontend component |
| `services/feed-ranking-service/main.go` | Go ranking service |
| `drizzle/migrations/0002_feed_optimization.sql` | Database indexes |

---

## Common Commands

```bash
# Check database
psql myanmarecommerce_social -c "SELECT COUNT(*) FROM posts;"

# Monitor Redis
redis-cli --stat

# View logs
tail -f .manus-logs/devserver.log

# Run tests
pnpm test

# Build for production
pnpm build
```

---

## Performance Tips

1. **Enable caching**: Redis TTL = 1 hour
2. **Use indexes**: Apply 0002_feed_optimization.sql
3. **Batch updates**: Update engagement every 5 minutes
4. **Monitor metrics**: Track feed generation time
5. **Scale horizontally**: Add more database replicas

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Slow feed | Check Redis connection, add indexes |
| High memory | Reduce cache TTL, clear old data |
| Stale data | Invalidate cache on updates |
| Crashes | Check database connection, logs |

---

## Next Steps

1. ✅ Setup database and Redis
2. ✅ Start backend and frontend
3. ✅ Test feed APIs
4. 📊 Monitor performance
5. 🚀 Deploy to production

See `FEED_SYSTEM_GUIDE.md` for detailed documentation.
