# Production Shutdown Guide: Graceful Shutdown Procedures

**Document Version:** 1.0  
**Date:** June 6, 2026  
**Author:** Manus AI  
**Status:** PRODUCTION READY

---

## Overview

This guide documents the graceful shutdown procedures for the Messenger Infrastructure in production. Proper shutdown ensures data consistency, prevents message loss, and completes in-flight operations safely.

---

## Shutdown Architecture

### Shutdown Flow

```
Signal Reception (SIGTERM/SIGINT)
    ↓
Stop Accepting New Connections (HTTP server)
    ↓
Grace Period for Clients (5 seconds)
    ↓
Disconnect Remaining Clients
    ↓
Close Socket.IO Server
    ↓
Close HTTP Server
    ↓
Close Database Connections
    ↓
Process Exit (status 0)
```

### Timeout Mechanism

| Phase | Timeout | Action |
|-------|---------|--------|
| Client grace period | 5s | Disconnect remaining clients |
| Total shutdown | 30s | Force exit (status 1) |
| Database close | 10s | Force close connections |

---

## Shutdown Signals

### SIGTERM (Graceful Shutdown)

**Trigger:** Kubernetes pod termination, systemd stop, deployment update

```bash
# Send SIGTERM signal
kill -SIGTERM <pid>

# Or using systemd
systemctl stop myanmarecommerce-social

# Or using Docker
docker stop <container_id>
```

**Behavior:**
1. Stop accepting new connections
2. Wait for existing connections to close (5s)
3. Force disconnect remaining clients
4. Close servers
5. Exit with status 0

**Expected Duration:** 5-10 seconds

### SIGINT (Interrupt)

**Trigger:** Ctrl+C in terminal, manual interrupt

```bash
# Send SIGINT signal
kill -SIGINT <pid>

# Or press Ctrl+C in terminal
Ctrl+C
```

**Behavior:** Same as SIGTERM

**Expected Duration:** 5-10 seconds

---

## Shutdown Sequence

### Phase 1: Signal Reception

```typescript
process.on('SIGTERM', async () => {
  console.log('[Server] Received SIGTERM, starting graceful shutdown...');
  // Continue to Phase 2
});
```

**Logging:**
```
[2026-06-06T10:30:45.123Z] [Server] Received SIGTERM, starting graceful shutdown...
```

### Phase 2: Stop Accepting Connections

```typescript
// Stop accepting new connections
server.close(() => {
  console.log('[Server] HTTP server closed');
});
```

**Effect:**
- New connection attempts are rejected
- Existing connections continue to work
- New Socket.IO connections are rejected

**Logging:**
```
[2026-06-06T10:30:45.234Z] [Server] HTTP server closed
```

### Phase 3: Grace Period (5 seconds)

```typescript
// Give clients 5 seconds to gracefully disconnect
const shutdownTimeout = setTimeout(() => {
  console.log('[Socket.IO] Forcefully closing remaining connections');
  socketServer.disconnectSockets();
}, 5000);
```

**During Grace Period:**
- Clients can complete in-flight operations
- Message sends complete
- Read receipts are processed
- Typing indicators are cleared
- Connections close naturally

**Logging:**
```
[2026-06-06T10:30:45.345Z] [Socket.IO] Waiting for clients to disconnect (5s timeout)
```

### Phase 4: Force Disconnect

```typescript
// After 5 seconds, force disconnect remaining clients
socketServer.disconnectSockets();
```

**Effect:**
- All remaining Socket.IO connections closed
- Clients receive disconnect event
- Clients should reconnect to another instance

**Logging:**
```
[2026-06-06T10:30:50.456Z] [Socket.IO] Forcefully closing remaining connections
```

### Phase 5: Close Socket.IO Server

```typescript
socketServer.close(() => {
  console.log('[Socket.IO] Server closed');
  process.exit(0);
});
```

**Effect:**
- Socket.IO server stops accepting connections
- All resources released
- Namespace handlers cleaned up

**Logging:**
```
[2026-06-06T10:30:50.567Z] [Socket.IO] Server closed
```

### Phase 6: Close HTTP Server

```typescript
// HTTP server already closed in Phase 2
// Just confirm closure
```

**Logging:**
```
[2026-06-06T10:30:50.678Z] [Server] All servers closed
```

### Phase 7: Process Exit

```typescript
process.exit(0); // Success
// or
process.exit(1); // Timeout/Error
```

**Exit Codes:**
- `0` - Graceful shutdown completed
- `1` - Forced shutdown (timeout exceeded)

---

## In-Flight Operation Handling

### Message Operations

**Before Shutdown:**
```typescript
// Message send operation
const message = await db.insert(messages).values({...}).returning();
await broadcastMessageCreated(io, conversationId, message);
```

**During Shutdown:**
- Message is saved to database ✅
- Message is broadcasted to clients ✅
- Operation completes before disconnect

**After Shutdown:**
- Clients reconnect to new instance
- Message is already in database
- No message loss

### Read Receipt Operations

