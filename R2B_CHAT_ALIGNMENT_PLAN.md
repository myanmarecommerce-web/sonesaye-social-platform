# R2B CHAT ALIGNMENT PLAN

**Prepared For:** Next Session (Session 2)  
**Current Status:** 101 TypeScript errors  
**Session Goal:** Reduce to below 80 errors  
**Target Error Reduction:** 101 → 76 errors (25 errors eliminated)

---

## PRIORITY 1: MISSING CHAT PROCEDURES (3-4 hours)

### Task 1.1: Add `createConversation` Wrapper (30 minutes)

**File:** `server/routers/chat.router.ts`

**Current State:**
- `createDirectMessage` exists
- `createGroupChat` exists
- `createConversation` does NOT exist

**Frontend Expectation (Chat.tsx line 43):**
```typescript
const createConvMutation = trpc.chat.createConversation.useMutation({
  onSuccess: (data) => { ... },
  onError: (error) => { ... },
});
```

**Solution:** Create wrapper procedure

**Implementation:**
```typescript
createConversation: protectedProcedure
  .input(
    z.union([
      z.object({
        type: z.literal('direct'),
        recipientId: z.string().uuid(),
        content: z.string().min(1).max(5000),
      }),
      z.object({
        type: z.literal('group'),
        name: z.string().min(1).max(255),
        memberIds: z.array(z.string().uuid()).min(1),
        description: z.string().max(1000).optional(),
      }),
    ])
  )
  .mutation(async ({ input, ctx }) => {
    if (input.type === 'direct') {
      return createDirectMessage({ input, ctx });
    } else {
      return createGroupChat({ input, ctx });
    }
  }),
```

**Expected Output:** ✅ Eliminates 1 Chat.tsx error

---

### Task 1.2: Implement `markAsRead` Procedure (1 hour)

**File:** `server/routers/chat.router.ts`

**Current State:**
- `markAsRead` does NOT exist
- `messageReads` table exists in schema

**Frontend Expectation (Chat.tsx):**
```typescript
await trpc.chat.markAsRead.mutate({ conversationId });
```

**Implementation:**
```typescript
markAsRead: protectedProcedure
  .input(
    z.object({
      conversationId: z.string().uuid(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      // Mark all messages in conversation as read
      const result = await db
        .update(messageReads)
        .set({
          isRead: true,
          readAt: new Date(),
        })
        .where(
          and(
            eq(messageReads.conversationId, input.conversationId),
            eq(messageReads.userId, ctx.user.id),
            eq(messageReads.isRead, false)
          )
        );

      return {
        success: true,
        conversationId: input.conversationId,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to mark as read',
      });
    }
  }),
```

**Expected Output:** ✅ Eliminates 1-2 Chat.tsx errors

---

### Task 1.3: Implement `getUnreadCount` Procedure (1 hour)

**File:** `server/routers/chat.router.ts`

**Current State:**
- `getUnreadCount` does NOT exist
- `messageReads` table exists in schema

**Frontend Expectation (Chat.tsx):**
```typescript
const { data: unreadCount } = trpc.chat.getUnreadCount.useQuery({ conversationId });
```

**Implementation:**
```typescript
getUnreadCount: protectedProcedure
  .input(
    z.object({
      conversationId: z.string().uuid(),
    })
  )
  .query(async ({ input, ctx }) => {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      // Count unread messages
      const result = await db
        .select({
          unreadCount: sql<number>`COUNT(*)`,
        })
        .from(messageReads)
        .where(
          and(
            eq(messageReads.conversationId, input.conversationId),
            eq(messageReads.userId, ctx.user.id),
            eq(messageReads.isRead, false)
          )
        );

      return {
        unreadCount: result[0]?.unreadCount || 0,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get unread count',
      });
    }
  }),
```

**Expected Output:** ✅ Eliminates 1 Chat.tsx error

---

### Task 1.4: Fix Return Type Mismatches (1.5 hours)

**File:** `server/routers/chat.router.ts`

**Issue:** Chat.tsx expects array returns, but procedures return `{ items: [], total }`

