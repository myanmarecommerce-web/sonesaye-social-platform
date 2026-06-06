# Rollback Procedures: Deployment Safety

**Document Version:** 1.0  
**Date:** June 6, 2026  
**Author:** Manus AI  
**Status:** PRODUCTION READY

---

## Overview

This guide documents rollback procedures for the Messenger Infrastructure. Rapid rollback capability ensures minimal downtime if a deployment introduces issues.

---

## Rollback Architecture

### Rollback Flow

```
Issue Detected
    ↓
Alert Triggered
    ↓
Decision: Rollback?
    ↓
Execute Rollback
    ↓
Verify Rollback
    ↓
Resume Operations
```

### Rollback Types

| Type | Scope | Time | Risk |
|------|-------|------|------|
| Application Rollback | Code only | 5-10 min | Low |
| Database Rollback | Schema + data | 15-30 min | Medium |
| Full Rollback | Code + database | 30-60 min | Medium |
| Emergency Rollback | Force kill + restore | 10-15 min | High |

---

## Application Rollback

### Pre-Deployment Preparation

#### Create Deployment Checkpoint

```bash
#!/bin/bash
# Create deployment checkpoint before deploying

DEPLOYMENT_ID=$(date +%Y%m%d_%H%M%S)
CHECKPOINT_DIR="/var/deployments/${DEPLOYMENT_ID}"

echo "Creating deployment checkpoint: ${DEPLOYMENT_ID}"

# Create checkpoint directory
mkdir -p "${CHECKPOINT_DIR}"

# Backup current code
cp -r /app/myanmarecommerce-social "${CHECKPOINT_DIR}/code"

# Backup environment variables
cp /app/.env "${CHECKPOINT_DIR}/.env"

# Backup database schema
pg_dump -U postgres -d myanmarecommerce_social --schema-only > "${CHECKPOINT_DIR}/schema.sql"

# Save deployment metadata
cat > "${CHECKPOINT_DIR}/metadata.json" << EOF
{
  "deployment_id": "${DEPLOYMENT_ID}",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "version": "$(git rev-parse HEAD)",
  "branch": "$(git rev-parse --abbrev-ref HEAD)"
}
EOF

echo "Checkpoint created: ${CHECKPOINT_DIR}"
```

#### Store Checkpoint Reference

```bash
# Store checkpoint reference for quick rollback
echo "${DEPLOYMENT_ID}" > /app/current_deployment.txt
```

### Application Rollback Procedure

#### Step 1: Stop Current Deployment

```bash
#!/bin/bash
# Stop current deployment

echo "Stopping current deployment"

# Send SIGTERM for graceful shutdown
systemctl stop myanmarecommerce-social

# Wait for shutdown
sleep 10

# Verify stopped
if systemctl is-active --quiet myanmarecommerce-social; then
  echo "WARNING: Service still running, forcing stop"
  systemctl kill -s SIGKILL myanmarecommerce-social
fi

echo "Current deployment stopped"
```

#### Step 2: Restore Previous Version

```bash
#!/bin/bash
# Restore previous deployment version

DEPLOYMENT_ID=$1
CHECKPOINT_DIR="/var/deployments/${DEPLOYMENT_ID}"

if [ ! -d "${CHECKPOINT_DIR}" ]; then
  echo "ERROR: Checkpoint not found: ${CHECKPOINT_DIR}"
  exit 1
fi

echo "Restoring deployment: ${DEPLOYMENT_ID}"

# Restore code
rm -rf /app/myanmarecommerce-social
cp -r "${CHECKPOINT_DIR}/code" /app/myanmarecommerce-social

# Restore environment variables
cp "${CHECKPOINT_DIR}/.env" /app/.env

# Verify restoration
if [ ! -f "/app/myanmarecommerce-social/package.json" ]; then
  echo "ERROR: Code restoration failed"
  exit 1
fi

echo "Deployment restored"
```

#### Step 3: Restart Application

```bash
#!/bin/bash
# Restart application

echo "Restarting application"

# Start service
systemctl start myanmarecommerce-social

# Wait for startup
sleep 10

# Verify running
if ! systemctl is-active --quiet myanmarecommerce-social; then
  echo "ERROR: Service failed to start"
  exit 1
fi

# Health check
curl http://localhost:3000/health > /dev/null 2>&1
if [ $? -ne 0 ]; then
  echo "ERROR: Health check failed"
  exit 1
fi

echo "Application restarted successfully"
```

