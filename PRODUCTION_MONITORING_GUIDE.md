# Production Monitoring Guide: Observability & Metrics

**Document Version:** 1.0  
**Date:** June 6, 2026  
**Author:** Manus AI  
**Status:** PRODUCTION READY

---

## Overview

This guide documents the monitoring and observability strategy for the Messenger Infrastructure in production. Comprehensive monitoring ensures rapid issue detection, performance optimization, and proactive maintenance.

---

## Monitoring Architecture

### Monitoring Stack

```
Application Metrics
    ↓
Prometheus (Time-series DB)
    ↓
Grafana (Visualization)
    ↓
AlertManager (Alerting)
    ↓
PagerDuty/Slack (Notifications)
```

### Monitoring Layers

| Layer | Components | Purpose |
|-------|-----------|---------|
| Application | Logs, Metrics, Traces | Detailed diagnostics |
| Infrastructure | CPU, Memory, Disk, Network | System health |
| Database | Query performance, Connections, Indexes | Data layer health |
| Realtime | Socket.IO connections, Events, Latency | Realtime health |
| Business | Active users, Message rate, Error rate | Business metrics |

---

## Structured Logging

### Log Format

All logs follow JSON format for easy parsing and aggregation:

```json
{
  "timestamp": "2026-06-06T10:30:45.123Z",
  "level": "INFO",
  "service": "myanmarecommerce-social",
  "component": "socket.io",
  "userId": "user-123",
  "conversationId": "conv-456",
  "message": "User connected to conversation",
  "duration": 45,
  "metadata": {
    "socketId": "socket-789",
    "namespace": "/messenger",
    "transport": "websocket"
  }
}
```

### Log Levels

| Level | Usage | Example |
|-------|-------|---------|
| DEBUG | Detailed diagnostics | "Attempting database connection" |
| INFO | Normal operations | "User connected", "Message sent" |
| WARN | Potential issues | "Slow query detected", "Rate limit approaching" |
| ERROR | Recoverable errors | "Failed to send notification", "Retry attempt 2/3" |
| FATAL | Unrecoverable errors | "Database connection lost", "Out of memory" |

### Logging Implementation

```typescript
// Logger service
export class Logger {
  static info(component: string, message: string, metadata?: any) {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      service: 'myanmarecommerce-social',
      component,
      message,
      metadata,
    }));
  }

  static error(component: string, message: string, error?: Error, metadata?: any) {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      service: 'myanmarecommerce-social',
      component,
      message,
      error: {
        name: error?.name,
        message: error?.message,
        stack: error?.stack,
      },
      metadata,
    }));
  }
}

// Usage
Logger.info('socket.io', 'User connected', {
  userId: 'user-123',
  socketId: 'socket-789',
});
```

### Log Aggregation

```bash
# Send logs to centralized system
# Using ELK Stack (Elasticsearch, Logstash, Kibana)

# Or using CloudWatch
aws logs put-log-events \
  --log-group-name /app/myanmarecommerce-social \
  --log-stream-name production \
  --log-events timestamp=$(date +%s000),message="User connected"
```

---

## Application Metrics

### Key Metrics to Track

#### Socket.IO Metrics

| Metric | Type | Purpose |
|--------|------|---------|
| `socket_io_connections_total` | Counter | Total connections established |
| `socket_io_connections_active` | Gauge | Current active connections |
| `socket_io_events_total` | Counter | Total events processed |
| `socket_io_event_duration_ms` | Histogram | Event processing latency |
| `socket_io_disconnections_total` | Counter | Total disconnections |
| `socket_io_errors_total` | Counter | Total errors |

#### Message Metrics

| Metric | Type | Purpose |
|--------|------|---------|
| `messages_sent_total` | Counter | Total messages sent |
| `messages_sent_rate` | Gauge | Messages per second |
| `message_latency_ms` | Histogram | Message delivery latency |
| `message_errors_total` | Counter | Failed messages |
| `message_size_bytes` | Histogram | Message size distribution |

#### Database Metrics

| Metric | Type | Purpose |
|--------|------|---------|
| `db_query_duration_ms` | Histogram | Query execution time |
| `db_query_count_total` | Counter | Total queries executed |
| `db_connections_active` | Gauge | Active connections |
| `db_connections_pool_size` | Gauge | Connection pool size |
| `db_errors_total` | Counter | Database errors |

#### System Metrics

| Metric | Type | Purpose |
|--------|------|---------|
| `process_cpu_usage_percent` | Gauge | CPU usage |
| `process_memory_usage_bytes` | Gauge | Memory usage |
| `process_uptime_seconds` | Gauge | Process uptime |
| `process_errors_total` | Counter | Process errors |

### Metrics Implementation

```typescript
// Prometheus client
import { register, Counter, Gauge, Histogram } from 'prom-client';

// Socket.IO metrics
const socketConnections = new Gauge({
  name: 'socket_io_connections_active',
  help: 'Active Socket.IO connections',
});

const messagesSent = new Counter({
  name: 'messages_sent_total',
  help: 'Total messages sent',
  labelNames: ['type', 'status'],
});

const messageLatency = new Histogram({
  name: 'message_latency_ms',
  help: 'Message delivery latency',
  buckets: [10, 50, 100, 500, 1000, 5000],
});

// Usage
socketConnections.set(io.engine.clientsCount);

messagesSent.inc({ type: 'text', status: 'success' });

const timer = messageLatency.startTimer();
// ... send message
timer();
```

