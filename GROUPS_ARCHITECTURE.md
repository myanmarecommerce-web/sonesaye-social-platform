# Groups Infrastructure Architecture

## Overview

The Groups system is a scalable community infrastructure designed to support social communities, business communities, marketplace seller groups, and local commerce groups. It is prepared for future expansion into business communities, live selling groups, paid groups, and creator subscriptions.

---

## Core Concepts

### Group Types

**Public Groups**: Anyone can discover and join
**Private Groups**: Requires approval or invitation to join
**Secret Groups**: Invitation-only, hidden from search

### Member Roles

- **Owner**: Full control over group (usually creator)
- **Admin**: Manage members, moderate content, edit group settings
- **Moderator**: Moderate content, manage members
- **Member**: Standard member with posting permissions

### Group Categories

- **Social**: Interest-based communities
- **Business**: B2B and professional networks
- **Commerce**: Marketplace seller groups
- **Local**: Geographic/location-based communities
- **Interest**: Hobby and interest groups

---

## Database Schema

### Core Group Tables

#### Groups Table
Main group record with settings and metadata.

```sql
-- Key fields:
- id: UUID (primary key)
- name: VARCHAR (group name)
- slug: VARCHAR (URL-friendly)
- description: TEXT
- createdBy: UUID (original creator)
- ownerId: UUID (current owner)
- type: VARCHAR (public, private, secret)
- category: VARCHAR (social, business, commerce, local)
- coverImage: TEXT
- icon: TEXT
- isActive: BOOLEAN
- isFeatured: BOOLEAN
- isVerified: BOOLEAN
- memberCount: INTEGER (denormalized)
- postCount: INTEGER (denormalized)
- allowMemberPosts: BOOLEAN
- requireApproval: BOOLEAN
- moderationLevel: VARCHAR (strict, moderate, light)
```

**Indexes**: owner_id, slug, type, category, featured, verified

#### Group Members Table
Membership records with roles and permissions.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- userId: UUID
- role: VARCHAR (owner, admin, moderator, member)
- status: VARCHAR (active, banned, suspended, left)
- canPost: BOOLEAN
- canComment: BOOLEAN
- canModerate: BOOLEAN
- canManageMembers: BOOLEAN
- canEditGroup: BOOLEAN
- joinedAt: TIMESTAMP
- lastActiveAt: TIMESTAMP
```

**Unique Constraint**: (groupId, userId) - one membership per user per group

#### Group Join Requests Table
For private groups requiring approval.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- userId: UUID
- status: VARCHAR (pending, approved, rejected, cancelled)
- message: TEXT (join request message)
- respondedBy: UUID
- respondedAt: TIMESTAMP
```

#### Group Invites Table
For member invitations.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- invitedBy: UUID
- invitedUser: UUID (optional, for email invites)
- invitedEmail: VARCHAR
- status: VARCHAR (pending, accepted, declined, expired)
- token: VARCHAR (unique, for email invites)
- expiresAt: TIMESTAMP
```

---

### Group Feed Tables

#### Group Posts Table
Posts within groups.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- authorId: UUID
- content: TEXT
- images: JSONB (array of image URLs)
- videos: JSONB (array of video URLs)
- type: VARCHAR (post, announcement, poll, event)
- likeCount: INTEGER (denormalized)
- commentCount: INTEGER (denormalized)
- status: VARCHAR (draft, pending, approved, rejected, removed)
- isPinned: BOOLEAN
- pinnedAt: TIMESTAMP
```

**Indexes**: group_id, author_id, status, pinned, created_at

#### Group Post Comments Table
Comments on group posts with threading support.

```sql
-- Key fields:
- id: UUID
- postId: UUID
- authorId: UUID
- parentCommentId: UUID (for nested replies)
- content: TEXT
- images: JSONB
- likeCount: INTEGER
- replyCount: INTEGER
- status: VARCHAR (approved, pending, rejected)
```

#### Group Post Engagement Table
Likes and reactions on posts.

```sql
-- Key fields:
- id: UUID
- postId: UUID
- userId: UUID
- type: VARCHAR (like, love, haha, wow, sad, angry)
```

**Unique Constraint**: (postId, userId) - one reaction per user per post