#### Step 4: Verify Rollback

```bash
#!/bin/bash
# Verify rollback success

echo "Verifying rollback"

# Check service status
systemctl status myanmarecommerce-social

# Check connectivity
curl http://localhost:3000/health

# Check Socket.IO
curl http://localhost:3000/socket.io/

# Check database
psql -U postgres -d myanmarecommerce_social -c "SELECT COUNT(*) FROM messages;"

# Check logs for errors
tail -50 /var/log/myanmarecommerce-social.log | grep -i error

echo "Rollback verification completed"
```

### Quick Rollback Script

```bash
#!/bin/bash
# Quick application rollback

DEPLOYMENT_ID=$(cat /app/current_deployment.txt)
PREVIOUS_DEPLOYMENT=$(ls -t /var/deployments | head -2 | tail -1)

if [ -z "${PREVIOUS_DEPLOYMENT}" ]; then
  echo "ERROR: No previous deployment found"
  exit 1
fi

echo "Rolling back to: ${PREVIOUS_DEPLOYMENT}"

# 1. Stop current
systemctl stop myanmarecommerce-social
sleep 5

# 2. Restore previous
cp -r /var/deployments/${PREVIOUS_DEPLOYMENT}/code /app/myanmarecommerce-social
cp /var/deployments/${PREVIOUS_DEPLOYMENT}/.env /app/.env

# 3. Restart
systemctl start myanmarecommerce-social
sleep 10

# 4. Verify
curl http://localhost:3000/health

if [ $? -eq 0 ]; then
  echo "Rollback successful"
  echo "${PREVIOUS_DEPLOYMENT}" > /app/current_deployment.txt
else
  echo "Rollback failed"
  exit 1
fi
```

---

## Database Rollback

### Database Schema Rollback

#### Step 1: Identify Schema Changes

```sql
-- Check current schema version
SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 5;

-- Check pending migrations
SELECT * FROM schema_migrations WHERE status = 'pending';
```

#### Step 2: Rollback Migration

```bash
#!/bin/bash
# Rollback database migration

MIGRATION_VERSION=$1

echo "Rolling back migration: ${MIGRATION_VERSION}"

# Using Drizzle
pnpm drizzle-kit drop

# Or using manual SQL
psql -U postgres -d myanmarecommerce_social < /app/migrations/rollback_${MIGRATION_VERSION}.sql

echo "Migration rolled back"
```

#### Step 3: Verify Schema

```sql
-- Verify schema after rollback
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- Check for missing tables
SELECT COUNT(*) FROM messages;
SELECT COUNT(*) FROM conversations;
SELECT COUNT(*) FROM conversation_members;
```

### Database Data Rollback

#### Step 1: Restore from Backup

```bash
#!/bin/bash
# Restore database from backup

BACKUP_FILE=$1

echo "Restoring database from: ${BACKUP_FILE}"

# Create backup of current state
pg_dump -U postgres -d myanmarecommerce_social | gzip > /backup/pre_rollback_$(date +%Y%m%d_%H%M%S).sql.gz

# Drop current database
psql -U postgres -c "DROP DATABASE IF EXISTS myanmarecommerce_social;"

# Create new database
psql -U postgres -c "CREATE DATABASE myanmarecommerce_social;"

# Restore backup
gunzip -c "${BACKUP_FILE}" | psql -U postgres -d myanmarecommerce_social

echo "Database restored"
```

#### Step 2: Verify Data Integrity

```sql
-- Check record counts
SELECT 'messages' as table_name, COUNT(*) as count FROM messages
UNION ALL
SELECT 'conversations', COUNT(*) FROM conversations
UNION ALL
SELECT 'conversation_members', COUNT(*) FROM conversation_members;

-- Check for corruption
SELECT * FROM messages WHERE content IS NULL LIMIT 5;
SELECT * FROM conversations WHERE created_at > NOW() LIMIT 5;
```

### Point-in-Time Rollback

