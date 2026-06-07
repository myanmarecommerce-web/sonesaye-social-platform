# Security Remediation Plan

**Document Version:** 1.0  
**Date:** June 7, 2026  
**Author:** Manus AI  
**Status:** PLANNING PHASE - READY FOR IMPLEMENTATION

---

## Executive Summary

This document provides a detailed remediation plan for all identified security vulnerabilities. The plan prioritizes production-critical fixes while deferring low-risk development-only updates.

**Remediation Phases:**
- **Phase 1 (Immediate):** 4 critical vulnerabilities (2-3 hours)
- **Phase 2 (Week 1):** 3 important vulnerabilities (2-3 hours)
- **Phase 3 (Post-Launch):** ~80 low-risk vulnerabilities (4-6 hours)

**Total Effort:** 8-12 hours  
**Go-Live Blocker:** Phase 1 only (2-3 hours)

---

## Phase 1: Critical Security Fixes (IMMEDIATE)

### Fix #1: axios - Prototype Pollution Vulnerabilities

**Vulnerability:** Multiple prototype pollution issues (8 CVEs)  
**Severity:** 🔴 HIGH  
**Production Risk:** ⚠️ HIGH  
**Effort:** 30 minutes  
**Breaking Changes:** ✅ NONE

**Implementation Steps:**

1. **Update axios package:**
```bash
cd /home/ubuntu/myanmarecommerce-social
pnpm update axios@latest
# Should update from 1.12.2 to 1.15.1+
```

2. **Verify update:**
```bash
pnpm list axios
# Expected: axios@1.15.1 or higher
```

3. **Run tests:**
```bash
pnpm test
# All tests should pass
```

4. **Check for breaking changes:**
```bash
# Review axios changelog for any API changes
# Expected: No breaking changes
```

5. **Verify in staging:**
```bash
# Deploy to staging
# Test all HTTP requests (file uploads, API calls, etc.)
# Monitor for any errors
```

**Validation Checklist:**
- [ ] axios updated to 1.15.1+
- [ ] All tests passing
- [ ] No breaking changes observed
- [ ] HTTP requests working correctly
- [ ] File uploads working
- [ ] API integrations working

**Rollback Plan:**
```bash
pnpm update axios@1.12.2
pnpm test
```

---

### Fix #2: drizzle-orm - SQL Injection Vulnerability

**Vulnerability:** SQL injection via improperly escaped parameters  
**Severity:** 🔴 HIGH  
**Production Risk:** ⚠️ HIGH  
**Effort:** 20 minutes  
**Breaking Changes:** ✅ NONE

**Implementation Steps:**

1. **Update drizzle-orm package:**
```bash
pnpm update drizzle-orm@latest
# Should update from 0.30.0 to 0.31.0+
```

2. **Update drizzle-kit (if needed):**
```bash
pnpm update drizzle-kit@latest
```

3. **Run tests:**
```bash
pnpm test
# All database tests should pass
```

4. **Verify database operations:**
```bash
# Test all database operations:
# - User creation
# - Message insertion
# - Conversation queries
# - Verification requests
```

5. **Check migrations:**
```bash
# Verify no migration issues
# All migrations should apply cleanly
```

**Validation Checklist:**
- [ ] drizzle-orm updated to 0.31.0+
- [ ] drizzle-kit updated
- [ ] All database tests passing
- [ ] No migration issues
- [ ] Query performance unchanged

**Rollback Plan:**
```bash
pnpm update drizzle-orm@0.30.0
pnpm test
```

---

### Fix #3: fast-xml-parser - XXE Vulnerability

**Vulnerability:** Entity encoding bypass via XXE  
**Severity:** 🔴 CRITICAL  
**Production Risk:** ⚠️ MEDIUM (transitive dependency)  
**Effort:** 10 minutes  
**Breaking Changes:** ✅ NONE

**Implementation Steps:**

1. **Update fast-xml-parser package:**
```bash
pnpm update fast-xml-parser@latest
# Should update from 5.2.5 to 5.3.8+
```

2. **Verify AWS SDK still works:**
```bash
# Test S3 operations:
# - File uploads
# - File downloads
# - Metadata retrieval
```

3. **Run tests:**
```bash
pnpm test
# All S3-related tests should pass
```

**Validation Checklist:**
- [ ] fast-xml-parser updated to 5.3.8+
- [ ] S3 uploads working
- [ ] S3 downloads working
- [ ] All tests passing

