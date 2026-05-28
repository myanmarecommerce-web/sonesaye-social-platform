# 🎬 TikTok-Style Reels System Guide

## Overview

This document provides comprehensive documentation for the **TikTok-Style Vertical Reels System** - a production-grade video sharing platform with full-screen vertical scroll, auto-play, adaptive streaming, and real-time engagement features.

---

## 📋 Table of Contents

1. [Architecture](#architecture)
2. [Features](#features)
3. [Database Schema](#database-schema)
4. [Backend Services](#backend-services)
5. [Frontend Components](#frontend-components)
6. [Video Processing Pipeline](#video-processing-pipeline)
7. [API Reference](#api-reference)
8. [Setup & Installation](#setup--installation)
9. [Performance Optimization](#performance-optimization)
10. [Deployment](#deployment)

---

## Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                  Frontend (React)                            │
│  - VerticalReelScroll (Full-screen vertical scroll)         │
│  - ReelCard (Video player + engagement UI)                  │
│  - Gesture support (swipe, double tap)                      │
│  - Auto-play & preloading                                   │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  tRPC API Layer                              │
│  - uploadReel                                               │
│  - listReels                                                │
│  - likeReel / saveReel / shareReel                          │
│  - createComment / getComments                              │
│  - trackView                                                │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
┌───────▼──┐  ┌──────▼────┐  ┌───▼──────────┐
│  Redis   │  │PostgreSQL │  │ FFmpeg       │
│ Cache    │  │ Database  │  │ Pipeline     │
└──────────┘  └───────────┘  └──────────────┘
       │
┌──────▼──────────────────────────────────┐
│  Bull Queue Processing                  │
│  - Transcode jobs                       │
│  - Thumbnail generation                 │
│  - Video compression                    │
└─────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────┐
│  CDN / Storage                          │
│  - HLS adaptive streaming               │
│  - Multiple quality variants            │
│  - Thumbnail storage                    │
└─────────────────────────────────────────┘
```

---

## Features

### Frontend Features

✅ **Full-Screen Vertical Scroll**
- Snap scrolling for smooth navigation
- Swipe gestures (up/down)
- Keyboard navigation (arrow keys)
- Mobile-optimized

✅ **Video Player**
- Auto-play when in view
- Mute/unmute toggle
- Play/pause controls
- Adaptive bitrate streaming (HLS)

✅ **Engagement System**
- Double-tap to like
- Like counter
- Comment system
- Share functionality
- Save/bookmark feature

✅ **Gesture Support**
- Swipe up/down for navigation
- Double tap for like
- Tap to play/pause
- Long press for options

### Backend Features

✅ **Video Processing**
- FFmpeg transcoding
- Multiple quality variants (360p-1080p)
- HLS adaptive streaming
- Thumbnail generation
- Video compression

✅ **Queue Processing**
- Bull queue for video jobs
- Priority-based processing
- Retry mechanism
- Progress tracking

✅ **Database**
- 15+ optimized tables
- Engagement tracking
- Comment system
- User interactions
- Analytics

---

## Database Schema

### Core Tables

| Table | Purpose |
|-------|---------|
| `reels` | Main video content |
| `reel_variants` | HLS quality variants |
| `reel_comments` | User comments |
| `reel_likes` | Like tracking |
| `reel_saves` | Save/bookmark tracking |
| `reel_shares` | Share tracking |
| `reel_views` | View analytics |
| `video_processing_jobs` | Queue jobs |
| `reel_hashtags` | Hashtag management |
| `reel_music` | Music library |
| `reel_effects` | Effects library |

### Key Relationships

```
Reels (1) ──→ (Many) ReelVariants
Reels (1) ──→ (Many) ReelComments
Reels (1) ──→ (Many) ReelLikes
Reels (1) ──→ (Many) ReelViews
Reels (1) ──→ (Many) VideoProcessingJobs
```

---

## Backend Services

### Video Transcoding Service

```typescript
// Extract metadata
const metadata = await extractVideoMetadata(filePath);

// Transcode to HLS
const results = await transcodeVideoToHLS(inputPath, reelId);

// Generate thumbnail
const thumbnail = await generateThumbnail(inputPath, timestamp);

// Compress video
await compressVideo(inputPath, outputPath, 'medium');
```

### Queue Processing Service

```typescript
// Add jobs to queue
const transcodeJobId = await addTranscodeJob(reelId, inputPath);
const thumbnailJobId = await addThumbnailJob(reelId, inputPath);
const compressJobId = await addCompressJob(reelId, inputPath);

// Monitor job status
const status = await getJobStatus(jobId, 'transcode');

// Wait for completion
await waitForJobCompletion(jobId, 'transcode');
```

### tRPC Procedures

**Upload Reel**
```typescript
trpc.reels.uploadReel.useMutation({
  title: "My awesome reel",
  description: "Check this out!",
  tags: ["fun", "entertainment"],
  hashtags: ["#reels", "#viral"],
  visibility: "public"
})
```

**List Reels**
```typescript
trpc.reels.listReels.useQuery({
  limit: 20,
  offset: 0,
  search: "dance"
})
```

**Like Reel**
```typescript
trpc.reels.likeReel.useMutation({
  reelId: "uuid"
})
```

---

## Frontend Components

### VerticalReelScroll

Full-screen vertical scrolling container with snap scrolling.

```typescript
<VerticalReelScroll 
  feedType="trending"
  pageSize={5}
/>
```

**Features:**
- Snap scrolling
- Swipe navigation
- Keyboard support
- Navigation indicators
- Auto-load more

### ReelCard

Individual reel video player with engagement UI.

```typescript
<ReelCard 
  reel={reelData}
  isActive={true}
/>
```

**Features:**
- Video player
- Double-tap like
- Engagement buttons
- User info
- Hashtags display

---

## Video Processing Pipeline

### Step 1: Upload
```
User uploads video → Validation → Store temporarily
```

### Step 2: Queue Jobs
```
Create reel record → Add to queue (Transcode, Thumbnail, Compress)
```

### Step 3: Processing
```
Transcode (HLS) → Generate Thumbnail → Compress → Upload to CDN
```

### Step 4: Publish
```
Update reel status → Mark as ready → Notify user
```

### Quality Variants

| Quality | Bitrate | Resolution | Use Case |
|---------|---------|------------|----------|
| 360p | 500 kbps | 640x360 | Low bandwidth |
| 480p | 1000 kbps | 854x480 | Mobile 4G |
| 720p | 2500 kbps | 1280x720 | WiFi |
| 1080p | 5000 kbps | 1920x1080 | Desktop |

---

## API Reference

### Upload Reel

```typescript
POST /api/trpc/reels.uploadReel

{
  "title": "My Reel",
  "description": "Description",
  "tags": ["tag1", "tag2"],
  "hashtags": ["#hashtag1"],
  "visibility": "public"
}

Response:
{
  "reelId": "uuid",
  "status": "processing"
}
```

### Get Reel

```typescript
GET /api/trpc/reels.getReel?input={"reelId":"uuid"}

Response:
{
  "id": "uuid",
  "userId": "uuid",
  "title": "My Reel",
  "videoUrl": "https://cdn.example.com/master.m3u8",
  "thumbnailUrl": "https://cdn.example.com/thumb.jpg",
  "likeCount": 100,
  "commentCount": 25,
  "shareCount": 10,
  "viewCount": 1000
}
```

### Like Reel

```typescript
POST /api/trpc/reels.likeReel

{
  "reelId": "uuid"
}

Response:
{
  "liked": true
}
```

### Create Comment

```typescript
POST /api/trpc/reels.createComment

{
  "reelId": "uuid",
  "content": "Great video!",
  "parentCommentId": "uuid" (optional)
}

Response:
{
  "commentId": "uuid",
  "success": true
}
```

### Track View

```typescript
POST /api/trpc/reels.trackView

{
  "reelId": "uuid",
  "watchDuration": 5000,
  "completionRate": 50,
  "quality": "720p",
  "deviceType": "mobile"
}

Response:
{
  "success": true
}
```

---

## Setup & Installation

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- FFmpeg 5+

### Step 1: Install FFmpeg

```bash
# macOS
brew install ffmpeg

# Ubuntu
sudo apt-get install ffmpeg

# Docker
docker run -d -v /tmp:/tmp jrottenberg/ffmpeg
```

### Step 2: Install Dependencies

```bash
pnpm install

# Add required packages
pnpm add bull ioredis
pnpm add -D @types/bull
```

### Step 3: Database Setup

```bash
# Create tables
pnpm drizzle-kit generate
pnpm drizzle-kit migrate

# Create indexes
psql myanmarecommerce_social < drizzle/migrations/0003_reels_indexes.sql
```

### Step 4: Environment Variables

```bash
# .env
DATABASE_URL=postgresql://user:pass@localhost:5432/db
REDIS_URL=redis://localhost:6379
TEMP_DIR=/tmp/video-processing
OUTPUT_DIR=/tmp/video-output
CDN_URL=https://cdn.example.com
```

### Step 5: Start Services

```bash
# Terminal 1: Backend
pnpm run dev

# Terminal 2: Frontend
pnpm run dev:client

# Terminal 3: Queue Worker (optional)
pnpm run queue:worker
```

---

## Performance Optimization

### Caching Strategy

```typescript
// Cache reel list (1 hour)
const cacheKey = `reels:${offset}:${limit}`;
const cached = await redis.get(cacheKey);

// Cache individual reel (24 hours)
const reelCacheKey = `reel:${reelId}`;
await redis.setex(reelCacheKey, 86400, JSON.stringify(reel));
```

### Database Indexes

```sql
-- Critical indexes
CREATE INDEX idx_reels_user_id ON reels(user_id);
CREATE INDEX idx_reels_is_published ON reels(is_published);
CREATE INDEX idx_reels_created_at ON reels(created_at DESC);
CREATE INDEX idx_reel_likes_unique ON reel_likes(reel_id, user_id);
CREATE INDEX idx_reel_comments_reel_id ON reel_comments(reel_id);
```

### Video Optimization

- HLS adaptive bitrate streaming
- Thumbnail caching
- Lazy loading
- Progressive video loading
- CDN distribution

### Frontend Optimization

- Virtual scrolling (for large lists)
- Intersection observer for auto-play
- Lazy image loading
- Service worker caching
- Preload next video

---

## Deployment

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN pnpm install --prod

COPY . .

EXPOSE 3000

CMD ["pnpm", "start"]
```

### Environment Variables (Production)

```bash
NODE_ENV=production
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
CDN_URL=https://cdn.example.com
FFMPEG_PATH=/usr/bin/ffmpeg
```

### Scaling Considerations

1. **Database**: Use read replicas for queries
2. **Redis**: Use Redis Cluster for caching
3. **Video Processing**: Distribute queue workers
4. **CDN**: Use multi-region CDN for video delivery
5. **Storage**: Use S3 or similar for video storage

---

## Monitoring

### Key Metrics

- Video upload success rate
- Processing time (avg/p99)
- Cache hit rate
- Queue job completion rate
- Video playback quality
- User engagement metrics

### Logging

```typescript
// Video processing
console.log(`Transcoding ${reelId}: ${progress}%`);

// API performance
console.log(`API response time: ${duration}ms`);

// Queue status
console.log(`Queue size: ${queueSize}, Processing: ${processing}`);
```

---

## Troubleshooting

### Issue: Videos not playing

**Causes:**
- HLS playlist not generated
- CDN not accessible
- Browser doesn't support HLS

**Solutions:**
```bash
# Check HLS playlist
ffprobe https://cdn.example.com/master.m3u8

# Verify CDN access
curl -I https://cdn.example.com/reels/id/360p/playlist.m3u8
```

### Issue: Slow video processing

**Causes:**
- Queue backlog
- FFmpeg bottleneck
- Disk I/O issues

**Solutions:**
```bash
# Increase queue workers
QUEUE_WORKERS=10 pnpm run dev

# Monitor queue
redis-cli LLEN bull:video-transcode:active

# Check disk space
df -h /tmp
```

### Issue: High memory usage

**Causes:**
- Large video files
- Memory leaks
- Cache not expiring

**Solutions:**
```bash
# Monitor memory
node --max-old-space-size=4096 server.js

# Clear cache
redis-cli FLUSHDB

# Reduce cache TTL
CACHE_TTL=1800 pnpm run dev
```

---

## Best Practices

✅ **DO:**
- Use HLS adaptive streaming
- Cache aggressively
- Monitor queue health
- Optimize thumbnails
- Use CDN for delivery
- Track user engagement
- Implement rate limiting

❌ **DON'T:**
- Store videos locally
- Process videos synchronously
- Cache without expiration
- Ignore failed jobs
- Skip video validation
- Process all qualities for all videos
- Hardcode CDN URLs

---

## Support & Resources

- **Documentation**: See REELS_SYSTEM_GUIDE.md
- **Issues**: GitHub Issues
- **Performance**: See PERFORMANCE.md
- **Deployment**: See DEPLOYMENT.md

---

**Last Updated**: 2026-05-29
**Version**: 1.0.0
**Status**: Production Ready