### Metrics Endpoint

```typescript
// Express endpoint for Prometheus scraping
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
```

---

## Error Tracking

### Error Tracking Integration

```typescript
// Sentry integration
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    new Sentry.Integrations.Express({ request: true, serverName: true }),
  ],
});

// Capture errors
try {
  await sendMessage(conversationId, content);
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      component: 'socket.io',
      operation: 'send_message',
    },
    extra: {
      conversationId,
      userId,
    },
  });
}
```

### Error Categories

| Category | Examples | Action |
|----------|----------|--------|
| Authentication | Invalid token, Session expired | Log and reject |
| Authorization | Unauthorized access, Permission denied | Log and reject |
| Validation | Invalid input, Schema mismatch | Log and reject |
| Database | Connection lost, Query timeout | Retry with backoff |
| External API | Timeout, Rate limit, Service unavailable | Retry with backoff |
| System | Out of memory, Disk full | Alert and investigate |

---

## Health Check Endpoints

### Health Check Implementation

```typescript
// Health check endpoint
app.get('/health', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks: {
      database: await checkDatabase(),
      socket_io: checkSocketIO(),
      memory: checkMemory(),
    },
  };

  const allHealthy = Object.values(health.checks).every(c => c.status === 'healthy');
  res.status(allHealthy ? 200 : 503).json(health);
});

async function checkDatabase() {
  try {
    const db = await getDb();
    await db.select().from(conversations).limit(1);
    return { status: 'healthy', latency: 10 };
  } catch (error) {
    return { status: 'unhealthy', error: error.message };
  }
}

function checkSocketIO() {
  const io = getSocketServer();
  return {
    status: io ? 'healthy' : 'unhealthy',
    connections: io?.engine.clientsCount || 0,
  };
}

function checkMemory() {
  const used = process.memoryUsage();
  const heapUsedPercent = (used.heapUsed / used.heapTotal) * 100;
  return {
    status: heapUsedPercent > 90 ? 'unhealthy' : 'healthy',
    heapUsedPercent: Math.round(heapUsedPercent),
  };
}
```

### Health Check Response

```json
{
  "status": "healthy",
  "timestamp": "2026-06-06T10:30:45.123Z",
  "uptime": 3600,
  "checks": {
    "database": {
      "status": "healthy",
      "latency": 10
    },
    "socket_io": {
      "status": "healthy",
      "connections": 1234
    },
    "memory": {
      "status": "healthy",
      "heapUsedPercent": 65
    }
  }
}
```

---

## Socket.IO Metrics

### Connection Metrics

```typescript
// Track Socket.IO connections
io.on('connection', (socket) => {
  socketConnections.inc();

  socket.on('disconnect', () => {
    socketConnections.dec();
  });
});

// Expose metrics
app.get('/metrics/socket-io', (req, res) => {
  res.json({
    connections: io.engine.clientsCount,
    namespaces: {
      messenger: io.of('/messenger').sockets.size,
      presence: io.of('/presence').sockets.size,
      typing: io.of('/typing').sockets.size,
      notifications: io.of('/notifications').sockets.size,
    },
  });
});
```

### Event Metrics

```typescript
// Track Socket.IO events
const eventMetrics = new Map<string, { count: number; errors: number; latency: number[] }>();

socket.on('message:send', async (data) => {
  const timer = messageLatency.startTimer();
  
  try {
    await handleSendMessage(data);
    messagesSent.inc({ status: 'success' });
  } catch (error) {
    messagesSent.inc({ status: 'error' });
    Sentry.captureException(error);
  } finally {
    timer();
  }
});
```

---

## Database Performance Monitoring

### Query Monitoring

```sql
-- Enable query logging
SET log_statement = 'all';
SET log_min_duration_statement = 100; -- Log queries > 100ms

-- Monitor slow queries
SELECT query, calls, total_time, mean_time
FROM pg_stat_statements
WHERE mean_time > 100
ORDER BY mean_time DESC
LIMIT 20;

-- Monitor index usage
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;
```

### Connection Monitoring

```sql
-- Monitor active connections
SELECT datname, usename, count(*) as connections
FROM pg_stat_activity
GROUP BY datname, usename;

-- Monitor connection pool
SELECT count(*) as active_connections
FROM pg_stat_activity
WHERE state = 'active';
```

### Performance Alerts

| Alert | Threshold | Action |
|-------|-----------|--------|
| Slow query | > 1000ms | Investigate index usage |
| Connection pool exhausted | > 90% | Scale connections |
| Query queue | > 100 | Scale database |
| Replication lag | > 10s | Investigate replication |

---

## Alerting Rules

### Critical Alerts

