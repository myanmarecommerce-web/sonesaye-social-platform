# Backup & Recovery Guide: Disaster Recovery Strategy

**Document Version:** 1.0  
**Date:** June 6, 2026  
**Author:** Manus AI  
**Status:** PRODUCTION READY

---

## Overview

This guide documents the backup and recovery strategy for the Messenger Infrastructure. Comprehensive backup procedures ensure data protection and rapid recovery in case of data loss or corruption.

---

## Backup Strategy

### Backup Architecture

```
Production Database
    ↓
Daily Full Backup (11 PM UTC)
    ↓
Hourly Incremental Backup (every hour)
    ↓
Backup Storage (AWS S3 / GCS)
    ↓
Backup Verification
    ↓
Backup Retention (30 days)
```

### Backup Types

| Type | Frequency | Retention | Purpose |
|------|-----------|-----------|---------|
| Full Backup | Daily (11 PM UTC) | 30 days | Complete data snapshot |
| Incremental | Hourly | 7 days | Changes since last backup |
| Transaction Log | Every 5 minutes | 7 days | Point-in-time recovery |
| Application State | On deployment | 30 days | Rollback capability |

---

## Database Backup

### Full Backup Procedure

#### Step 1: Pre-Backup Checks

```bash
#!/bin/bash
# Pre-backup validation

echo "Starting pre-backup checks..."

# Check disk space
AVAILABLE_SPACE=$(df /backup | awk 'NR==2 {print $4}')
REQUIRED_SPACE=$(du -s /var/lib/postgresql/data | awk '{print $1}')

if [ "$AVAILABLE_SPACE" -lt "$REQUIRED_SPACE" ]; then
  echo "ERROR: Insufficient disk space for backup"
  exit 1
fi

# Check database connectivity
psql -U postgres -d postgres -c "SELECT 1;" > /dev/null 2>&1
if [ $? -ne 0 ]; then
  echo "ERROR: Cannot connect to database"
  exit 1
fi

# Check backup directory
if [ ! -d "/backup" ]; then
  mkdir -p /backup
fi

echo "Pre-backup checks passed"
```

#### Step 2: Create Full Backup

```bash
#!/bin/bash
# Create full database backup

BACKUP_DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="/backup/full_backup_${BACKUP_DATE}.sql"
BACKUP_COMPRESSED="${BACKUP_FILE}.gz"

echo "Creating full backup: ${BACKUP_FILE}"

# Create backup
pg_dump \
  -U postgres \
  -d myanmarecommerce_social \
  --verbose \
  --no-password \
  --format=plain \
  > "${BACKUP_FILE}"

if [ $? -ne 0 ]; then
  echo "ERROR: Backup failed"
  rm -f "${BACKUP_FILE}"
  exit 1
fi

# Compress backup
gzip "${BACKUP_FILE}"

if [ $? -ne 0 ]; then
  echo "ERROR: Compression failed"
  rm -f "${BACKUP_FILE}"
  exit 1
fi

echo "Backup created: ${BACKUP_COMPRESSED}"
echo "Backup size: $(du -h ${BACKUP_COMPRESSED} | awk '{print $1}')"
```

#### Step 3: Verify Backup

```bash
#!/bin/bash
# Verify backup integrity

BACKUP_FILE=$1

echo "Verifying backup: ${BACKUP_FILE}"

# Check file exists
if [ ! -f "${BACKUP_FILE}" ]; then
  echo "ERROR: Backup file not found"
  exit 1
fi

# Check file size
SIZE=$(stat -f%z "${BACKUP_FILE}" 2>/dev/null || stat -c%s "${BACKUP_FILE}")
if [ "$SIZE" -lt 1000000 ]; then
  echo "ERROR: Backup file too small (${SIZE} bytes)"
  exit 1
fi

# Test restore to temporary database
echo "Testing restore..."

# Create temporary database
psql -U postgres -c "CREATE DATABASE test_restore;" > /dev/null 2>&1

# Restore backup
gunzip -c "${BACKUP_FILE}" | psql -U postgres -d test_restore > /dev/null 2>&1

if [ $? -ne 0 ]; then
  echo "ERROR: Restore test failed"
  psql -U postgres -c "DROP DATABASE test_restore;" > /dev/null 2>&1
  exit 1
fi

# Verify data
RECORD_COUNT=$(psql -U postgres -d test_restore -t -c "SELECT COUNT(*) FROM messages;")
if [ "$RECORD_COUNT" -lt 1000 ]; then
  echo "ERROR: Restored database has insufficient data"
  psql -U postgres -c "DROP DATABASE test_restore;" > /dev/null 2>&1
  exit 1
fi

# Cleanup
psql -U postgres -c "DROP DATABASE test_restore;" > /dev/null 2>&1

echo "Backup verification passed"
```