```bash
#!/bin/bash
# Rollback to specific point in time

ROLLBACK_TIME="2026-06-06 10:00:00"

echo "Rolling back database to: ${ROLLBACK_TIME}"

# Create recovery.conf
cat > /var/lib/postgresql/recovery.conf << EOF
restore_command = 'cp /backup/wal/%f %p'
recovery_target_time = '${ROLLBACK_TIME}'
recovery_target_timeline = 'latest'
EOF

# Restart PostgreSQL
systemctl restart postgresql

# Wait for recovery
sleep 30

# Verify recovery
psql -U postgres -d myanmarecommerce_social -c "SELECT NOW();"

echo "Point-in-time rollback completed"
```

---

## Full Rollback

### Complete Rollback Procedure

```bash
#!/bin/bash
# Full rollback (code + database)

DEPLOYMENT_ID=$1
BACKUP_FILE=$2

echo "Starting full rollback"
echo "Deployment: ${DEPLOYMENT_ID}"
echo "Backup: ${BACKUP_FILE}"

# 1. Stop application
echo "Stopping application..."
systemctl stop myanmarecommerce-social
sleep 5

# 2. Restore code
echo "Restoring code..."
rm -rf /app/myanmarecommerce-social
cp -r /var/deployments/${DEPLOYMENT_ID}/code /app/myanmarecommerce-social
cp /var/deployments/${DEPLOYMENT_ID}/.env /app/.env

# 3. Restore database
echo "Restoring database..."
psql -U postgres -c "DROP DATABASE IF EXISTS myanmarecommerce_social;"
psql -U postgres -c "CREATE DATABASE myanmarecommerce_social;"
gunzip -c "${BACKUP_FILE}" | psql -U postgres -d myanmarecommerce_social

# 4. Restart application
echo "Restarting application..."
systemctl start myanmarecommerce-social
sleep 10

# 5. Verify
echo "Verifying rollback..."
curl http://localhost:3000/health
psql -U postgres -d myanmarecommerce_social -c "SELECT COUNT(*) FROM messages;"

echo "Full rollback completed"
```

---

## Emergency Rollback

### Immediate Rollback (No Verification)

```bash
#!/bin/bash
# Emergency rollback - immediate action

echo "EMERGENCY ROLLBACK INITIATED"

# 1. Kill current process
pkill -9 -f "node.*myanmarecommerce-social"

# 2. Restore code from backup
cp -r /backup/code_latest /app/myanmarecommerce-social

# 3. Restore database from backup
psql -U postgres -c "DROP DATABASE myanmarecommerce_social;"
psql -U postgres -c "CREATE DATABASE myanmarecommerce_social;"
gunzip -c /backup/database_latest.sql.gz | psql -U postgres -d myanmarecommerce_social

# 4. Restart
systemctl start myanmarecommerce-social

# 5. Alert team
curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK \
  -d '{"text":"EMERGENCY ROLLBACK EXECUTED - Investigate immediately"}'

echo "Emergency rollback completed"
```

---

## Rollback Decision Tree

### When to Rollback

```
Issue Detected
    ↓
Severity Assessment
    ├─ Critical (P1) → Immediate Rollback
    ├─ High (P2) → Rollback if fix > 30 min
    ├─ Medium (P3) → Evaluate fix vs rollback
    └─ Low (P4) → Fix in place
```

### Critical Issues Requiring Rollback

- [ ] Complete service outage (HTTP 503)
- [ ] Database corruption detected
- [ ] Data loss occurring
- [ ] Security vulnerability exploited
- [ ] All users affected
- [ ] Cannot recover in < 30 minutes

### Issues That Can Be Fixed In-Place

- [ ] Single user affected
- [ ] Specific feature broken
- [ ] Performance degradation
- [ ] Minor UI issues
- [ ] Can fix in < 15 minutes

---

## Rollback Verification

### Post-Rollback Checklist

- [ ] Application is running
- [ ] Health check passes
- [ ] Database is accessible
- [ ] Socket.IO is connected
- [ ] Users can log in
- [ ] Messages can be sent
- [ ] No errors in logs
- [ ] Performance is normal

### Verification Script

