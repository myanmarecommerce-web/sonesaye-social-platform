# SONESAYE R6 LAST MILE PLAN

## Objective

Reduce TypeScript errors from 3 → 0 and complete full deployment verification.

## Next Session Tasks

### Step 1: Fix getSalesAnalytics Procedure (15 min)

**File:** `server/routers/business-dashboard.router.ts`

**Action:** Add input schema to `getSalesAnalytics` procedure:

```typescript
getSalesAnalytics: protectedProcedure
  .input(z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    limit: z.number().optional().default(10),
  }))
  .query(async ({ ctx, input }) => {
    // existing implementation
  }),
```

**Expected Result:** 3 → 0 errors

### Step 2: Verify TypeScript Compile (5 min)

```bash
cd /home/ubuntu/myanmarecommerce-social && pnpm tsc --noEmit 2>&1 | tail -5
```

**Expected Output:** `Found 0 errors.`

### Step 3: Run Frontend Build (5 min)

```bash
cd /home/ubuntu/myanmarecommerce-social && pnpm build
```

**Expected Output:** Build successful, no errors.

### Step 4: Run Backend Build (5 min)

Verify server starts without errors:

```bash
cd /home/ubuntu/myanmarecommerce-social && pnpm tsc --noEmit --project tsconfig.json
```

### Step 5: Verify Database Layer (10 min)

- Check all migrations are applied
- Verify wallet tables exist
- Verify marketplace tables exist
- Verify business suite tables exist

### Step 6: Verify Wallet Integration (5 min)

- Confirm wallet router is connected to appRouter
- Confirm wallet procedures are accessible
- Confirm wallet balance query works

### Step 7: Verify Marketplace Integration (5 min)

- Confirm all marketplace procedures exist
- Confirm product listing works
- Confirm order management works

### Step 8: Security Verification (5 min)

- Confirm security middleware is active
- Confirm CSRF protection is in place
- Confirm rate limiting is configured

### Step 9: Generate Final Report (15 min)

Create `R6_DEPLOYMENT_VERIFICATION_REPORT.md` with:
- Final TypeScript status (0 errors)
- Build status (pass/fail)
- Security status
- Database status
- API status
- Remaining risks
- Production readiness score

### Step 10: Final GO/NO-GO Decision

**GO Criteria:**
- [ ] TypeScript errors = 0
- [ ] Frontend build passes
- [ ] Backend build passes
- [ ] All routers connected
- [ ] Database accessible
- [ ] No critical security issues
- [ ] No critical blockers

## Time Estimate

**Total:** 1-2 hours

## Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| getSalesAnalytics fix breaks other code | Low | Low | Input schema is additive |
| Database SSL still fails | Medium | Medium | SSL config in env vars |
| New errors appear after fix | Low | Low | Only 1 file changed |

## Expected Final Score

**Deployment Readiness: 95+/100**

**Recommendation: CONDITIONAL GO**
- If all 10 steps pass → GO FOR DEPLOYMENT
- If database SSL fails → CONDITIONAL GO (app works, DB needs config)
- If new errors appear → NO-GO (investigate first)