**Rollback Plan:**
```bash
pnpm update fast-xml-parser@5.2.5
pnpm test
```

---

### Fix #4: lodash - Code Injection Vulnerability

**Vulnerability:** Code injection via _.template  
**Severity:** 🔴 HIGH  
**Production Risk:** ⚠️ MEDIUM  
**Effort:** 20 minutes  
**Breaking Changes:** ✅ NONE

**Implementation Steps:**

1. **Check lodash usage:**
```bash
grep -r "_.template" /home/ubuntu/myanmarecommerce-social/server
grep -r "_.template" /home/ubuntu/myanmarecommerce-social/client
# Expected: No results (_.template not used)
```

2. **Update lodash package:**
```bash
pnpm update lodash@latest
# Should update to 4.17.21+
```

3. **Run tests:**
```bash
pnpm test
# All tests should pass
```

4. **Verify no regressions:**
```bash
# Test all utility functions that use lodash
# - Array operations
# - Object operations
# - String operations
```

**Validation Checklist:**
- [ ] lodash updated to 4.17.21+
- [ ] _.template not used in codebase
- [ ] All tests passing
- [ ] No regressions observed

**Rollback Plan:**
```bash
pnpm update lodash@4.17.21
pnpm test
```

---

### Phase 1 Completion Checklist

**Before Deployment:**
- [ ] All 4 critical vulnerabilities fixed
- [ ] Full test suite passing (100%)
- [ ] No new vulnerabilities introduced
- [ ] Staging deployment successful
- [ ] 24-hour stability monitoring completed

**Deployment:**
- [ ] Create backup of production database
- [ ] Deploy to production
- [ ] Monitor error rates
- [ ] Monitor performance metrics
- [ ] Monitor security logs

---

## Phase 2: Important Security Fixes (WEEK 1)

### Fix #5: pnpm - Command Injection

**Vulnerability:** Command injection via environment variables  
**Severity:** 🟠 HIGH  
**Production Risk:** ✅ LOW (dev tool)  
**Effort:** 20 minutes  
**Timeline:** Week 1, Day 3-5

**Implementation:**
```bash
pnpm update pnpm@latest
# Update to latest version
pnpm install
# Reinstall dependencies
pnpm test
# Verify all tests pass
```

---

### Fix #6: node-tar - File Traversal

**Vulnerability:** Arbitrary file overwrite/read via path traversal  
**Severity:** 🟠 HIGH  
**Production Risk:** ✅ LOW (transitive)  
**Effort:** 20 minutes  
**Timeline:** Week 1, Day 3-5

**Implementation:**
```bash
# Update parent package (pnpm) which includes tar
pnpm update pnpm@latest
pnpm test
```

---

### Fix #7: DOMPurify - XSS Vulnerability

**Vulnerability:** Cross-site scripting via class attribute  
**Severity:** 🟡 MODERATE  
**Production Risk:** ⚠️ MEDIUM  
**Effort:** 20 minutes  
**Timeline:** Week 1, Day 3-5

**Implementation:**
```bash
pnpm update dompurify@latest
# Update to latest version
pnpm test
# Verify all tests pass
```

---

### Fix #8: @trpc/server - RC to Stable

**Vulnerability:** Using RC version instead of stable  
**Severity:** 🟠 HIGH  
**Production Risk:** ⚠️ MEDIUM  
**Effort:** 1-2 hours  
**Timeline:** Week 1, Day 3-5

**Implementation Steps:**

1. **Update @trpc/server to stable:**
```bash
pnpm update @trpc/server@latest
# Should update from 11.0.0-rc.465 to 11.0.0+
```

2. **Update related packages:**
```bash
pnpm update @trpc/client@latest
pnpm update @trpc/react-query@latest
```

3. **Run comprehensive tests:**
```bash
pnpm test
# All tests should pass
```

4. **Test tRPC procedures:**
```bash
# Test all tRPC endpoints:
# - Chat procedures
# - User procedures
# - Verification procedures
# - Notification procedures
```

5. **Verify no breaking changes:**
```bash
# Check for any API changes
# Review @trpc/server changelog
# Expected: No breaking changes
```

**Validation Checklist:**
- [ ] @trpc/server updated to stable
- [ ] All tRPC procedures working
- [ ] All tests passing
- [ ] No API changes required

