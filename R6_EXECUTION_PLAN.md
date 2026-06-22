# PHASE R6 EXECUTION PLAN

**Objective:** Complete final error elimination and deployment verification  
**Target:** 0 TypeScript errors + GO/NO-GO decision  
**Estimated Duration:** 5-7 hours

---

## Phase R6A: Fix Remaining 10 TypeScript Errors

### Error 1-2: WalletBalance.tsx (2 errors)
**Issue:** Missing wallet router procedures  
**Fix:**
1. Check if wallet router exists in server/routers/
2. If missing: Create wallet router with getBalance, getTransactions procedures
3. Connect wallet router to appRouter in server/routers.ts
4. Update WalletBalance.tsx to use correct procedure names

**Verification:** `pnpm tsc` shows 0 errors in WalletBalance.tsx

### Error 3-4: LiveCheckoutSlideUp.tsx (2 errors)
**Issue:** Missing paymentMethod in checkout input schema  
**Fix:**
1. Review checkout input schema in marketplace router
2. Add paymentMethod field to input schema
3. Update LiveCheckoutSlideUp.tsx to include paymentMethod in mutation
4. Fix useQuery parameter types

**Verification:** `pnpm tsc` shows 0 errors in LiveCheckoutSlideUp.tsx

### Error 5: TransactionHistory.tsx (1 error)
**Issue:** wallet router not connected to appRouter  
**Fix:**
1. Verify wallet router is imported in server/routers.ts
2. Add wallet router to appRouter export
3. Update TransactionHistory.tsx to use trpc.wallet.*

**Verification:** `pnpm tsc` shows 0 errors in TransactionHistory.tsx

### Error 6-7: Checkout.tsx (2 errors)
**Issue:** Address validation and checkout input schema mismatch  
**Fix:**
1. Make address optional in Checkout.tsx state
2. Update checkout mutation to handle undefined address
3. Verify checkout input schema accepts optional address

**Verification:** `pnpm tsc` shows 0 errors in Checkout.tsx

### Error 8: LaunchDashboard.tsx (1 error)
**Issue:** DashboardMetrics type mismatch  
**Fix:**
1. Review DashboardMetrics interface definition
2. Update LaunchDashboard.tsx to match interface
3. Cast data to correct type if needed

**Verification:** `pnpm tsc` shows 0 errors in LaunchDashboard.tsx

### Error 9: BusinessDashboard.tsx (1 error)
**Issue:** useQuery parameter type mismatch  
**Fix:**
1. Check businessDashboard router query input schema
2. Update BusinessDashboard.tsx to pass correct parameters
3. Verify parameter types match schema

**Verification:** `pnpm tsc` shows 0 errors in BusinessDashboard.tsx

### Error 10: CommentsSection.tsx (1 error - already fixed)
**Status:** ✅ FIXED in R5C

---

## Phase R6B: Full Build Verification

### Step 1: TypeScript Compilation
```bash
cd /home/ubuntu/myanmarecommerce-social
pnpm tsc --noEmit
```
**Expected:** 0 errors

### Step 2: Frontend Build
```bash
pnpm build
```
**Expected:** Build succeeds, no errors

### Step 3: Backend Verification
```bash
pnpm ts
```
**Expected:** 0 errors

### Step 4: Test Suite
```bash
pnpm test
```
**Expected:** All tests pass

---

## Phase R6C: Deployment Verification

### 1. Database Layer Verification
- [ ] Check database connection (SSL certificate)
- [ ] Verify all tables exist
- [ ] Verify schema matches Drizzle schema
- [ ] Test basic CRUD operations
- [ ] Verify wallet tables created
- [ ] Verify marketplace tables created

### 2. Wallet Integration Verification
- [ ] Wallet router procedures exist
- [ ] Wallet procedures have correct signatures
- [ ] Database wallet tables exist
- [ ] Wallet balance queries work
- [ ] Transaction history queries work

### 3. Marketplace Integration Verification
- [ ] All marketplace procedures work
- [ ] Product queries return correct data
- [ ] Order procedures work
- [ ] Review procedures work
- [ ] Inventory procedures work

### 4. Chat System Verification
- [ ] Chat router connected
- [ ] Message procedures work
- [ ] Conversation procedures work
- [ ] User status tracking works

### 5. Search System Verification
- [ ] Search router connected
- [ ] Search queries work
- [ ] Trending searches work
- [ ] Search results formatted correctly

### 6. Security Verification
- [ ] Protected procedures require authentication
- [ ] Public procedures accessible without auth
- [ ] User data isolation verified
- [ ] No SQL injection vulnerabilities
- [ ] No XSS vulnerabilities
- [ ] CSRF protection enabled

### 7. Performance Baseline
- [ ] Frontend build size acceptable
- [ ] Backend startup time acceptable
- [ ] Database query performance acceptable
- [ ] API response times < 500ms

### 8. API Endpoint Verification
- [ ] All tRPC routes accessible
- [ ] OAuth callback working
- [ ] Authentication flow working
- [ ] User session management working

---

## Phase R6D: Final Decision Framework

### GO Decision Criteria (ALL must be true)
- ✅ TypeScript errors: 0
- ✅ Frontend builds successfully
- ✅ Backend compiles without errors
- ✅ All tests pass
- ✅ Database connectivity verified
- ✅ Wallet system functional
- ✅ Marketplace system functional
- ✅ Chat system functional
- ✅ Search system functional
- ✅ No critical security issues
- ✅ Performance acceptable

### NO-GO Decision Criteria (ANY is true)
- ❌ TypeScript errors > 0
- ❌ Build failures
- ❌ Database connectivity issues
- ❌ Critical security vulnerabilities
- ❌ Wallet system non-functional
- ❌ Marketplace system non-functional
- ❌ Performance degradation

---

## Execution Order

1. **R6A (2-3 hours):** Fix 10 remaining errors
   - Start with wallet router (fixes 3 errors)
   - Fix checkout input schema (fixes 2 errors)
   - Fix address validation (fixes 2 errors)
   - Fix dashboard types (fixes 2 errors)
   - Verify 0 errors

2. **R6B (1 hour):** Full build verification
   - TypeScript compile
   - Frontend build
   - Backend verification
   - Test suite

3. **R6C (2-3 hours):** Deployment verification
   - Database layer
   - Wallet integration
   - Marketplace integration
   - Security audit
   - Performance baseline

4. **R6D (30 min):** Final decision
   - Review all verification results
   - Make GO/NO-GO decision
   - Document final readiness score

---

## Success Metrics

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| TypeScript Errors | 0 | 10 | ⏳ In Progress |
| Frontend Build | Pass | Unknown | ⏳ Pending |
| Backend Build | Pass | Pass | ✅ Complete |
| Test Suite | 100% Pass | Unknown | ⏳ Pending |
| Database Connectivity | Connected | SSL Error | ⚠️ Non-blocking |
| Deployment Readiness | 95+/100 | 80-85/100 | ⏳ In Progress |

---

## Rollback Plan

If critical issues found:
1. Rollback to checkpoint 1f85b84f
2. Identify root cause
3. Plan alternative fix
4. Re-execute R6A with new approach

---

**Next Session:** Begin Phase R6A immediately
