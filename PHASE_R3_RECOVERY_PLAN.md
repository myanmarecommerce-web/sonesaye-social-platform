# PHASE R3 RECOVERY PLAN

**Prepared For:** Next Session  
**Current Status:** 101 TypeScript errors remaining  
**Current Readiness:** 42/100  
**Target Readiness:** 85+/100  

---

## RECOVERY ROADMAP

### Session 2: Feed & Chat Routers (Recommended Next)

**Goal:** Eliminate 25 errors (Feed: 13, Chat: 12)

**Duration:** 6-8 hours

**Expected Outcome:** 101 → 76 errors (25% reduction)

**Readiness Update:** 42 → 55/100

#### Feed Router Implementation

**File:** `server/routers/feed.router.ts`

**Procedures to Implement:**

1. **getFeed** (Query)
   - Input: `{ limit: number, offset: number, userId?: string }`
   - Output: Array of posts with user info
   - Time: 1 hour

2. **createPost** (Mutation)
   - Input: `{ content: string, images?: string[], mentions?: string[] }`
   - Output: `{ id: string, createdAt: Date }`
   - Time: 1 hour

3. **deletePost** (Mutation)
   - Input: `{ postId: string }`
   - Output: `{ success: boolean }`
   - Time: 30 minutes

4. **likePost** (Mutation)
   - Input: `{ postId: string }`
   - Output: `{ success: boolean, likeCount: number }`
   - Time: 30 minutes

5. **unlikePost** (Mutation)
   - Input: `{ postId: string }`
   - Output: `{ success: boolean, likeCount: number }`
   - Time: 30 minutes

6. **getPostComments** (Query)
   - Input: `{ postId: string, limit: number, offset: number }`
   - Output: Array of comments
   - Time: 1 hour

7. **createComment** (Mutation)
   - Input: `{ postId: string, content: string }`
   - Output: `{ id: string, createdAt: Date }`
   - Time: 1 hour

8. **deleteComment** (Mutation)
   - Input: `{ commentId: string }`
   - Output: `{ success: boolean }`
   - Time: 30 minutes

**Total Feed Time:** 6 hours

#### Chat Router Implementation

**File:** `server/routers/chat.router.ts`

**Procedures to Implement:**

1. **getConversations** (Query)
   - Input: `{ limit: number, offset: number }`
   - Output: Array of conversations with last message
   - Time: 1 hour

2. **getMessages** (Query)
   - Input: `{ conversationId: string, limit: number, offset: number }`
   - Output: Array of messages
   - Time: 1 hour

3. **sendMessage** (Mutation)
   - Input: `{ conversationId: string, content: string, attachments?: string[] }`
   - Output: `{ id: string, createdAt: Date }`
   - Time: 1 hour

4. **deleteMessage** (Mutation)
   - Input: `{ messageId: string }`
   - Output: `{ success: boolean }`
   - Time: 30 minutes

5. **markAsRead** (Mutation)
   - Input: `{ conversationId: string }`
   - Output: `{ success: boolean }`
   - Time: 30 minutes

6. **createGroup** (Mutation)
   - Input: `{ name: string, members: string[] }`
   - Output: `{ id: string, createdAt: Date }`
   - Time: 1 hour

7. **addMember** (Mutation)
   - Input: `{ groupId: string, userId: string }`
   - Output: `{ success: boolean }`
   - Time: 30 minutes

8. **removeMember** (Mutation)
   - Input: `{ groupId: string, userId: string }`
   - Output: `{ success: boolean }`
   - Time: 30 minutes

**Total Chat Time:** 6 hours

**Session 2 Total:** 12 hours (can be split into 2 sessions of 6 hours each)

---

### Session 3: Admin & Management Pages

**Goal:** Eliminate 29 errors

**Duration:** 6-9 hours

**Expected Outcome:** 76 → 47 errors (38% reduction)

**Readiness Update:** 55 → 65/100

#### ReviewsManagement Router

**File:** `server/routers/reviews.router.ts`

**Procedures:**
- `getReviews` - Get all reviews (1 hour)
- `approveReview` - Approve review (30 min)
- `rejectReview` - Reject review (30 min)
- `deleteReview` - Delete review (30 min)
- `respondToReview` - Seller response (1 hour)

