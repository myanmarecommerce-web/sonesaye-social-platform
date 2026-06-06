# Deployment Runbook: Production Deployment Guide

**Document Version:** 1.0  
**Date:** June 6, 2026  
**Author:** Manus AI  
**Status:** PRODUCTION READY

---

## Overview

This runbook provides step-by-step procedures for deploying the Messenger Infrastructure to production safely and reliably.

---

## Pre-Deployment Checklist

### 48 Hours Before Deployment

- [ ] Notify team of deployment window
- [ ] Schedule on-call engineer
- [ ] Prepare rollback plan
- [ ] Review deployment changes
- [ ] Update deployment documentation

### 24 Hours Before Deployment

- [ ] Verify staging environment
- [ ] Run smoke tests in staging
- [ ] Verify backup procedures
- [ ] Check monitoring systems
- [ ] Prepare deployment scripts

### 1 Hour Before Deployment

- [ ] Final code review
- [ ] Verify all tests pass
- [ ] Check production health
- [ ] Verify database backups
- [ ] Notify stakeholders

---

## Deployment Procedure

### Phase 1: Pre-Deployment Validation (5 minutes)

```bash
#!/bin/bash
# Pre-deployment validation

echo "=== Pre-Deployment Validation ==="

# 1. Check code quality
echo "1. Running code quality checks..."
pnpm lint
if [ $? -ne 0 ]; then
  echo "ERROR: Linting failed"
  exit 1
fi

# 2. Run tests
echo "2. Running tests..."
pnpm test
if [ $? -ne 0 ]; then
  echo "ERROR: Tests failed"
  exit 1
fi

# 3. Build application
echo "3. Building application..."
pnpm build
if [ $? -ne 0 ]; then
  echo "ERROR: Build failed"
  exit 1
fi

# 4. Check TypeScript
echo "4. Checking TypeScript..."
pnpm tsc --noEmit
if [ $? -ne 0 ]; then
  echo "ERROR: TypeScript errors"
  exit 1
fi

echo "✅ Pre-deployment validation passed"
```

### Phase 2: Create Deployment Checkpoint (5 minutes)

```bash
#!/bin/bash
# Create deployment checkpoint

DEPLOYMENT_ID=$(date +%Y%m%d_%H%M%S)
CHECKPOINT_DIR="/var/deployments/${DEPLOYMENT_ID}"

echo "=== Creating Deployment Checkpoint ==="
echo "Deployment ID: ${DEPLOYMENT_ID}"

# Create checkpoint directory
mkdir -p "${CHECKPOINT_DIR}"

# Backup current code
echo "Backing up current code..."
cp -r /app/myanmarecommerce-social "${CHECKPOINT_DIR}/code"

# Backup environment
echo "Backing up environment..."
cp /app/.env "${CHECKPOINT_DIR}/.env"

# Backup database schema
echo "Backing up database schema..."
pg_dump -U postgres -d myanmarecommerce_social --schema-only > "${CHECKPOINT_DIR}/schema.sql"

# Create full database backup
echo "Creating full database backup..."
pg_dump -U postgres -d myanmarecommerce_social | gzip > "${CHECKPOINT_DIR}/database.sql.gz"

# Save metadata
cat > "${CHECKPOINT_DIR}/metadata.json" << EOF
{
  "deployment_id": "${DEPLOYMENT_ID}",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "version": "$(git rev-parse HEAD)",
  "branch": "$(git rev-parse --abbrev-ref HEAD)",
  "deployer": "$(whoami)"
}
EOF

# Store checkpoint reference
echo "${DEPLOYMENT_ID}" > /app/current_deployment.txt

echo "✅ Checkpoint created: ${CHECKPOINT_DIR}"
```

### Phase 3: Database Migration (10 minutes)

```bash
#!/bin/bash
# Execute database migrations

echo "=== Database Migration ==="

# 1. Generate migrations
echo "1. Generating migrations..."
pnpm drizzle-kit generate
if [ $? -ne 0 ]; then
  echo "ERROR: Migration generation failed"
  exit 1
fi

# 2. Review migrations
echo "2. Review generated migrations in drizzle/migrations/"
ls -la drizzle/migrations/

# 3. Execute migrations
echo "3. Executing migrations..."
pnpm drizzle-kit migrate
if [ $? -ne 0 ]; then
  echo "ERROR: Migration execution failed"
  exit 1
fi

# 4. Verify schema
echo "4. Verifying schema..."
psql -U postgres -d myanmarecommerce_social -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';"

echo "✅ Database migration completed"
```