---

### Phase 2 Completion Checklist

**Before Deployment:**
- [ ] All 4 Phase 2 vulnerabilities fixed
- [ ] Full test suite passing (100%)
- [ ] Staging deployment successful
- [ ] 24-hour stability monitoring completed

---

## Phase 3: Post-Launch Fixes (WEEK 2-3)

### Development-Only Fixes

These can be fixed after production launch as they don't affect runtime:

| Package | Current | Target | Effort | Timeline |
|---------|---------|--------|--------|----------|
| vitest | 2.1.9 | 4.1.0+ | 30 min | Week 2 |
| vite | 5.4.11 | 5.5.0+ | 30 min | Week 2 |
| rollup | 4.x | 4.x+ | 20 min | Week 2 |
| esbuild | 0.x | 0.x+ | 20 min | Week 2 |

**Implementation:**
```bash
# Update all dev dependencies
pnpm update --save-dev vitest vite rollup esbuild
pnpm test
```

---

### Transitive Dependency Updates

Update remaining transitive dependencies:

```bash
# Update all dependencies
pnpm update

# Run full test suite
pnpm test

# Check for vulnerabilities
pnpm audit

# Expected result: 0 vulnerabilities
```

---

## Validation & Testing Strategy

### Pre-Deployment Testing

1. **Unit Tests:**
```bash
pnpm test
# Expected: All tests passing
```

2. **Integration Tests:**
```bash
# Test all major features:
# - User authentication
# - Message sending
# - File uploads
# - Database operations
# - Socket.IO events
```

3. **Security Tests:**
```bash
# Run security-specific tests
# - SQL injection tests
# - XSS prevention tests
# - CSRF protection tests
# - Authentication tests
```

4. **Performance Tests:**
```bash
# Verify no performance degradation
# - Message latency < 100ms
# - Database query time < 50ms
# - File upload speed unchanged
```

---

### Post-Deployment Monitoring

1. **Error Rate Monitoring:**
```
- Monitor application error logs
- Expected: No increase in error rate
- Alert threshold: >1% error rate
```

2. **Performance Monitoring:**
```
- Monitor message latency
- Monitor database query time
- Monitor file upload speed
- Expected: No degradation
```

3. **Security Monitoring:**
```
- Monitor for security-related errors
- Monitor for SQL injection attempts
- Monitor for XSS attempts
- Monitor for CSRF attempts
```

---

## Rollback Procedures

### If Phase 1 Fails

```bash
# Rollback all Phase 1 updates
pnpm update axios@1.12.2
pnpm update drizzle-orm@0.30.0
pnpm update fast-xml-parser@5.2.5
pnpm update lodash@4.17.21

# Run tests
pnpm test

# Redeploy to production
# Investigate root cause
# Plan remediation
```

### If Phase 2 Fails

```bash
# Rollback specific package
pnpm update @trpc/server@11.0.0-rc.465

# Run tests
pnpm test

# Redeploy
# Investigate root cause
```

---

## Success Criteria

| Criterion | Target | Measurement |
|-----------|--------|-------------|
| All critical vulnerabilities fixed | 4/4 | pnpm audit |
| All tests passing | 100% | pnpm test |
| No new vulnerabilities | 0 | pnpm audit |
| Error rate unchanged | <1% | Application logs |
| Performance unchanged | Baseline | Performance metrics |
| Production deployment successful | YES | Deployment logs |

---

## Timeline & Effort Summary

| Phase | Vulnerabilities | Effort | Timeline | Blocker |
|-------|-----------------|--------|----------|---------|
| Phase 1 | 4 critical | 2-3 hours | IMMEDIATE | YES |
| Phase 2 | 4 important | 2-3 hours | Week 1 | NO |
| Phase 3 | ~80 low-risk | 4-6 hours | Post-Launch | NO |
| **Total** | **~88** | **8-12 hours** | **1-2 weeks** | **2-3 hours** |

---

## Conclusion

The security remediation plan provides a structured approach to fixing all identified vulnerabilities. The plan prioritizes production-critical fixes (Phase 1) while deferring low-risk updates to post-launch.

**Go-Live Recommendation:** ✅ **PROCEED AFTER PHASE 1** (2-3 hours of work)

---

**Document Status:** FINAL  
**Next Step:** GO_LIVE_SECURITY_STATUS.md (final recommendation)