#### Group Announcements Table
Important group announcements.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- createdBy: UUID
- title: VARCHAR
- content: TEXT
- priority: VARCHAR (high, normal, low)
- isPinned: BOOLEAN
- isActive: BOOLEAN
- expiresAt: TIMESTAMP
```

---

### Discovery & Recommendations

#### Group Categories Table
For browsing and categorization.

```sql
-- Key fields:
- id: UUID
- name: VARCHAR (unique)
- slug: VARCHAR (unique)
- description: TEXT
- icon: TEXT
- displayOrder: INTEGER
- isActive: BOOLEAN
```

#### Group Recommendations Table
Personalized group recommendations.

```sql
-- Key fields:
- id: UUID
- userId: UUID
- groupId: UUID
- score: DECIMAL (recommendation score)
- reason: VARCHAR (similar_interests, friends_joined, trending)
- viewedAt: TIMESTAMP
- joinedAt: TIMESTAMP
- expiresAt: TIMESTAMP (30-day expiration)
```

#### Trending Groups Table
For trending section.

```sql
-- Key fields:
- id: UUID
- groupId: UUID (unique)
- score: DECIMAL (trending score)
- newMembersToday: INTEGER
- postsToday: INTEGER
- engagementToday: INTEGER
- rank: INTEGER
- calculatedAt: TIMESTAMP
- expiresAt: TIMESTAMP (daily refresh)
```

---

### Moderation Tables

#### Group Moderation Logs Table
Audit trail for moderation actions.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- moderatorId: UUID
- action: VARCHAR (remove_post, ban_member, approve_request)
- targetType: VARCHAR (post, member, comment)
- targetId: UUID
- reason: TEXT
- notes: TEXT
- createdAt: TIMESTAMP
```