**Before Shutdown:**
```typescript
// Mark message as read
await db.insert(messageReads).values({...});
await broadcastReadReceipt(io, conversationId, messageId);
```

**During Shutdown:**
- Read receipt is saved to database ✅
- Read receipt is broadcasted ✅
- Operation completes before disconnect

**After Shutdown:**
- Clients reconnect
- Read status is already updated
- No data loss

### Typing Indicators

**Before Shutdown:**
```typescript
// Send typing indicator
socket.emit('typing:started', { conversationId });
```

**During Shutdown:**
- Typing indicator expires naturally (300ms)
- No persistence needed
- Clients see typing stopped

**After Shutdown:**
- Clients reconnect
- Typing status cleared
- No stale indicators

---

## Deployment Scenarios

### Kubernetes Pod Termination

**Scenario:** Rolling update, scale down, node drain

```yaml
# Kubernetes deployment
spec:
  terminationGracePeriodSeconds: 30
  containers:
  - name: app
    lifecycle:
      preStop:
        exec:
          command: ["/bin/sh", "-c", "sleep 5"]
```

**Shutdown Sequence:**
1. Pod receives SIGTERM (30s timeout)
2. App graceful shutdown starts (5s grace period)
3. Remaining connections forced close
4. Pod terminates
5. Load balancer removes pod
6. Clients reconnect to other pods

**Total Time:** ~10 seconds

### Systemd Service Stop

**Scenario:** Server maintenance, restart

```bash
# Stop service
systemctl stop myanmarecommerce-social

# Or restart
systemctl restart myanmarecommerce-social
```

**Shutdown Sequence:**
1. systemd sends SIGTERM
2. App graceful shutdown starts
3. Servers close
4. Process exits
5. systemd confirms stop
6. Service can be restarted

**Total Time:** ~10 seconds

### Docker Container Stop

**Scenario:** Container orchestration, update

```bash
# Stop container
docker stop <container_id>

# Or with timeout
docker stop --time=30 <container_id>
```

**Shutdown Sequence:**
1. Docker sends SIGTERM
2. App graceful shutdown starts
3. Servers close
4. Container stops
5. Docker confirms stop

**Total Time:** ~10 seconds

### Manual Process Kill

**Scenario:** Emergency shutdown, debugging

```bash
# Kill with SIGTERM (graceful)
kill -SIGTERM <pid>

# Or with SIGKILL (forced)
kill -SIGKILL <pid>
```

**Shutdown Sequence (SIGTERM):**
1. Process receives SIGTERM
2. App graceful shutdown starts
3. Servers close
4. Process exits

**Shutdown Sequence (SIGKILL):**
1. Process terminated immediately
2. No graceful shutdown
3. Connections may be lost

**Note:** Always use SIGTERM first

---

## Monitoring Shutdown

### Log Monitoring

```bash
# Watch logs during shutdown
tail -f /var/log/app.log | grep -E "\[Server\]|\[Socket.IO\]"

# Expected output:
# [2026-06-06T10:30:45.123Z] [Server] Received SIGTERM, starting graceful shutdown...
# [2026-06-06T10:30:45.234Z] [Server] HTTP server closed
# [2026-06-06T10:30:50.456Z] [Socket.IO] Forcefully closing remaining connections
# [2026-06-06T10:30:50.567Z] [Socket.IO] Server closed
# [2026-06-06T10:30:50.678Z] [Server] All servers closed
```

### Metrics Monitoring

```bash
# Monitor connected clients
curl http://localhost:3000/metrics | grep socket_io_clients

# Monitor active connections
netstat -an | grep ESTABLISHED | wc -l

# Monitor process state
ps aux | grep myanmarecommerce-social
```

### Health Check

```bash
# Before shutdown
curl http://localhost:3000/health
# Response: 200 OK

# During shutdown (5s grace period)
curl http://localhost:3000/health
# Response: 503 Service Unavailable (server closing)

# After shutdown
curl http://localhost:3000/health
# Response: Connection refused
```

---

## Troubleshooting Shutdown

### Shutdown Hanging

**Problem:** Server not shutting down after 30 seconds

**Causes:**
- Long-running database queries
- Stuck client connections
- Deadlocked operations

**Solution:**
```bash
# Check for stuck processes
ps aux | grep myanmarecommerce-social

# Force kill if necessary
kill -SIGKILL <pid>

# Check database connections
SELECT * FROM pg_stat_activity WHERE datname = 'your_database';

# Kill stuck connections
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'your_database';
```

### Incomplete Message Save

**Problem:** Message lost during shutdown

**Prevention:**
- All message saves complete before disconnect
- Database transactions are atomic
- Replication ensures durability

**Recovery:**
```sql
-- Check for incomplete messages
SELECT * FROM messages WHERE created_at > NOW() - INTERVAL '1 minute' ORDER BY created_at DESC;

-- Check message reads
SELECT * FROM message_reads WHERE read_at > NOW() - INTERVAL '1 minute' ORDER BY read_at DESC;
```

### Client Reconnection Issues

