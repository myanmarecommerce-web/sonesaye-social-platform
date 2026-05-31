# TypeScript Stabilization Roadmap

**Current Status:** 232 TypeScript errors remaining (from original 283)

**Progress:** 51 errors fixed (18% reduction)

---

## Error Categories & Fix Priority

### 1. Frontend Component Errors (100+ errors) - HIGHEST PRIORITY

**Files Affected:**
- `client/src/components/Feed/InfiniteFeed.tsx` (5 errors)
- `client/src/components/Messenger/ConversationScreen.tsx` (3 errors)
- `client/src/components/Reels/ReelCard.tsx` (3 errors)
- `client/src/components/ProtectedRoute.tsx` (1 error)
- `client/src/pages/Auth/*.tsx` (20+ errors)
- `client/src/pages/*.tsx` (30+ errors)

**Common Issues:**
- Missing imports from non-existent components
- Type mismatches in React props
- Implicit `any` types in component parameters
- Missing UI component exports

**Fix Strategy:**
1. Fix `client/src/components/shared/ui/index.ts` exports
2. Fix `client/src/components/ProtectedRoute.tsx` (missing spinner import)
3. Fix all Auth pages (Login, Register, SignUp, etc.)
4. Fix all page components (Reels, Groups, Watch, etc.)

**Estimated Effort:** 2-3 hours

---

### 2. Server Services & Exports (50+ errors) - HIGH PRIORITY

**Files Affected:**
- `server/db.ts` (7 errors - missing schema exports)
- `server/auth.service.ts` (5 errors - missing imports)
- `server/services/*.ts` (20+ errors)
- `server/routers/*.ts` (15+ errors)

**Common Issues:**
- Missing schema exports from drizzle
- Incorrect db import statements
- Missing type definitions
- Router procedure type mismatches

**Fix Strategy:**
1. Consolidate all schema exports in `server/db.ts`
2. Fix all router imports and exports
3. Fix service layer type definitions
4. Add proper type annotations to all procedures

**Estimated Effort:** 2-3 hours

---

### 3. Router Integration (30+ errors) - MEDIUM PRIORITY

**Files Affected:**
- `server/routers.ts` (10 errors)
- `server/routers/marketplace.router.ts` (10 errors)
- `server/routers/chat.router.ts` (5 errors)
- `server/routers/admin-review.router.ts` (5 errors)

**Common Issues:**
- Missing router exports
- Incorrect procedure type definitions
- Missing input validation schemas
- Type mismatches in router procedures

**Fix Strategy:**
1. Ensure all routers export proper types
2. Add Zod schemas to all procedures
3. Fix procedure input/output types
4. Verify tRPC type generation

**Estimated Effort:** 1-2 hours

---

### 4. Realtime Socket Integration (20+ errors) - MEDIUM PRIORITY

**Files Affected:**
- `server/realtime/socket-server.ts` (20 errors)

**Common Issues:**
- Missing Socket.IO type definitions
- Incorrect event handler signatures
- Missing imports for socket types
- Type mismatches in event handlers

**Fix Strategy:**
1. Install `@types/socket.io` if not present
2. Fix event handler type signatures
3. Add proper type annotations to socket handlers
4. Fix Socket.IO client/server type mismatches

**Estimated Effort:** 1-2 hours

---

### 5. Schema & Database (10+ errors) - LOW PRIORITY

**Files Affected:**
- `drizzle/schema-notifications.ts` (2 errors)
- `drizzle/schema-reels.ts` (1 error)

**Common Issues:**
- Missing enum type definitions
- Incorrect column type definitions
- Missing import statements

**Fix Strategy:**
1. Fix notification schema enum definitions
2. Fix reels schema column types
3. Ensure all schema imports are correct

**Estimated Effort:** 30 minutes

---

## Recommended Fix Order

1. **Phase 1:** Fix server exports and db layer (2-3 hours)
   - Fix `server/db.ts` exports
   - Fix `server/auth.service.ts` imports
   - Fix all service layer exports

2. **Phase 2:** Fix router integration (1-2 hours)
   - Fix `server/routers.ts` consolidation
   - Fix individual router exports
   - Verify tRPC type generation

3. **Phase 3:** Fix frontend components (2-3 hours)
   - Fix UI component exports
   - Fix Auth pages
   - Fix page components

4. **Phase 4:** Fix realtime socket (1-2 hours)
   - Fix socket-server imports and types
   - Fix event handler signatures

5. **Phase 5:** Fix schema issues (30 minutes)
   - Fix notification schema
   - Fix reels schema

---

## Build Verification Checklist

- [ ] `pnpm install` - All dependencies installed
- [ ] `pnpm typecheck` - Zero TypeScript errors
- [ ] `pnpm build` - Production build succeeds
- [ ] `pnpm test` - All tests pass
- [ ] Dev server starts without errors
- [ ] No console errors in browser
- [ ] All tRPC procedures type-check correctly
- [ ] All database queries type-check correctly

---

## Expected Outcome

**Target:** < 50 TypeScript errors remaining

**Current:** 232 errors
**Target:** < 50 errors
**Reduction Needed:** 182 errors (78% reduction)

**Estimated Time:** 8-12 hours of focused work

---

## Critical Notes

1. **Do NOT skip frontend fixes** - Frontend errors prevent build
2. **Do NOT skip server exports** - Server exports block tRPC types
3. **Do NOT skip router integration** - Router types cascade to frontend
4. **Do NOT introduce new features** - Focus only on stabilization
5. **Do NOT modify schemas** - Only fix type definitions

---

## Session Handoff

**For Next Session:**
1. Start with Phase 1 (server exports)
2. Follow recommended fix order
3. Run `pnpm typecheck` after each phase
4. Save checkpoint after each phase
5. Report progress after each 2-hour block

**Success Criteria:**
- [ ] TypeScript errors < 50
- [ ] `pnpm build` succeeds
- [ ] Dev server runs without errors
- [ ] All tRPC types resolve correctly
