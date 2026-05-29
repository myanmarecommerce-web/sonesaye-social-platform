# Stories Foundation System Architecture

## Overview

The Stories system is a scalable temporary-content platform designed for sharing ephemeral photos and videos that automatically expire after 24 hours. This architecture provides the foundation for future enhancements while maintaining simplicity and performance.

---

## Database Architecture

### Core Tables

#### Stories Table
Main story records with media metadata and lifecycle management.

**Key Fields:**
- `id` - Unique story identifier
- `authorId` - Creator of the story
- `mediaUrl` - S3 URL to image/video
- `mediaType` - 'image' or 'video'
- `storyGroupId` - Groups stories from same user
- `expiresAt` - 24 hours from creation
- `viewCount` - Total views
- `uniqueViewerCount` - Unique viewers

**Indexes:**
- `author_id` - Query stories by author
- `story_group_id` - Query stories in group
- `expires_at` - Find expired stories for cleanup
- `created_at` - Timeline ordering

#### Story Groups Table
Groups stories from the same user for carousel display.

**Purpose:**
- Organize stories chronologically
- Cache thumbnail for carousel
- Track total viewers
- Optimize carousel queries

#### Story Viewers Table
Tracks who viewed which stories with engagement metrics.

**Tracked Data:**
- `viewedAt` - When story was viewed
- `watchDuration` - How long user watched
- `isCompleteView` - Whether entire story was watched
- `deviceType` - Mobile/tablet/desktop

#### Story Analytics Table
Aggregated daily analytics for performance tracking.

**Metrics:**
- Daily view counts
- Unique viewers per day
- Device breakdown (mobile/tablet/desktop)
- Average watch duration
- Complete view percentage

#### Story Cleanup Queue Table
Tracks stories pending expiry cleanup.

**Status Flow:**
- `pending` → `processing` → `completed`
- Retry mechanism for failed cleanups
- Stores media URLs for deletion

---

## API Procedures

### Story Creation

```typescript
// Create story
stories.create({
  content?: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  mediaSize: number;
  mediaThumbnail?: string;
  caption?: string;
  tags?: string[];
  mentions?: string[];
})
```

### Story Retrieval

```typescript
// Get story timeline (carousel)
stories.getTimeline({
  limit?: number; // Default: 20
  offset?: number; // Default: 0
  userId?: string; // Optional filter
})

// Get single story with viewers
stories.getStory({
  storyId: string;
  includeViewers?: boolean;
})

// Get user's stories
stories.getUserStories({
  userId: string;
  limit?: number;
})
```

### Story Engagement

```typescript
// Track story view
stories.trackView({
  storyId: string;
  watchDuration?: number;
  isCompleteView?: boolean;
})

// Share story
stories.shareStory({
  storyId: string;
  shareType: 'dm' | 'group' | 'public';
  message?: string;
})
```

### Story Management

```typescript
// Delete story
stories.deleteStory({
  storyId: string;
})

// Get story analytics
stories.getAnalytics({
  storyGroupId: string;
  startDate?: Date;
  endDate?: Date;
})
```

---

## Frontend Components

### Story Timeline Component

**Location**: `client/src/components/Stories/StoryTimeline.tsx`

**Props:**
```typescript
interface StoryTimelineProps {
  stories: StoryGroup[];
  onStoryClick: (storyGroupId: string) => void;
  isLoading?: boolean;
  error?: Error;
}
```

**Features:**
- Horizontal carousel scroll
- Ring indicators (viewed/unviewed)
- Skeleton loading
- Error states
- Responsive design

### Story Viewer Component

**Location**: `client/src/components/Stories/StoryViewer.tsx`

**Props:**
```typescript
interface StoryViewerProps {
  storyGroupId: string;
  initialStoryIndex?: number;
  onClose: () => void;
}
```

**Features:**
- Full-screen story display
- Navigation (next/previous)
- Progress bar
- Auto-advance to next story
- Pause on interaction

### Story Creator Component

**Location**: `client/src/components/Stories/StoryCreator.tsx`

**Features:**
- Image/video upload
- Preview before publishing
- Caption and tags
- Mention support
- Mobile camera access

---

## Expiry Cleanup System

### Background Job

**Trigger**: Every 1 hour

**Process:**
1. Query `story_cleanup_queue` for pending stories
2. Fetch expired stories from database
3. Delete media from S3
4. Update story status to deleted
5. Remove from cleanup queue
6. Log metrics

**Error Handling:**
- Retry up to 3 times
- Exponential backoff
- Store error message
- Alert on repeated failures

### Database Cleanup

**Cascade Delete:**
- Deleting story cascades to viewers, shares, analytics
- Cleanup queue entries removed after processing
- Story groups updated with new story count