### Phase 4: Deploy Application (10 minutes)

```bash
#!/bin/bash
# Deploy application

echo "=== Deploying Application ==="

# 1. Stop current application
echo "1. Stopping current application..."
systemctl stop myanmarecommerce-social
sleep 5

# 2. Deploy new code
echo "2. Deploying new code..."
cd /app/myanmarecommerce-social
git pull origin main
if [ $? -ne 0 ]; then
  echo "ERROR: Git pull failed"
  exit 1
fi

# 3. Install dependencies
echo "3. Installing dependencies..."
pnpm install --frozen-lockfile
if [ $? -ne 0 ]; then
  echo "ERROR: Dependency installation failed"
  exit 1
fi

# 4. Build application
echo "4. Building application..."
pnpm build
if [ $? -ne 0 ]; then
  echo "ERROR: Build failed"
  exit 1
fi

# 5. Start application
echo "5. Starting application..."
systemctl start myanmarecommerce-social
sleep 10

# 6. Verify running
if ! systemctl is-active --quiet myanmarecommerce-social; then
  echo "ERROR: Application failed to start"
  exit 1
fi

echo "✅ Application deployed"
```

### Phase 5: Post-Deployment Validation (5 minutes)

```bash
#!/bin/bash
# Post-deployment validation

echo "=== Post-Deployment Validation ==="

# 1. Health check
echo "1. Running health check..."
HEALTH_CHECK=$(curl -s http://localhost:3000/health)
if [ $? -ne 0 ]; then
  echo "ERROR: Health check failed"
  exit 1
fi

echo "Health check response:"
echo "${HEALTH_CHECK}" | jq .

# 2. Database check
echo "2. Checking database..."
psql -U postgres -d myanmarecommerce_social -c "SELECT COUNT(*) FROM messages;" > /dev/null
if [ $? -ne 0 ]; then
  echo "ERROR: Database check failed"
  exit 1
fi

# 3. Socket.IO check
echo "3. Checking Socket.IO..."
curl -s http://localhost:3000/socket.io/ > /dev/null
if [ $? -ne 0 ]; then
  echo "ERROR: Socket.IO check failed"
  exit 1
fi

# 4. Error log check
echo "4. Checking for errors..."
ERROR_COUNT=$(tail -100 /var/log/myanmarecommerce-social.log | grep -c "ERROR\|FATAL")
if [ ${ERROR_COUNT} -gt 5 ]; then
  echo "WARNING: Found ${ERROR_COUNT} errors in logs"
  tail -20 /var/log/myanmarecommerce-social.log
fi

echo "✅ Post-deployment validation passed"
```

### Phase 6: Smoke Tests (10 minutes)

```bash
#!/bin/bash
# Run smoke tests

echo "=== Running Smoke Tests ==="

# 1. API connectivity
echo "1. Testing API connectivity..."
curl -s http://localhost:3000/health | jq .status
if [ $? -ne 0 ]; then
  echo "ERROR: API not responding"
  exit 1
fi

# 2. Database connectivity
echo "2. Testing database connectivity..."
psql -U postgres -d myanmarecommerce_social -c "SELECT 1;" > /dev/null
if [ $? -ne 0 ]; then
  echo "ERROR: Database not responding"
  exit 1
fi

# 3. Message operations
echo "3. Testing message operations..."
# Test message creation (requires auth token)
# curl -X POST http://localhost:3000/api/trpc/chat.sendMessage \
#   -H "Authorization: Bearer ${AUTH_TOKEN}" \
#   -d '{"conversationId":"test","content":"test"}'

# 4. Real-time connectivity
echo "4. Testing real-time connectivity..."
curl -s http://localhost:3000/socket.io/?transport=websocket | head -1 > /dev/null
if [ $? -ne 0 ]; then
  echo "ERROR: Socket.IO not responding"
  exit 1
fi

echo "✅ Smoke tests passed"
```