| Alert | Condition | Action |
|-------|-----------|--------|
| Service down | HTTP 503 for 1m | Page on-call engineer |
| Database down | Connection failed for 1m | Page on-call engineer |
| High error rate | > 5% errors for 5m | Page on-call engineer |
| Out of memory | > 95% heap usage | Page on-call engineer |

### Warning Alerts

| Alert | Condition | Action |
|-------|-----------|--------|
| High latency | p95 > 500ms for 5m | Investigate |
| High CPU | > 80% for 10m | Investigate |
| Connection pool | > 80% for 5m | Monitor |
| Slow queries | > 100ms for 10m | Investigate |

### Alert Configuration

```yaml
# Prometheus alerting rules
groups:
- name: application
  rules:
  - alert: HighErrorRate
    expr: rate(errors_total[5m]) > 0.05
    for: 5m
    annotations:
      summary: "High error rate detected"
      description: "Error rate is {{ $value | humanizePercentage }}"

  - alert: HighLatency
    expr: histogram_quantile(0.95, message_latency_ms) > 500
    for: 5m
    annotations:
      summary: "High message latency"
      description: "p95 latency is {{ $value }}ms"

  - alert: DatabaseDown
    expr: up{job="postgres"} == 0
    for: 1m
    annotations:
      summary: "Database is down"
      description: "PostgreSQL is not responding"
```

---

## Dashboards

### Grafana Dashboard Configuration

**Dashboard 1: System Overview**
- CPU usage
- Memory usage
- Disk usage
- Network I/O
- Process uptime

**Dashboard 2: Application Metrics**
- Active connections
- Messages per second
- Message latency (p50, p95, p99)
- Error rate
- Event processing time

**Dashboard 3: Database Performance**
- Query latency
- Query count
- Connection pool usage
- Index usage
- Replication lag

**Dashboard 4: Socket.IO Metrics**
- Active connections by namespace
- Events per second
- Event latency
- Disconnection rate
- Error rate

### Dashboard JSON

```json
{
  "dashboard": {
    "title": "Messenger Infrastructure",
    "panels": [
      {
        "title": "Active Connections",
        "targets": [
          {
            "expr": "socket_io_connections_active"
          }
        ]
      },
      {
        "title": "Messages Per Second",
        "targets": [
          {
            "expr": "rate(messages_sent_total[1m])"
          }
        ]
      },
      {
        "title": "Message Latency (p95)",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, message_latency_ms)"
          }
        ]
      }
    ]
  }
}
```

---

## Monitoring Best Practices

### Do's
- ✅ Monitor all critical paths
- ✅ Set appropriate thresholds
- ✅ Alert on actionable metrics
- ✅ Review alerts regularly
- ✅ Document runbooks
- ✅ Test alert procedures
- ✅ Correlate metrics with logs

### Don'ts
- ❌ Monitor too many metrics
- ❌ Set alerts too sensitive
- ❌ Ignore alert fatigue
- ❌ Skip log analysis
- ❌ Forget to test alerts
- ❌ Monitor without context
- ❌ Ignore correlation analysis

---

## Troubleshooting with Monitoring

### High Error Rate

**Symptoms:** Error rate > 5%

**Investigation:**
```sql
-- Check error types
SELECT error_type, count(*) as count
FROM error_logs
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY error_type
ORDER BY count DESC;

-- Check affected users
SELECT user_id, count(*) as error_count
FROM error_logs
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY user_id
ORDER BY error_count DESC;
```

**Resolution:**
- Check application logs for error details
- Verify database connectivity
- Check external API status
- Review recent deployments

### High Latency

**Symptoms:** p95 latency > 500ms

**Investigation:**
```sql
-- Check slow queries
SELECT query, calls, mean_time
FROM pg_stat_statements
WHERE mean_time > 500
ORDER BY mean_time DESC;

-- Check index usage
SELECT indexname, idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0;
```

**Resolution:**
- Analyze query plans
- Check index usage
- Verify database load
- Review connection pool

### Memory Leak

**Symptoms:** Memory usage continuously increasing

**Investigation:**
```bash
# Check memory usage over time
ps aux | grep myanmarecommerce-social | awk '{print $6}' # RSS in KB

# Check for memory leaks
node --inspect server/_core/index.ts
# Use Chrome DevTools to analyze heap
```

**Resolution:**
- Check for unclosed connections
- Verify cache cleanup
- Review event listeners
- Check for circular references

---

## Monitoring Checklist

### Daily
- [ ] Review error logs
- [ ] Check alert status
- [ ] Verify backup completion
- [ ] Monitor active connections

### Weekly
- [ ] Review performance trends
- [ ] Analyze slow queries
- [ ] Check disk usage
- [ ] Review security logs

### Monthly
- [ ] Capacity planning review
- [ ] Alert threshold review
- [ ] Dashboard update
- [ ] Documentation update

---

## Conclusion

Comprehensive monitoring is essential for maintaining production reliability. By implementing the monitoring strategy outlined in this guide, you can detect and resolve issues proactively before they impact users.

**Key Metrics to Monitor:**
- Active connections
- Message latency
- Error rate
- Database performance
- System resources

---

**Document Status:** FINAL  
**Last Updated:** June 6, 2026  
**Next Review:** After 1 month in production