**Affected Procedures:**
1. `getConversations()` - Returns `{ items: [], total }`, Chat.tsx expects array
2. `getMessages()` - Returns `{ items: [], total }`, Chat.tsx expects array

**Frontend Expectation (Chat.tsx line 75):**
```typescript
const directConversations = conversations.find(c => c.type === 'direct');
// ❌ conversations is { items: [], total }, not array
```

**Solution Options:**

**Option A: Change return type to array (Breaking change)**
```typescript
getConversations: protectedProcedure
  .input(getConversationsSchema)
  .query(async ({ input, ctx }) => {
    // ... existing code ...
    return items; // Return array directly, not { items, total }
  }),
```

**Option B: Update Chat.tsx to use `.items` (Recommended)**
```typescript
// Chat.tsx line 75
const directConversations = conversationsData?.items?.find(c => c.type === 'direct');
```

**Recommended:** Option B (don't break existing API)

**Implementation:**
- Update Chat.tsx to access `.items` instead of using array directly
- Update Chat.tsx to access `.items` for messages
- Verify all array operations (`.find()`, `.filter()`, `.map()`) work with new structure

**Expected Output:** ✅ Eliminates 3-4 Chat.tsx errors

---

## PRIORITY 2: FEED TYPE ALIGNMENT (2-3 hours)

### Task 2.1: Fix getFeed Return Type (1 hour)

**File:** `server/routers/posts.router.ts`

**Issue:** Feed.tsx expects `{ posts, hasMore }` but getFeed returns `{ posts, hasMore, nextCursor }`

**Frontend Expectation (Feed.tsx line 68):**
```typescript
if (postsData?.posts) {  // ❌ postsData is array, not object
  // ...
}
```

**Current Implementation:**
```typescript
getFeed: protectedProcedure
  .input(PaginationSchema)
  .query(async ({ input, ctx }) => {
    return {
      posts: [],
      hasMore: false,
      nextCursor: undefined,
    };
  }),
```

**Issue:** Return type should match Feed.tsx expectations exactly

**Solution:**
```typescript
getFeed: protectedProcedure
  .input(PaginationSchema)
  .query(async ({ input, ctx }) => {
    try {
      // Fetch posts from database
      const items = []; // TODO: Fetch from DB
      
      return {
        posts: items,
        hasMore: items.length >= input.limit,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch feed',
      });
    }
  }),
```

**Expected Output:** ✅ Eliminates 6 Feed.tsx errors

---

### Task 2.2: Fix Parameter Type Errors (30 minutes)

**File:** `client/src/pages/Feed.tsx`

**Issue:** Implicit `any` types in callbacks

**Current Errors:**
```typescript
// Feed.tsx line 40
const likePostMutation = trpc.posts.like.useMutation({
  onSuccess: (_, variables) => {  // ❌ variables implicitly any
    // ...
  },
});
```

**Solution:** Add explicit types

```typescript
const likePostMutation = trpc.posts.like.useMutation({
  onSuccess: (_, variables: { postId: string }) => {
    setPosts(posts.map(post =>
      post.id === variables.postId
        ? { ...post, isLiked: true, likes: post.likes + 1 }
        : post
    ));
  },
});
```

**Expected Output:** ✅ Eliminates 2 Feed.tsx errors

---

### Task 2.3: Fix Input Schema (30 minutes)

**File:** `client/src/pages/Feed.tsx` and `server/routers/posts.router.ts`

**Issue:** Feed.tsx uses `image` but posts router expects `images`

**Current Error (Feed.tsx line 98):**
```typescript
createPostMutation.mutate({ content, image });
// ❌ 'image' does not exist, should be 'images'
```

**Solution:** Align schema

**Option A: Change frontend to use `images`**
```typescript
const handleCreatePost = useCallback(
  (content: string, images?: File[]) => {
    createPostMutation.mutate({ 
      content, 
      mediaUrls: images ? images.map(img => ({...})) : undefined 
    });
  },
  [createPostMutation]
);
```

**Option B: Change backend to accept `image`**
```typescript
const CreatePostSchema = z.object({
  content: z.string().min(1).max(5000),
  image: z.instanceof(File).optional(),  // Accept single image
  // ...
});
```

**Recommended:** Option A (align with existing schema)

**Expected Output:** ✅ Eliminates 1 Feed.tsx error

---

## PRIORITY 3: VERIFICATION & TESTING (30 minutes)

### Task 3.1: Re-run TypeScript Compilation

**Command:**
```bash
cd /home/ubuntu/myanmarecommerce-social
pnpm tsc --noEmit 2>&1 | grep "error TS" | wc -l
```

**Expected Result:** 101 → 76 errors (25 errors eliminated)

**Breakdown:**
- Chat.tsx: 12 → 0 errors
- Feed.tsx: 13 → 0 errors

### Task 3.2: Document Error Reduction

**Create:** `R2B_COMPLETION_REPORT.md`

**Include:**
- Error count before: 101
- Error count after: 76
- Errors eliminated: 25 (25% reduction)
- Remaining errors by file
- Readiness score update: 42 → 55/100

---

## IMPLEMENTATION CHECKLIST

### Priority 1: Chat Procedures

- [ ] Add `createConversation` wrapper (30 min)
- [ ] Implement `markAsRead` procedure (1 hour)
- [ ] Implement `getUnreadCount` procedure (1 hour)
- [ ] Fix `getConversations` return type (30 min)
- [ ] Fix `getMessages` return type (30 min)
- [ ] Update Chat.tsx to use `.items` (30 min)
- [ ] Re-run TypeScript compile (10 min)
- [ ] Verify Chat.tsx errors → 0 (10 min)

**Total Time:** 4.5 hours

### Priority 2: Feed Alignment

- [ ] Fix `getFeed` return type (1 hour)
- [ ] Fix parameter type errors in Feed.tsx (30 min)
- [ ] Fix input schema mismatch (30 min)
- [ ] Re-run TypeScript compile (10 min)
- [ ] Verify Feed.tsx errors → 0 (10 min)

**Total Time:** 2.5 hours

### Priority 3: Verification

- [ ] Final TypeScript compilation check (10 min)
- [ ] Document error reduction (20 min)
- [ ] Save checkpoint (10 min)

**Total Time:** 40 minutes

---

## SESSION 2 TIMELINE

| Task | Duration | Cumulative |
|------|----------|-----------|
| Chat procedures (1.1-1.3) | 2.5 hours | 2.5 hours |
| Chat return type fixes | 1.5 hours | 4 hours |
| Feed type alignment | 2.5 hours | 6.5 hours |
| Verification & testing | 40 minutes | 7.5 hours |

**Total Session 2 Time:** 7.5 hours (can be split into 2 sessions of 4 hours each)

---

## SUCCESS CRITERIA

### Session 2 Complete

- ✅ Chat.tsx errors: 12 → 0
- ✅ Feed.tsx errors: 13 → 0
- ✅ Total errors: 101 → 76
- ✅ Readiness: 42 → 55/100
- ✅ All procedures working correctly
- ✅ All return types aligned

---

## NEXT STEPS AFTER R2B

### Session 3: Admin & Management Pages

**Goal:** Reduce errors from 76 → 47 (29 errors eliminated)

**Tasks:**
- Implement ReviewsManagement procedures (10 errors)
- Implement AdminBusinessDashboard procedures (10 errors)
- Implement InventoryDashboard procedures (9 errors)

**Estimated Time:** 6-9 hours

**Expected Readiness:** 55 → 65/100

---

## CONCLUSION

**Current Status:** 101 TypeScript errors, 42/100 readiness

**Session 2 Goal:** Reduce to 76 errors, 55/100 readiness

**Key Tasks:** 
1. Add 3 missing chat procedures
2. Fix 2 return type mismatches
3. Align Feed and Chat types with frontend

**Estimated Time:** 7.5 hours

**Confidence Level:** HIGH - All tasks are well-defined and straightforward

**Next Milestone:** 76 errors, 55/100 readiness after Session 2
