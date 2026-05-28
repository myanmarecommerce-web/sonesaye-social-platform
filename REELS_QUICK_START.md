# 🚀 Reels System Quick Start

## 5-Minute Setup

### 1. Install FFmpeg

```bash
# macOS
brew install ffmpeg

# Ubuntu
sudo apt-get install ffmpeg

# Verify
ffmpeg -version
```

### 2. Install Dependencies

```bash
pnpm install
pnpm add bull ioredis
pnpm add -D @types/bull
```

### 3. Database Setup

```bash
# Generate migrations
pnpm drizzle-kit generate

# Apply migrations
pnpm drizzle-kit migrate
```

### 4. Environment Variables

```bash
# .env
DATABASE_URL=postgresql://user:password@localhost:5432/myanmarecommerce_social
REDIS_URL=redis://localhost:6379
TEMP_DIR=/tmp/video-processing
OUTPUT_DIR=/tmp/video-output
NODE_ENV=development
```

### 5. Start Services

```bash
# Terminal 1: Backend
pnpm run dev

# Terminal 2: Frontend
pnpm run dev:client
```

### 6. Test Upload

```bash
# Navigate to /reels page
# Select a video file
# Click upload
# Monitor queue progress
```

---

## Key Components

| Component | Location | Purpose |
|-----------|----------|---------|
| VerticalReelScroll | `client/src/components/Reels/VerticalReelScroll.tsx` | Full-screen scroll |
| ReelCard | `client/src/components/Reels/ReelCard.tsx` | Video player |
| Transcoding Service | `server/services/video-transcoding.service.ts` | FFmpeg pipeline |
| Queue Service | `server/services/video-queue.service.ts` | Job processing |
| Reels Router | `server/routers/reels.router.ts` | tRPC APIs |

---

## Common Commands

```bash
# Check FFmpeg
ffmpeg -version

# Monitor Redis
redis-cli --stat

# Check database
psql myanmarecommerce_social -c "SELECT COUNT(*) FROM reels;"

# View logs
tail -f .manus-logs/devserver.log

# Run tests
pnpm test

# Build for production
pnpm build
```

---

## API Endpoints

```bash
# Upload reel
curl -X POST http://localhost:3000/api/trpc/reels.uploadReel \
  -H "Content-Type: application/json" \
  -d '{"title":"My Reel","description":"Test"}'

# List reels
curl http://localhost:3000/api/trpc/reels.listReels

# Like reel
curl -X POST http://localhost:3000/api/trpc/reels.likeReel \
  -H "Content-Type: application/json" \
  -d '{"reelId":"uuid"}'
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| FFmpeg not found | Install FFmpeg, add to PATH |
| Redis connection error | Start Redis: `redis-server` |
| Database error | Run migrations: `pnpm drizzle-kit migrate` |
| Slow processing | Increase queue workers, check disk space |
| Video not playing | Check HLS playlist, verify CDN access |

---

## Performance Tips

1. ✅ Use HLS adaptive streaming
2. ✅ Cache aggressively (Redis)
3. ✅ Monitor queue health
4. ✅ Optimize thumbnails
5. ✅ Use CDN for delivery

---

## Next Steps

1. ✅ Setup database and Redis
2. ✅ Install FFmpeg
3. ✅ Start backend and frontend
4. ✅ Test video upload
5. 📊 Monitor performance
6. 🚀 Deploy to production

See `REELS_SYSTEM_GUIDE.md` for detailed documentation.
