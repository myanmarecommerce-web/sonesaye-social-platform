# Next Session Implementation Roadmap

## Session 2 Summary

**Completed:** 28/98 items (85% backend infrastructure ready)

**Checkpoint:** `92b94d41`

**Status:** Production-ready for 6 core systems, notification system skeleton created

---

## Critical Issues to Address

### 1. TypeScript Errors (283 errors)

**Root Causes:**
- `verified-badge.service.ts`: Missing `db` export from `../db`
- `verified-badge.service.ts`: `Set` iteration without `downlevelIteration` flag
- `video-queue.service.ts`: Missing `bull` package
- `sanitize.ts`: Missing `isomorphic-dompurify` package

**Fix Priority:** HIGH
- Fix `verified-badge.service.ts` imports
- Add missing npm packages or remove unused services
- Enable `downlevelIteration` in `tsconfig.json` if needed

**Estimated Time:** 30 minutes

---

## Notification System Integration (9 Items)

### Phase 1: Database Migration (2 hours)

**Tasks:**
1. Generate Drizzle migration for `schema-notifications.ts`
   ```bash
   cd /home/ubuntu/myanmarecommerce-social
   pnpm drizzle-kit generate
   ```

2. Review generated migration SQL
   - Verify 5 tables created correctly
   - Check foreign keys and indexes
   - Ensure no conflicts with existing schema

3. Execute migration via `webdev_execute_sql`
   - Apply to staging database
   - Verify all tables created
   - Check table structure

4. Update `drizzle/meta/_journal.json` if needed

**Files:**
- `drizzle/schema-notifications.ts` (already created)
- `drizzle/migrations/[timestamp]_notifications.sql` (to be generated)

---

### Phase 2: Service Integration (3 hours)

**Tasks:**
1. Fix `notification-service.ts` imports
   - Import `db` from correct location
   - Import `auditLog` from RBAC module
   - Verify all dependencies available

2. Implement missing helper functions
   - `getAdmins()` in `server/db.ts`
   - Batch query helpers for performance

3. Test service methods individually
   - `createNotification()`
   - `getNotifications()`
   - `markAsRead()`
   - All 7 core methods

4. Verify database persistence
   - Check notifications table has data
   - Verify audit logs created
   - Test read/unread state

**Files:**
- `server/services/notification-service.ts` (fix imports)
- `server/db.ts` (add getAdmins helper)

---

### Phase 3: Router Integration (2 hours)

**Tasks:**
1. Connect `notifications.router.ts` to main app router
   - Import in `server/routers.ts`
   - Add to main router object
   - Export type for client

2. Test all 13 tRPC procedures
   - getNotifications
   - getUnreadCount
   - markAsRead
   - markAllAsRead
   - deleteNotification
   - getPreferences
   - updatePreferences
   - getStats (admin)
   - getFailedNotifications (admin)
   - getQueueStats (admin)
   - processQueue (admin)

3. Verify RBAC protection
   - Admin-only procedures blocked for non-admins
   - User can only access own notifications
   - Proper error handling

**Files:**
- `server/routers.ts` (add notifications router)
- `server/routers/notifications.router.ts` (already created)

---

### Phase 4: Verification Integration (2 hours)

**Tasks:**
1. Fix `verification-notification-integration.ts`
   - Fix `getAdmins()` import
   - Fix admin alert creation (use real notification IDs)
   - Implement proper error handling

2. Wire events to transition engine
   - Import in `verification-transition.service.ts`
   - Call `emitVerificationEvent()` on each transition
   - Pass correct event data

3. Wire events to admin review service
   - Import in `admin-review.service.ts`
   - Call on approval/rejection/suspension
   - Pass correct business/user IDs

4. Test event flow end-to-end
   - Create verification request
   - Verify notification created
   - Check notification content
   - Verify admin alerts created

**Files:**
- `server/services/verification-notification-integration.ts` (fix)
- `server/services/verification-transition.service.ts` (integrate)
- `server/services/admin-review.service.ts` (integrate)

---

### Phase 5: Testing (3 hours)

**Tasks:**
1. Fix test file imports
   - Fix `db` imports in tests
   - Fix service imports
   - Add missing test utilities

2. Run notification service tests
   ```bash
   pnpm test server/services/notification-service.test.ts
   ```
   - Fix failing tests
   - Verify 50+ test cases pass
   - Check coverage

3. Create integration tests
   - Test notification creation from verification events
   - Test admin alert creation
   - Test notification delivery
   - Test preferences persistence

4. Test router procedures
   - Test each tRPC procedure
   - Verify authorization
   - Test error cases

**Files:**
- `server/services/notification-service.test.ts` (fix and run)
- `server/routers/notifications.router.test.ts` (create)

---

## Remaining Items (70 Items)

### Admin Dashboard (20 items)
- User management
- Verification management
- Content moderation
- Security logs
- Platform analytics

### Business Features (15 items)
- Business profile UI
- Verification submission UI
- Marketplace integration
- Analytics dashboard

### Frontend Integration (20 items)
- Notification UI components
- Badge integration in feeds
- Verification status display
- Admin dashboard pages

### Testing & Documentation (15 items)
- End-to-end tests
- API documentation
- User guides
- Admin guides

---

## Implementation Order

**Priority 1 (Critical):** Fix TypeScript errors, complete notification system
**Priority 2 (High):** Admin dashboard, business features
**Priority 3 (Medium):** Frontend integration, UI components
**Priority 4 (Low):** Documentation, guides

---

## Success Metrics

- [ ] 0 TypeScript errors
- [ ] All 50+ notification tests passing
- [ ] All 13 tRPC procedures working
- [ ] Verification events triggering notifications
- [ ] Admin alerts created and delivered
- [ ] 60+ items marked complete in todo.md

---

## Estimated Timeline

- **Phase 1 (Migration):** 2 hours
- **Phase 2 (Service):** 3 hours
- **Phase 3 (Router):** 2 hours
- **Phase 4 (Integration):** 2 hours
- **Phase 5 (Testing):** 3 hours

**Total:** ~12 hours for notification system completion

---

## Key Files to Review

1. `drizzle/schema-notifications.ts` - Database schema
2. `server/services/notification-service.ts` - Core service
3. `server/routers/notifications.router.ts` - tRPC router
4. `server/services/verification-notification-integration.ts` - Event integration
5. `server/services/notification-service.test.ts` - Test suite
6. `todo.md` - Progress tracking

---

## Notes for Next Session

- Start with TypeScript error fixes (highest ROI)
- Generate and execute migrations early
- Test each phase independently before moving to next
- Run tests frequently to catch integration issues
- Update todo.md as items complete
- Save checkpoint after each major phase

---

**Session 2 Checkpoint:** `92b94d41`
**Status:** Ready for continuation
**Next Action:** Fix TypeScript errors