**Total:** 3.5 hours

#### AdminBusinessDashboard Router

**File:** `server/routers/admin.router.ts`

**Procedures:**
- `getBusinessStats` - Business statistics (1 hour)
- `getRevenueData` - Revenue data (1 hour)
- `getOrderMetrics` - Order metrics (1 hour)
- `getSalesData` - Sales data (1 hour)

**Total:** 4 hours

#### InventoryDashboard Router

**File:** `server/routers/inventory.router.ts`

**Procedures:**
- `getInventory` - Inventory list (1 hour)
- `updateInventory` - Update inventory (1 hour)
- `getStockAlerts` - Low stock alerts (1 hour)
- `getInventoryStats` - Inventory statistics (1 hour)

**Total:** 4 hours

**Session 3 Total:** 11.5 hours (can be split into 2 sessions)

---

### Session 4: Remaining Page-Level & Server Fixes

**Goal:** Eliminate 24 errors

**Duration:** 8-12 hours

**Expected Outcome:** 47 → 0 errors (100% reduction)

**Readiness Update:** 65 → 85+/100

#### Page-Level Fixes

**Profile.tsx (7 errors)** - 2 hours
- `updateProfile`
- `getProfile`
- `uploadAvatar`

**ProductDetail.tsx (7 errors)** - 2 hours
- Fix `getProductDetail` type mismatch
- `getProductReviews`
- `createReview`

**OrderManagement.tsx (5 errors)** - 1.5 hours
- Fix `getOrders` type mismatch
- `getOrderDetails`
- `cancelOrder`

**ProductForm.tsx (4 errors)** - 1.5 hours
- `createProduct`
- `updateProduct`
- `uploadProductImages`

**Marketplace.tsx (3 errors)** - 1 hour
- `listProducts`
- `searchProducts`

**Search.tsx (2 errors)** - 1 hour
- `search`
- `getSearchSuggestions`

**Checkout.tsx (2 errors)** - 1 hour
- `createOrder`
- `processPayment`

**SellerProfile.tsx (4 errors)** - 1 hour
- Remaining type mismatches

**Total Page-Level:** 11 hours

#### Server-Side Fixes

**db-commerce.ts (2 errors)** - 1 hour
- Fix `userId` schema mismatch
- Update sales_activity_log queries

**security.middleware.ts (2 errors)** - 1 hour
- Fix `resetTime` type annotation
- Fix Response type mismatch

**Total Server-Side:** 2 hours

**Session 4 Total:** 13 hours

---

## PHASE R3: WALLET SYSTEM & DATABASE

**Goal:** Connect wallet system and fix database issues

**Duration:** 8-12 hours

**Expected Outcome:** 
- Wallet schema created
- Wallet router connected
- Database migrations applied
- Readiness: 85 → 92/100

### Tasks

1. **Create Wallet Schema** (2 hours)
   - Define wallet tables
   - Define transaction tables
   - Define ledger tables

2. **Create Wallet Router** (3 hours)
   - `getBalance` - Get wallet balance
   - `getTransactionHistory` - Get transactions
   - `getTransaction` - Get single transaction
   - `getPaymentLedger` - Get payment ledger
   - `getWalletStats` - Get wallet statistics

3. **Connect Wallet Router** (1 hour)
   - Import wallet router in main routers
   - Connect to appRouter

4. **Apply Migrations** (2 hours)
   - Generate migration SQL
   - Apply to database
   - Verify tables created

5. **Fix Database Connection** (2 hours)
   - Resolve SSL issues
   - Test connectivity
   - Verify all tables accessible

---

## PHASE R4: FULL BUILD & DEPLOYMENT VERIFICATION

**Goal:** Verify all systems working and ready for deployment

**Duration:** 4-6 hours

**Expected Outcome:**
- 0 TypeScript errors
- Frontend builds successfully
- Backend builds successfully
- Application starts successfully
- All procedures accessible
- Readiness: 92 → 95+/100

### Tasks

1. **Full Build Test** (1 hour)
   - `pnpm build` - Full build
   - `pnpm tsc --noEmit` - TypeScript check
   - Verify no errors

2. **Start Application** (1 hour)
   - Start dev server
   - Verify no runtime errors
   - Check console logs