#### Step 4: Upload to Cloud Storage

```bash
#!/bin/bash
# Upload backup to cloud storage

BACKUP_FILE=$1
BACKUP_NAME=$(basename "${BACKUP_FILE}")

echo "Uploading backup to S3: ${BACKUP_NAME}"

# Upload to AWS S3
aws s3 cp "${BACKUP_FILE}" \
  "s3://myanmarecommerce-backups/database/${BACKUP_NAME}" \
  --storage-class GLACIER \
  --metadata "backup-date=$(date +%Y-%m-%d),verified=true"

if [ $? -ne 0 ]; then
  echo "ERROR: S3 upload failed"
  exit 1
fi

# Verify upload
aws s3 ls "s3://myanmarecommerce-backups/database/${BACKUP_NAME}"

echo "Backup uploaded successfully"
```

### Incremental Backup Procedure

```bash
#!/bin/bash
# Create incremental backup using WAL archiving

# Enable WAL archiving in PostgreSQL
# postgresql.conf:
# wal_level = replica
# archive_mode = on
# archive_command = 'test ! -f /backup/wal/%f && cp %p /backup/wal/%f'

# Create WAL backup label
psql -U postgres -d myanmarecommerce_social -c "SELECT pg_start_backup('incremental_backup');"

# Copy data files
cp -r /var/lib/postgresql/data /backup/data_$(date +%Y%m%d_%H%M%S)

# End backup
psql -U postgres -d myanmarecommerce_social -c "SELECT pg_stop_backup();"

echo "Incremental backup completed"
```

### Transaction Log Backup

```bash
#!/bin/bash
# Backup transaction logs for point-in-time recovery

# Transaction logs are automatically archived by PostgreSQL
# Location: /backup/wal/

# Verify WAL archiving
ls -lh /backup/wal/ | tail -20

# Upload WAL files to S3
aws s3 sync /backup/wal/ s3://myanmarecommerce-backups/wal/ \
  --delete \
  --storage-class GLACIER

echo "Transaction log backup completed"
```

---

## Backup Verification

### Automated Verification

```bash
#!/bin/bash
# Automated daily backup verification

BACKUP_DIR="/backup"
BACKUP_DATE=$(date +%Y%m%d)
BACKUP_FILE="${BACKUP_DIR}/full_backup_${BACKUP_DATE}*.sql.gz"

echo "Starting backup verification for ${BACKUP_DATE}"

# Find latest backup
LATEST_BACKUP=$(ls -t ${BACKUP_FILE} | head -1)

if [ -z "${LATEST_BACKUP}" ]; then
  echo "ERROR: No backup found for ${BACKUP_DATE}"
  exit 1
fi

# Verify backup
./verify_backup.sh "${LATEST_BACKUP}"

if [ $? -ne 0 ]; then
  echo "ERROR: Backup verification failed"
  # Send alert
  curl -X POST https://hooks.slack.com/services/YOUR/WEBHOOK \
    -d '{"text":"Backup verification failed for '${BACKUP_DATE}'"}'
  exit 1
fi

echo "Backup verification passed"
```

### Verification Checklist

- [ ] Backup file exists
- [ ] Backup file size > 1GB
- [ ] Backup file is readable
- [ ] Restore test passes
- [ ] Restored data is valid
- [ ] Data count matches expected
- [ ] Cloud upload successful
- [ ] Checksum verification passes

---

## Recovery Procedures

### Point-in-Time Recovery (PITR)

#### Step 1: Prepare Recovery Environment

```bash
#!/bin/bash
# Prepare for point-in-time recovery

RECOVERY_DATE="2026-06-06 10:30:00"
BACKUP_FILE="/backup/full_backup_20260606_230000.sql.gz"

echo "Preparing PITR to ${RECOVERY_DATE}"

# Stop application
systemctl stop myanmarecommerce-social

# Create backup of current database
pg_dump -U postgres -d myanmarecommerce_social | gzip > /backup/pre_recovery_backup.sql.gz

echo "Recovery environment prepared"
```

#### Step 2: Restore Full Backup

```bash
#!/bin/bash
# Restore full backup

BACKUP_FILE=$1

echo "Restoring full backup from ${BACKUP_FILE}"

# Drop current database
psql -U postgres -c "DROP DATABASE IF EXISTS myanmarecommerce_social;"

# Create new database
psql -U postgres -c "CREATE DATABASE myanmarecommerce_social;"

# Restore backup
gunzip -c "${BACKUP_FILE}" | psql -U postgres -d myanmarecommerce_social

if [ $? -ne 0 ]; then
  echo "ERROR: Restore failed"
  exit 1
fi

echo "Full backup restored"
```