#### Banned Members Table
Track banned users.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- userId: UUID
- reason: TEXT
- bannedBy: UUID
- bannedAt: TIMESTAMP
- unbanAt: TIMESTAMP (for temporary bans)
```

**Unique Constraint**: (groupId, userId)

---

### Future: Business & Monetization Tables

#### Business Group Settings Table
For seller and business groups.

```sql
-- Key fields:
- id: UUID
- groupId: UUID (unique)
- businessName: VARCHAR
- businessType: VARCHAR (seller, brand, service)
- businessUrl: TEXT
- isPaid: BOOLEAN
- subscriptionPrice: DECIMAL
- subscriptionBillingCycle: VARCHAR (monthly, yearly)
- canLiveSell: BOOLEAN
- canSellProducts: BOOLEAN
- canCreateEvents: BOOLEAN
- totalRevenue: DECIMAL
- activeSubscribers: INTEGER
```

#### Group Subscriptions Table
For paid group memberships.

```sql
-- Key fields:
- id: UUID
- groupId: UUID
- userId: UUID
- status: VARCHAR (active, cancelled, expired)
- tier: VARCHAR (basic, premium, vip)
- price: DECIMAL
- billingCycle: VARCHAR (monthly, yearly)
- startDate: TIMESTAMP
- renewalDate: TIMESTAMP
- cancelledAt: TIMESTAMP
```

**Unique Constraint**: (groupId, userId)

---

## API Procedures (tRPC)

### Group Management

#### createGroup
Create a new group.

```typescript
Input: {
  name: string,
  description?: string,
  type: 'public' | 'private' | 'secret',
  category: string,
  coverImage?: string,
  icon?: string
}
Output: { group object }
```

#### updateGroup
Update group settings (admin only).

```typescript
Input: {
  groupId: UUID,
  name?: string,
  description?: string,
  type?: string,
  category?: string,
  coverImage?: string,
  rules?: Rule[],
  guidelines?: string
}
Output: { updated group }
```

#### deleteGroup
Archive/delete group (owner only).

```typescript
Input: { groupId: UUID }
Output: { success: boolean }
```

### Member Management

#### joinGroup
Join a public group or request to join private group.

```typescript
Input: {
  groupId: UUID,
  message?: string (for private groups)
}
Output: { membership or request }
```

#### leaveGroup
Leave a group.

```typescript
Input: { groupId: UUID }
Output: { success: boolean }
```

#### inviteMembers
Invite users to group.

```typescript
Input: {
  groupId: UUID,
  userIds?: UUID[],
  emails?: string[]
}
Output: { invites: Invite[] }
```

#### approveMember
Approve join request (admin).

```typescript
Input: {
  groupId: UUID,
  requestId: UUID
}
Output: { membership }
```

#### removeMember
Remove member from group (admin).

```typescript
Input: {
  groupId: UUID,
  userId: UUID,
  reason?: string
}
Output: { success: boolean }
```

#### updateMemberRole
Change member role (admin).

```typescript
Input: {
  groupId: UUID,
  userId: UUID,
  role: 'admin' | 'moderator' | 'member'
}
Output: { membership }
```

### Group Feed

#### createPost
Create a post in group.

```typescript
Input: {
  groupId: UUID,
  content: string,
  images?: string[],
  videos?: string[],
  type?: 'post' | 'announcement' | 'poll'
}
Output: { post }
```

#### getGroupFeed
Get group posts with pagination.

```typescript
Input: {
  groupId: UUID,
  page: number,
  limit: number,
  sortBy?: 'newest' | 'trending'
}
Output: {
  posts: Post[],
  pagination: { page, limit, total, pages }
}
```

#### likePost
Like a group post.

```typescript
Input: {
  postId: UUID,
  type?: 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry'
}
Output: { engagement }
```

#### commentOnPost
Comment on a group post.

```typescript
Input: {
  postId: UUID,
  content: string,
  parentCommentId?: UUID,
  images?: string[]
}
Output: { comment }
```

### Discovery

#### getGroupCategories
Get all group categories.

```typescript
Output: [ { id, name, slug, icon } ]
```

#### getGroupsByCategory
Browse groups by category.

```typescript
Input: {
  categorySlug: string,
  page: number,
  limit: number,
  sortBy?: 'newest' | 'popular' | 'trending'
}
Output: {
  groups: Group[],
  pagination: { page, limit, total, pages }
}
```

#### searchGroups
Search for groups.

```typescript
Input: {
  query: string,
  page: number,
  limit: number
}
Output: {
  groups: Group[],
  pagination: { page, limit, total, pages }
}
```

#### getRecommendedGroups
Get personalized group recommendations.

```typescript
Input: { limit: number }
Output: [ { group, reason, score } ]
```

#### getTrendingGroups
Get trending groups.

```typescript
Input: { limit: number }
Output: [ { group, rank, score } ]
```

#### getGroupDetail
Get full group information.

```typescript
Input: { groupId: UUID }
Output: {
  group: Group,
  memberCount: number,
  postCount: number,
  isMember: boolean,
  userRole?: string
}
```

---

## Data Flow

### Group Creation Flow
```
1. User creates group
2. User becomes owner
3. Group record created
4. Owner added to members table
5. Group appears in discovery
```

### Join Group Flow (Public)
```
1. User clicks join
2. Member record created with 'active' status
3. memberCount incremented
4. User appears in members list
5. User can post/comment
```

### Join Group Flow (Private)
```
1. User requests to join
2. Join request created with 'pending' status
3. Admin/owner notified
4. Admin approves/rejects
5. If approved: member record created
```

### Post Creation Flow
```
1. Member creates post
2. Post status: 'pending' (if moderation required)
3. Moderator reviews and approves
4. Post appears in feed
5. Engagement tracked (likes, comments)
```

---

## Permission Model

### Public Groups
- Anyone can view
- Members can post (if allowed)
- Moderator approval optional

### Private Groups
- Members only can view
- Join requires approval
- Posts may require moderation

### Secret Groups
- Invitation only
- Hidden from search
- Members only

### Role Permissions

| Permission | Owner | Admin | Moderator | Member |
|-----------|-------|-------|-----------|--------|
| Post | ✓ | ✓ | ✓ | ✓* |
| Comment | ✓ | ✓ | ✓ | ✓ |
| Moderate | ✓ | ✓ | ✓ | ✗ |
| Manage Members | ✓ | ✓ | ✗ | ✗ |
| Edit Group | ✓ | ✓ | ✗ | ✗ |
| Delete Group | ✓ | ✗ | ✗ | ✗ |

*Requires approval in moderated groups

---

## Performance Optimizations

### Denormalization
- memberCount on groups table (avoid COUNT query)
- postCount on groups table
- likeCount, commentCount on posts
- replyCount on comments

### Indexes
- group_id (for member queries)
- user_id (for user's groups)
- status (for filtering)
- created_at (for sorting)
- category_id (for discovery)
- trending score (for trending section)

### Caching Strategy
- Cache trending groups (daily refresh)
- Cache group recommendations (30-day expiration)
- Cache group categories (static)

---

## Scalability Considerations

### Current Capacity
- Supports millions of groups
- Thousands of concurrent users per group
- Efficient pagination for large feeds

### Future Scaling
- Read replicas for discovery queries
- Redis caching for trending/recommendations
- Elasticsearch for full-text search
- Separate analytics database

---

## Future Features

### Business Communities
- Seller group verification
- Business analytics dashboard
- Revenue tracking

### Live Selling Groups
- Live stream integration
- Product showcase
- Real-time sales tracking

### Paid Groups
- Subscription management
- Tier-based access
- Revenue sharing

### Creator Subscriptions
- Creator monetization
- Subscriber management
- Content access control

---

## Security & Moderation

### Access Control
- Role-based permissions
- Member status checks
- Ban list enforcement

### Content Moderation
- Approval workflow
- Moderation logs
- Appeal system (future)

### Data Protection
- User privacy in group context
- GDPR compliance
- Data retention policies

---

**Last Updated**: May 2026
**Status**: Foundation Ready
**Next Phase**: Frontend Group Discovery & Profile Pages