```bash
#!/bin/bash
# Comprehensive rollback verification

echo "Post-Rollback Verification"
echo "=========================="

# 1. Application Status
echo ""
echo "1. Application Status"
systemctl status myanmarecommerce-social

# 2. Health Check
echo ""
echo "2. Health Check"
curl -s http://localhost:3000/health | jq .

# 3. Database Check
echo ""
echo "3. Database Check"
psql -U postgres -d myanmarecommerce_social -c "SELECT COUNT(*) as message_count FROM messages;"

# 4. Socket.IO Check
echo ""
echo "4. Socket.IO Check"
curl -s http://localhost:3000/socket.io/ | head -20

# 5. Error Log Check
echo ""
echo "5. Recent Errors"
tail -20 /var/log/myanmarecommerce-social.log | grep -i error

# 6. Performance Check
echo ""
echo "6. Performance Metrics"
curl -s http://localhost:3000/metrics | grep -E "message_latency|socket_io_connections"

echo ""
echo "Verification completed"
```

---

## Rollback Communication

### Rollback Notification Template

```
INCIDENT: Deployment Rollback

Timestamp: 2026-06-06 10:30:00 UTC
Severity: [CRITICAL/HIGH/MEDIUM]
Duration: 15 minutes

Issue: [Brief description]

Action Taken: Rolled back to deployment [ID]

Status:
- Application: ✅ Running
- Database: ✅ Healthy
- Users: ✅ Can access

Next Steps:
1. Investigate root cause
2. Fix issue
3. Test in staging
4. Deploy with monitoring

Impact:
- Users affected: [Number]
- Data loss: None
- Service restoration: Complete

Questions? Contact: [On-call engineer]
```

---

## Rollback Automation

### Automated Rollback Trigger

```bash
#!/bin/bash
# Automated rollback on critical errors

ERROR_THRESHOLD=5
ERROR_WINDOW=300  # 5 minutes

while true; do
  # Count errors in last 5 minutes
  ERROR_COUNT=$(tail -1000 /var/log/myanmarecommerce-social.log | \
    grep -c "ERROR\|FATAL")

  if [ ${ERROR_COUNT} -gt ${ERROR_THRESHOLD} ]; then
    echo "ERROR: High error rate detected (${ERROR_COUNT} errors)"
    
    # Trigger rollback
    ./rollback.sh
    
    # Send alert
    curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK \
      -d '{"text":"Automated rollback triggered due to high error rate"}'
    
    exit 1
  fi

  sleep 60
done
```

---

## Rollback Best Practices

### Do's
- ✅ Test rollback procedures regularly
- ✅ Keep multiple deployment versions
- ✅ Document deployment changes
- ✅ Have clear rollback criteria
- ✅ Automate rollback detection
- ✅ Communicate rollback status
- ✅ Post-mortem after rollback

### Don'ts
- ❌ Delay rollback decision
- ❌ Skip rollback verification
- ❌ Rollback without backups
- ❌ Forget to notify team
- ❌ Ignore root cause
- ❌ Deploy same code again
- ❌ Skip post-mortem

---

## Rollback Checklist

### Pre-Deployment
- [ ] Create deployment checkpoint
- [ ] Backup database
- [ ] Document deployment changes
- [ ] Prepare rollback script
- [ ] Test rollback procedure

### During Deployment
- [ ] Monitor error rate
- [ ] Monitor performance
- [ ] Monitor user reports
- [ ] Keep team informed

### Post-Deployment (24 hours)
- [ ] Monitor for issues
- [ ] Keep rollback ready
- [ ] Document any issues
- [ ] Plan next deployment

### If Rollback Needed
- [ ] Execute rollback script
- [ ] Verify rollback success
- [ ] Notify team and users
- [ ] Investigate root cause
- [ ] Schedule post-mortem

---

## Conclusion

Robust rollback procedures are essential for safe deployments. By implementing the procedures outlined in this guide, you can quickly recover from deployment issues and minimize impact to users.

**Key Rollback Metrics:**
- Application rollback: 5-10 minutes
- Database rollback: 15-30 minutes
- Full rollback: 30-60 minutes
- Emergency rollback: 10-15 minutes

---

**Document Status:** FINAL  
**Last Updated:** June 6, 2026  
**Next Review:** After first production rollback