#### Step 3: Restore Transaction Logs

```bash
#!/bin/bash
# Restore transaction logs to specific point in time

RECOVERY_TARGET_TIME="2026-06-06 10:30:00"
WAL_DIR="/backup/wal"

echo "Restoring transaction logs to ${RECOVERY_TARGET_TIME}"

# Create recovery.conf
cat > /var/lib/postgresql/recovery.conf << EOF
restore_command = 'cp ${WAL_DIR}/%f %p'
recovery_target_time = '${RECOVERY_TARGET_TIME}'
recovery_target_timeline = 'latest'
EOF

# Start PostgreSQL (will replay WAL files)
systemctl start postgresql

# Wait for recovery to complete
sleep 30

# Verify recovery
psql -U postgres -c "SELECT NOW();"

echo "Transaction log recovery completed"
```

#### Step 4: Verify Recovery

```bash
#!/bin/bash
# Verify recovered database

echo "Verifying recovered database"

# Check database connectivity
psql -U postgres -d myanmarecommerce_social -c "SELECT COUNT(*) FROM messages;" > /dev/null 2>&1
if [ $? -ne 0 ]; then
  echo "ERROR: Database verification failed"
  exit 1
fi

# Check data integrity
RECORD_COUNT=$(psql -U postgres -d myanmarecommerce_social -t -c "SELECT COUNT(*) FROM messages;")
echo "Recovered messages: ${RECORD_COUNT}"

# Check recent messages
psql -U postgres -d myanmarecommerce_social -c "SELECT created_at, content FROM messages ORDER BY created_at DESC LIMIT 5;"

echo "Database verification passed"
```

#### Step 5: Resume Application

```bash
#!/bin/bash
# Resume application after recovery

echo "Resuming application"

# Start application
systemctl start myanmarecommerce-social

# Verify application is running
sleep 5
curl http://localhost:3000/health

if [ $? -eq 0 ]; then
  echo "Application resumed successfully"
else
  echo "ERROR: Application failed to start"
  exit 1
fi
```

### Full Recovery Procedure

```bash
#!/bin/bash
# Complete recovery procedure

BACKUP_FILE=$1

echo "Starting full recovery from ${BACKUP_FILE}"

# 1. Prepare environment
./prepare_recovery.sh

# 2. Restore full backup
./restore_full_backup.sh "${BACKUP_FILE}"

# 3. Verify recovery
./verify_recovery.sh

# 4. Resume application
./resume_application.sh

echo "Full recovery completed"
```

---

## Backup Retention Policy

### Retention Schedule

| Backup Type | Retention Period | Storage Class |
|------------|-----------------|----------------|
| Daily Full | 30 days | Standard (7 days), Glacier (23 days) |
| Hourly Incremental | 7 days | Standard |
| Transaction Logs | 7 days | Standard |
| Weekly Archive | 1 year | Glacier |
| Monthly Archive | 7 years | Deep Archive |

### Automated Cleanup

```bash
#!/bin/bash
# Automated backup cleanup

BACKUP_DIR="/backup"
RETENTION_DAYS=30

echo "Cleaning up old backups"

# Delete local backups older than retention period
find "${BACKUP_DIR}" -name "full_backup_*.sql.gz" -mtime +${RETENTION_DAYS} -delete

# Delete S3 backups older than retention period
aws s3 rm s3://myanmarecommerce-backups/database/ \
  --recursive \
  --exclude "*" \
  --include "full_backup_*" \
  --older-than-days ${RETENTION_DAYS}

echo "Backup cleanup completed"
```

---

## Disaster Recovery Plan

### RTO & RPO Targets

| Scenario | RTO | RPO |
|----------|-----|-----|
| Single message loss | 1 hour | 5 minutes |
| Conversation corruption | 4 hours | 1 hour |
| Database failure | 2 hours | 5 minutes |
| Complete data loss | 24 hours | 1 hour |

### Recovery Procedures by Scenario

#### Scenario 1: Single Message Loss

**RTO:** 1 hour  
**RPO:** 5 minutes

```bash
# 1. Identify lost message
SELECT * FROM messages WHERE id = 'message-123';

# 2. Check transaction logs for message
SELECT * FROM pg_stat_statements WHERE query LIKE '%message-123%';

# 3. Restore from backup (if needed)
# Or use application-level recovery

# 4. Verify message restored
SELECT * FROM messages WHERE id = 'message-123';
```