3. **Test Key Flows** (2 hours)
   - Test authentication
   - Test marketplace flow
   - Test chat flow
   - Test feed flow
   - Test wallet flow

4. **Performance Check** (1 hour)
   - Check build size
   - Check bundle analysis
   - Optimize if needed

5. **Final Readiness Assessment** (1 hour)
   - Run all checks
   - Generate final report
   - Confirm deployment readiness

---

## ESTIMATED TOTAL TIMELINE

| Phase | Duration | Cumulative | Readiness |
|-------|----------|-----------|-----------|
| R1 (Completed) | 2 hours | 2 hours | 35 → 42/100 |
| R2 Session 2 | 6-8 hours | 8-10 hours | 42 → 55/100 |
| R2 Session 3 | 6-9 hours | 14-19 hours | 55 → 65/100 |
| R2 Session 4 | 8-12 hours | 22-31 hours | 65 → 85/100 |
| R3 (Wallet) | 8-12 hours | 30-43 hours | 85 → 92/100 |
| R4 (Verify) | 4-6 hours | 34-49 hours | 92 → 95+/100 |

**Total Estimated Time:** 34-49 hours (4-6 full working days)

**Realistic Timeline:** 
- Optimistic: 3-4 sessions (18-32 hours)
- Realistic: 4-5 sessions (25-40 hours)
- Conservative: 5-6 sessions (30-50 hours)

---

## SUCCESS CRITERIA

### Phase R2 Complete (101 → 0 errors)
- ✅ All tRPC procedures implemented
- ✅ All type mismatches resolved
- ✅ Frontend compiles without errors
- ✅ Backend compiles without errors

### Phase R3 Complete (Wallet System)
- ✅ Wallet schema created
- ✅ Wallet router connected
- ✅ Database migrations applied
- ✅ All wallet procedures accessible

### Phase R4 Complete (Deployment Ready)
- ✅ Full build succeeds
- ✅ Application starts without errors
- ✅ All key flows tested
- ✅ Readiness score 95+/100

---

## RISK MITIGATION

### Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| Database schema conflicts | Medium | High | Test migrations in dev first |
| Type mismatches during implementation | High | Medium | Re-run TypeScript after each router |
| Missing procedures discovered late | Medium | High | Test each router immediately after implementation |
| Performance issues | Low | Medium | Run performance checks in Phase R4 |
| Deployment compatibility | Low | High | Full integration testing in Phase R4 |

### Checkpoint Strategy

**Save checkpoints after:**
1. Each major router implementation
2. After Phase R2 completion
3. After Phase R3 completion
4. Before final deployment

**Rollback available:** Yes - to any previous checkpoint

---

## NEXT SESSION INSTRUCTIONS

### Start of Session 2

1. **Load Latest Checkpoint**
   ```
   Checkpoint: PHASE_R2_MARKETPLACE_RECOVERY_PROGRESS
   ```

2. **Verify Current State**
   ```bash
   cd /home/ubuntu/myanmarecommerce-social
   pnpm tsc --noEmit 2>&1 | grep "error TS" | wc -l
   # Should show: 101 errors
   ```

3. **Start Feed Router Implementation**
   - Open `server/routers/feed.router.ts`
   - Implement 8 procedures listed above
   - Test after each procedure

4. **Start Chat Router Implementation**
   - Open `server/routers/chat.router.ts`
   - Implement 8 procedures listed above
   - Test after each procedure

5. **Verify Progress**
   ```bash
   pnpm tsc --noEmit 2>&1 | grep "error TS" | wc -l
   # Should show: 76 errors (or fewer)
   ```

6. **Save Checkpoint**
   - Name: `PHASE_R2_FEED_CHAT_COMPLETE`
   - Description: Feed and Chat routers fully implemented

---

## CONCLUSION

**Current Status:** 42/100 readiness, 101 TypeScript errors

**Path Forward:** Clear 4-phase recovery plan with estimated 34-49 hours total

**Next Milestone:** Implement Feed & Chat routers (Session 2) to reach 55/100 readiness

**Deployment Target:** 95+/100 readiness after all phases complete

**Confidence Level:** HIGH - All remaining work is well-defined and straightforward router implementation