---

## Caching Strategy

### Redis Cache Keys

```
stories:timeline:{userId} → StoryGroup[]
stories:group:{groupId} → Story[]
stories:viewers:{storyId} → StoryViewer[]
stories:analytics:{groupId}:{date} → StoryAnalytic
```

### Cache TTL

- Timeline: 5 minutes
- Story group: 10 minutes
- Viewers: 1 hour
- Analytics: 24 hours

### Cache Invalidation

- On story creation: Invalidate user's timeline
- On story deletion: Invalidate timeline and group
- On view: Invalidate viewer count (real-time)

---

## Scalability Considerations

### Database Optimization

**Partitioning Strategy:**
- Partition stories by `expiresAt` (monthly)
- Archive stories older than 30 days
- Separate read replicas for analytics

**Query Optimization:**
- Use indexes for common queries
- Batch viewer tracking updates
- Aggregate analytics daily

### Performance Targets

- Timeline query: < 100ms
- Story view tracking: < 50ms
- Cleanup job: < 5 minutes for 100k stories
- Cache hit rate: > 80%

---

## Future Enhancements

### Ready for Implementation

1. **Reactions** - Like/emoji reactions to stories
2. **Comments** - Text comments on stories
3. **Mentions** - @mentions with notifications
4. **Hashtags** - Trending hashtags
5. **Location Tags** - Geotagged stories
6. **Story Filters** - Visual filters and effects
7. **Story Stickers** - Text, emoji, GIF stickers
8. **Reels Integration** - Share stories as reels
9. **Analytics Dashboard** - Viewer insights
10. **Story Ads** - Sponsored story placement

### Not Implemented (Foundation Only)

- Music/audio tracks
- Advanced effects/filters
- AI recommendations
- Monetization features
- Advanced analytics

---

## API Error Handling

### Common Errors

```typescript
// Story not found
{
  code: 'STORY_NOT_FOUND',
  message: 'Story with ID {id} not found',
  status: 404
}

// Story expired
{
  code: 'STORY_EXPIRED',
  message: 'Story has expired and is no longer available',
  status: 410
}

// Unauthorized access
{
  code: 'UNAUTHORIZED',
  message: 'You do not have permission to access this story',
  status: 403
}

// Invalid media
{
  code: 'INVALID_MEDIA',
  message: 'Media file is invalid or too large',
  status: 400
}
```

---

## Security Considerations

### Access Control

- Only story author can delete
- Only followers can view private stories
- Viewer tracking is anonymous (no PII)
- Media URLs are time-limited

### Data Privacy

- Stories automatically deleted after 24 hours
- Viewer data not shared with author (by default)
- No tracking across platforms
- GDPR compliant deletion

### Media Security

- Virus scan on upload
- File type validation
- Size limits (10MB images, 100MB videos)
- S3 encryption at rest and in transit

---

## Monitoring & Logging

### Key Metrics

- Stories created per hour
- Average story lifespan
- Viewer engagement rate
- Cleanup job success rate
- API response times
- Cache hit rate

### Alerts

- Cleanup job failures
- Unusual deletion patterns
- Performance degradation
- Storage quota warnings

---

## Migration Path

### From Current State

1. ✅ Database schema created
2. ⏳ tRPC procedures implementation
3. ⏳ Frontend components
4. ⏳ Cleanup job setup
5. ⏳ Testing and validation

### To Production

1. Database migration
2. API deployment
3. Frontend deployment
4. Cleanup job activation
5. Monitoring setup
6. User communication

---

## Testing Strategy

### Unit Tests

- Story creation validation
- Expiry calculation
- Cleanup logic
- Analytics aggregation

### Integration Tests

- End-to-end story creation
- Viewer tracking
- Cleanup execution
- Cache invalidation

### Performance Tests

- Timeline query performance
- Cleanup job scalability
- Cache effectiveness

---

## Rollout Plan

### Phase 1: Beta (Week 1)
- Limited user group
- Monitor performance
- Gather feedback

### Phase 2: Gradual Rollout (Week 2-3)
- 25% → 50% → 100% users
- Monitor metrics
- Handle issues

### Phase 3: Production (Week 4+)
- Full deployment
- Ongoing monitoring
- Feature enhancements

---

## Documentation References

- [Database Schema](./drizzle/schema-stories.ts)
- [API Procedures](./server/routers/stories.router.ts)
- [Frontend Components](./client/src/components/Stories/)
- [Testing Guide](./TESTING_GUIDE.md)
- [Deployment Guide](./DEPLOYMENT_GUIDE.md)

---

**Last Updated**: May 2026
**Status**: Foundation Ready
**Next Phase**: Reels Upload Interface