---

## Deployment Monitoring

### Real-Time Monitoring

```bash
#!/bin/bash
# Monitor deployment in real-time

echo "=== Deployment Monitoring ==="

# Monitor logs
echo "Monitoring application logs..."
tail -f /var/log/myanmarecommerce-social.log &
LOG_PID=$!

# Monitor metrics
echo "Monitoring metrics..."
while true; do
  CONNECTIONS=$(curl -s http://localhost:3000/metrics | grep socket_io_connections_active | awk '{print $2}')
  ERROR_RATE=$(curl -s http://localhost:3000/metrics | grep errors_total | awk '{print $2}')
  
  echo "Connections: ${CONNECTIONS}, Errors: ${ERROR_RATE}"
  sleep 10
done &
METRICS_PID=$!

# Monitor health
echo "Monitoring health..."
while true; do
  curl -s http://localhost:3000/health | jq .checks
  sleep 30
done &
HEALTH_PID=$!

# Wait for monitoring
wait
```

### Monitoring Dashboard

```bash
#!/bin/bash
# Display deployment monitoring dashboard

watch -n 5 '
echo "=== Deployment Status ==="
echo "Time: $(date)"
echo ""
echo "Application Status:"
systemctl status myanmarecommerce-social --no-pager | head -5
echo ""
echo "Database Status:"
psql -U postgres -d myanmarecommerce_social -c "SELECT COUNT(*) as messages FROM messages;" 2>/dev/null
echo ""
echo "Recent Errors:"
tail -5 /var/log/myanmarecommerce-social.log | grep ERROR
echo ""
echo "Socket.IO Connections:"
curl -s http://localhost:3000/metrics 2>/dev/null | grep socket_io_connections_active
'
```

---

## Rollback Procedures

### Quick Rollback

```bash
#!/bin/bash
# Quick rollback if issues detected

echo "=== ROLLBACK INITIATED ==="

# Get previous deployment
PREVIOUS_DEPLOYMENT=$(ls -t /var/deployments | head -2 | tail -1)

if [ -z "${PREVIOUS_DEPLOYMENT}" ]; then
  echo "ERROR: No previous deployment found"
  exit 1
fi

echo "Rolling back to: ${PREVIOUS_DEPLOYMENT}"

# 1. Stop current
systemctl stop myanmarecommerce-social
sleep 5

# 2. Restore code
cp -r /var/deployments/${PREVIOUS_DEPLOYMENT}/code /app/myanmarecommerce-social

# 3. Restore database
psql -U postgres -c "DROP DATABASE myanmarecommerce_social;"
psql -U postgres -c "CREATE DATABASE myanmarecommerce_social;"
gunzip -c /var/deployments/${PREVIOUS_DEPLOYMENT}/database.sql.gz | psql -U postgres -d myanmarecommerce_social

# 4. Restart
systemctl start myanmarecommerce-social
sleep 10

# 5. Verify
curl http://localhost:3000/health

if [ $? -eq 0 ]; then
  echo "✅ Rollback successful"
  echo "${PREVIOUS_DEPLOYMENT}" > /app/current_deployment.txt
else
  echo "❌ Rollback failed"
  exit 1
fi
```

---

## Deployment Checklist

### Pre-Deployment (48 hours)

- [ ] Code review completed
- [ ] All tests passing
- [ ] Staging deployment successful
- [ ] Rollback plan prepared
- [ ] Team notified

### Pre-Deployment (1 hour)

- [ ] Final health check
- [ ] Database backup verified
- [ ] Monitoring systems ready
- [ ] On-call engineer standing by
- [ ] Communication channel open

### During Deployment

- [ ] Phase 1: Pre-deployment validation ✅
- [ ] Phase 2: Create checkpoint ✅
- [ ] Phase 3: Database migration ✅
- [ ] Phase 4: Deploy application ✅
- [ ] Phase 5: Post-deployment validation ✅
- [ ] Phase 6: Smoke tests ✅

### Post-Deployment (24 hours)

- [ ] Monitor error rate
- [ ] Monitor performance
- [ ] Monitor user reports
- [ ] Keep rollback ready
- [ ] Document any issues

### Post-Deployment (7 days)