#### Scenario 2: Conversation Corruption

**RTO:** 4 hours  
**RPO:** 1 hour

```bash
# 1. Identify corrupted conversation
SELECT * FROM conversations WHERE id = 'conv-456';

# 2. Perform point-in-time recovery to 1 hour ago
# See PITR procedure above

# 3. Verify conversation data
SELECT * FROM messages WHERE conversation_id = 'conv-456';

# 4. Sync with other replicas
```

#### Scenario 3: Database Failure

**RTO:** 2 hours  
**RPO:** 5 minutes

```bash
# 1. Verify database is down
psql -U postgres -c "SELECT 1;" # Should fail

# 2. Perform full recovery
./full_recovery.sh /backup/full_backup_latest.sql.gz

# 3. Verify data integrity
./verify_recovery.sh

# 4. Resume application
./resume_application.sh
```

#### Scenario 4: Complete Data Loss

**RTO:** 24 hours  
**RPO:** 1 hour

```bash
# 1. Provision new database server
# 2. Restore from S3 backup
aws s3 cp s3://myanmarecommerce-backups/database/full_backup_latest.sql.gz /backup/

# 3. Perform full recovery
./full_recovery.sh /backup/full_backup_latest.sql.gz

# 4. Restore application state
./restore_app_state.sh

# 5. Verify all systems
./verify_recovery.sh

# 6. Resume application
./resume_application.sh
```

---

## Backup Monitoring

### Backup Health Checks

```bash
#!/bin/bash
# Monitor backup health

echo "Backup Health Report"
echo "===================="

# Check latest backup
LATEST_BACKUP=$(ls -t /backup/full_backup_*.sql.gz | head -1)
BACKUP_AGE=$(($(date +%s) - $(stat -c %Y "${LATEST_BACKUP}")))
BACKUP_AGE_HOURS=$((BACKUP_AGE / 3600))

echo "Latest backup: ${LATEST_BACKUP}"
echo "Age: ${BACKUP_AGE_HOURS} hours"

if [ ${BACKUP_AGE_HOURS} -gt 24 ]; then
  echo "WARNING: Backup is older than 24 hours"
fi

# Check backup size
BACKUP_SIZE=$(du -h "${LATEST_BACKUP}" | awk '{print $1}')
echo "Size: ${BACKUP_SIZE}"

# Check S3 backup
echo ""
echo "S3 Backup Status:"
aws s3 ls s3://myanmarecommerce-backups/database/ --recursive | tail -5

# Check backup verification status
VERIFY_LOG="/var/log/backup_verify.log"
if [ -f "${VERIFY_LOG}" ]; then
  echo ""
  echo "Latest verification:"
  tail -5 "${VERIFY_LOG}"
fi
```

### Backup Alerts

| Alert | Condition | Action |
|-------|-----------|--------|
| Backup failed | No backup in 24h | Page on-call |
| Backup too small | Size < 1GB | Investigate |
| Verification failed | Restore test fails | Investigate |
| S3 upload failed | Upload not completed | Retry |

---

## Backup Best Practices

### Do's
- ✅ Test backups regularly
- ✅ Verify backup integrity
- ✅ Store backups in multiple locations
- ✅ Encrypt backups at rest
- ✅ Document recovery procedures
- ✅ Practice disaster recovery
- ✅ Monitor backup completion

### Don'ts
- ❌ Skip backup verification
- ❌ Store backups on same server
- ❌ Ignore backup failures
- ❌ Forget to test recovery
- ❌ Keep backups unencrypted
- ❌ Skip backup monitoring
- ❌ Ignore retention policies

---

## Backup Checklist

### Daily
- [ ] Backup completed successfully
- [ ] Backup size is reasonable
- [ ] Backup uploaded to S3
- [ ] Backup verification passed

### Weekly
- [ ] Review backup logs
- [ ] Verify S3 backups
- [ ] Test restore procedure
- [ ] Check backup retention

### Monthly
- [ ] Full disaster recovery test
- [ ] Review RTO/RPO targets
- [ ] Update recovery procedures
- [ ] Review backup costs

---

## Conclusion

Comprehensive backup and recovery procedures are essential for protecting data and ensuring business continuity. By implementing the strategies outlined in this guide, you can recover from data loss incidents quickly and minimize impact to users.

**Key Backup Metrics:**
- Daily full backups
- Hourly incremental backups
- 5-minute transaction log backups
- 30-day retention
- 2-hour RTO for database failure
- 5-minute RPO

---

**Document Status:** FINAL  
**Last Updated:** June 6, 2026  
**Next Review:** After first production incident