**Problem:** Clients cannot reconnect after shutdown

**Causes:**
- Load balancer not updated
- DNS cache stale
- Client connection pool exhausted

**Solution:**
```bash
# Clear DNS cache
systemctl restart systemd-resolved

# Restart load balancer
systemctl restart nginx

# Monitor client reconnections
tail -f /var/log/app.log | grep "User.*connected"
```

---

## Best Practices

### Do's
- ✅ Always use SIGTERM for graceful shutdown
- ✅ Monitor logs during shutdown
- ✅ Wait for shutdown to complete
- ✅ Verify all clients reconnected
- ✅ Check database consistency
- ✅ Use termination grace period
- ✅ Test shutdown procedures

### Don'ts
- ❌ Use SIGKILL for normal shutdown
- ❌ Shutdown during peak hours
- ❌ Ignore shutdown logs
- ❌ Force kill without waiting
- ❌ Skip health checks
- ❌ Shutdown without backup
- ❌ Deploy without testing

---

## Shutdown Checklist

### Before Shutdown

- [ ] Notify users of maintenance window
- [ ] Backup database
- [ ] Verify load balancer configuration
- [ ] Monitor active connections
- [ ] Check for long-running operations

### During Shutdown

- [ ] Send SIGTERM signal
- [ ] Monitor shutdown logs
- [ ] Verify servers closing
- [ ] Wait for process exit
- [ ] Confirm no errors

### After Shutdown

- [ ] Verify process stopped
- [ ] Check database consistency
- [ ] Monitor client reconnections
- [ ] Verify functionality
- [ ] Check error logs

---

## Emergency Procedures

### Emergency Shutdown (< 5 seconds)

```bash
# Force immediate shutdown
kill -SIGKILL <pid>

# Or use Docker
docker kill <container_id>

# Or use Kubernetes
kubectl delete pod <pod_name>
```

**Consequences:**
- In-flight operations may be lost
- Clients may see stale data
- Database may need recovery
- Use only in emergencies

### Shutdown Verification

```bash
# Verify process stopped
ps aux | grep myanmarecommerce-social
# Should return no results

# Verify port released
netstat -an | grep 3000
# Should return no results

# Verify database connections closed
SELECT * FROM pg_stat_activity WHERE datname = 'your_database';
# Should show no app connections
```

---

## Monitoring and Alerting

### Key Metrics

| Metric | Alert Threshold | Action |
|--------|-----------------|--------|
| Shutdown time | > 30s | Investigate stuck connections |
| Client disconnect time | > 5s | Check network latency |
| Database close time | > 10s | Check for stuck queries |
| Exit code | != 0 | Investigate forced shutdown |

### Alert Configuration

```yaml
# Prometheus alert
- alert: ServerShutdownTimeout
  expr: shutdown_duration_seconds > 30
  for: 1m
  annotations:
    summary: "Server shutdown taking too long"
    action: "Check logs and investigate"

- alert: ForcedShutdown
  expr: process_exit_code != 0
  for: 1m
  annotations:
    summary: "Server forced shutdown detected"
    action: "Review shutdown logs and database consistency"
```

---

## Documentation and Runbooks

### Runbook: Graceful Restart

```bash
#!/bin/bash
# Graceful restart procedure

echo "Starting graceful restart..."

# Send SIGTERM
kill -SIGTERM $(pgrep -f myanmarecommerce-social)

# Wait for shutdown
sleep 10

# Verify stopped
if pgrep -f myanmarecommerce-social > /dev/null; then
  echo "ERROR: Process still running, forcing kill"
  kill -SIGKILL $(pgrep -f myanmarecommerce-social)
fi

# Restart service
systemctl start myanmarecommerce-social

# Verify running
sleep 5
if pgrep -f myanmarecommerce-social > /dev/null; then
  echo "SUCCESS: Service restarted"
else
  echo "ERROR: Service failed to start"
  exit 1
fi
```

### Runbook: Emergency Shutdown

```bash
#!/bin/bash
# Emergency shutdown procedure

echo "Starting emergency shutdown..."

# Force kill
kill -SIGKILL $(pgrep -f myanmarecommerce-social)

# Wait for process to stop
sleep 2

# Verify stopped
if pgrep -f myanmarecommerce-social > /dev/null; then
  echo "ERROR: Process still running"
  exit 1
fi

# Check database consistency
psql -U postgres -d your_database -c "SELECT COUNT(*) FROM messages;"

echo "SUCCESS: Emergency shutdown complete"
```

---

## Conclusion

Proper graceful shutdown procedures are essential for maintaining data consistency and preventing message loss in production. By following the procedures outlined in this guide, you can safely shutdown and restart the Messenger Infrastructure with minimal impact to users.

**Key Points:**
- Always use SIGTERM for graceful shutdown
- Allow 5-30 seconds for shutdown to complete
- Monitor logs during shutdown
- Verify all clients reconnected
- Test procedures regularly

---

**Document Status:** FINAL  
**Last Updated:** June 6, 2026  
**Next Review:** After first production deployment