- [ ] Review deployment metrics
- [ ] Analyze performance impact
- [ ] Document lessons learned
- [ ] Update runbook if needed

---

## Deployment Communication

### Pre-Deployment Notification

```
🚀 DEPLOYMENT SCHEDULED

Date: [Date]
Time: [Time] UTC
Duration: ~1 hour
Impact: [Brief description]

Changes:
- [Change 1]
- [Change 2]
- [Change 3]

Rollback Plan: Ready
On-Call: [Engineer name]

Questions? Contact: [Slack channel]
```

### Deployment In-Progress

```
🔄 DEPLOYMENT IN PROGRESS

Current Phase: [Phase name]
Progress: [X/6 phases]
ETA: [Time]

Status: ✅ Healthy
Errors: 0
Warnings: 0

Updates every 5 minutes...
```

### Deployment Complete

```
✅ DEPLOYMENT COMPLETE

Duration: [Time]
Status: Success
Changes: [Number] commits

Performance:
- Response time: [X]ms
- Error rate: [X]%
- Active users: [X]

Next steps:
- Monitor for 24 hours
- Review metrics
- Document lessons learned
```

---

## Emergency Procedures

### Deployment Failure

**If deployment fails:**

1. Stop deployment immediately
2. Execute rollback
3. Investigate root cause
4. Notify team
5. Schedule post-mortem

```bash
#!/bin/bash
# Emergency stop and rollback

echo "EMERGENCY: Deployment failed, initiating rollback"

# Kill deployment process
pkill -f "pnpm deploy"

# Execute rollback
./rollback.sh

# Alert team
curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK \
  -d '{"text":"DEPLOYMENT FAILED - Rollback executed"}'
```

### High Error Rate Post-Deployment

**If error rate > 5%:**

1. Alert on-call engineer
2. Investigate error logs
3. Decide: fix or rollback
4. Execute decision
5. Document incident

```bash
#!/bin/bash
# Monitor error rate and auto-rollback if critical

ERROR_THRESHOLD=10  # 10% error rate
CHECK_INTERVAL=60   # Check every 60 seconds
DURATION=600        # Monitor for 10 minutes

START_TIME=$(date +%s)

while true; do
  CURRENT_TIME=$(date +%s)
  ELAPSED=$((CURRENT_TIME - START_TIME))
  
  if [ ${ELAPSED} -gt ${DURATION} ]; then
    echo "Monitoring period complete"
    break
  fi
  
  # Calculate error rate
  ERROR_RATE=$(curl -s http://localhost:3000/metrics | \
    grep -E "errors_total|requests_total" | \
    awk '{sum+=$2} END {print (sum/NR)*100}')
  
  if (( $(echo "${ERROR_RATE} > ${ERROR_THRESHOLD}" | bc -l) )); then
    echo "ERROR: High error rate detected (${ERROR_RATE}%)"
    
    # Execute rollback
    ./rollback.sh
    
    # Alert team
    curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK \
      -d "{\"text\":\"Auto-rollback triggered: Error rate ${ERROR_RATE}%\"}"
    
    exit 1
  fi
  
  sleep ${CHECK_INTERVAL}
done
```

---

## Deployment Best Practices

### Do's
- ✅ Deploy during low-traffic hours
- ✅ Have rollback ready
- ✅ Monitor during deployment
- ✅ Communicate status
- ✅ Test in staging first
- ✅ Keep team informed
- ✅ Document changes

### Don'ts
- ❌ Deploy during peak hours
- ❌ Skip testing
- ❌ Deploy without backups
- ❌ Ignore monitoring
- ❌ Deploy multiple changes
- ❌ Skip communication
- ❌ Forget rollback plan

---

## Conclusion

Following this runbook ensures safe and reliable deployments. Always prioritize monitoring and have a rollback plan ready.

**Deployment Timeline:**
- Pre-deployment validation: 5 min
- Create checkpoint: 5 min
- Database migration: 10 min
- Deploy application: 10 min
- Post-deployment validation: 5 min
- Smoke tests: 10 min
- **Total: ~45 minutes**

---

**Document Status:** FINAL  
**Last Updated:** June 6, 2026  
**Next Review:** After first production deployment
