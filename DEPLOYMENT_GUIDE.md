# Production Deployment Guide

## Environment Configuration

### Development Environment

**File**: `.env.development`

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/myanmarecommerce_dev
REDIS_URL=redis://localhost:6379/0

# Authentication
JWT_SECRET=dev-secret-key-change-in-production
OAUTH_SERVER_URL=https://api.manus.im/dev
VITE_OAUTH_PORTAL_URL=https://dev.manus.im

# API Keys
VITE_APP_ID=dev-app-id
BUILT_IN_FORGE_API_KEY=dev-forge-key
VITE_FRONTEND_FORGE_API_KEY=dev-frontend-key

# URLs
VITE_FRONTEND_URL=http://localhost:3000
VITE_API_URL=http://localhost:3001

# Services
SOCKET_IO_URL=http://localhost:3001
REDIS_ADAPTER_URL=redis://localhost:6379/1

# Logging
LOG_LEVEL=debug
LOG_FORMAT=json

# Features
ENABLE_ANALYTICS=false
ENABLE_MONITORING=false
```

### Staging Environment

**File**: `.env.staging`

```bash
# Database
DATABASE_URL=postgresql://user:password@staging-db:5432/myanmarecommerce_staging
REDIS_URL=redis://staging-redis:6379/0

# Authentication
JWT_SECRET=${STAGING_JWT_SECRET}
OAUTH_SERVER_URL=https://api.manus.im/staging
VITE_OAUTH_PORTAL_URL=https://staging.manus.im

# API Keys
VITE_APP_ID=${STAGING_APP_ID}
BUILT_IN_FORGE_API_KEY=${STAGING_FORGE_KEY}
VITE_FRONTEND_FORGE_API_KEY=${STAGING_FRONTEND_KEY}

# URLs
VITE_FRONTEND_URL=https://staging.myansocial.com
VITE_API_URL=https://api-staging.myansocial.com

# Services
SOCKET_IO_URL=https://api-staging.myansocial.com
REDIS_ADAPTER_URL=redis://staging-redis:6379/1

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Features
ENABLE_ANALYTICS=true
ENABLE_MONITORING=true
ENABLE_RATE_LIMITING=true
```

### Production Environment

**File**: `.env.production` (Never commit to git)

```bash
# Database
DATABASE_URL=${PROD_DATABASE_URL}
REDIS_URL=${PROD_REDIS_URL}

# Authentication
JWT_SECRET=${PROD_JWT_SECRET}
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im

# API Keys
VITE_APP_ID=${PROD_APP_ID}
BUILT_IN_FORGE_API_KEY=${PROD_FORGE_KEY}
VITE_FRONTEND_FORGE_API_KEY=${PROD_FRONTEND_KEY}

# URLs
VITE_FRONTEND_URL=https://myansocial.com
VITE_API_URL=https://api.myansocial.com

# Services
SOCKET_IO_URL=https://api.myansocial.com
REDIS_ADAPTER_URL=redis://${PROD_REDIS_HOST}:6379/1

# Logging
LOG_LEVEL=warn
LOG_FORMAT=json

# Features
ENABLE_ANALYTICS=true
ENABLE_MONITORING=true
ENABLE_RATE_LIMITING=true
ENABLE_CACHING=true

# Security
CORS_ORIGIN=https://myansocial.com
SECURE_COOKIES=true
HTTPS_ONLY=true
```

---

## Docker Setup

### Production Dockerfile (Backend)

```dockerfile
# Multi-stage build for optimization
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --frozen-lockfile

# Build application
COPY . .
RUN pnpm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Install only production dependencies
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --prod --frozen-lockfile

# Copy built application from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/drizzle ./drizzle

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Run application
EXPOSE 3001
CMD ["node", "dist/server/_core/index.js"]
```

### Production Dockerfile (Frontend)

```dockerfile
# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Production stage - nginx
FROM nginx:alpine

# Copy nginx config
COPY nginx.conf /etc/nginx/nginx.conf
COPY default.conf /etc/nginx/conf.d/default.conf

# Copy built frontend
COPY --from=builder /app/dist /usr/share/nginx/html

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:80/health || exit 1

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Docker Compose (Production)

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: myanmarecommerce_prod
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: .
      dockerfile: Dockerfile
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/myanmarecommerce_prod
      REDIS_URL: redis://:${REDIS_PASSWORD}@redis:6379/0
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    ports:
      - "3001:3001"
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    environment:
      VITE_API_URL: https://api.myansocial.com
      VITE_SOCKET_URL: https://api.myansocial.com
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

---

## Security Checklist

### Application Security

- [ ] Enable HTTPS/TLS for all connections
- [ ] Set secure cookie flags (HttpOnly, Secure, SameSite)
- [ ] Implement CORS properly (whitelist origins)
- [ ] Add security headers (CSP, X-Frame-Options, X-Content-Type-Options)
- [ ] Implement rate limiting on all endpoints
- [ ] Validate and sanitize all user inputs
- [ ] Use parameterized queries to prevent SQL injection
- [ ] Implement proper authentication and authorization
- [ ] Hash passwords with Argon2
- [ ] Implement CSRF protection
- [ ] Add request signing for API calls
- [ ] Implement API key rotation

### Infrastructure Security

- [ ] Use environment variables for secrets (never commit to git)
- [ ] Enable database encryption at rest
- [ ] Enable database encryption in transit
- [ ] Use private networks for internal services
- [ ] Implement firewall rules
- [ ] Enable VPC security groups
- [ ] Use SSL/TLS certificates
- [ ] Implement DDoS protection
- [ ] Enable WAF (Web Application Firewall)
- [ ] Regular security updates and patches
- [ ] Implement intrusion detection

### Monitoring & Logging

- [ ] Enable application logging
- [ ] Enable database query logging
- [ ] Enable access logs
- [ ] Enable error tracking
- [ ] Setup alerts for security events
- [ ] Monitor for suspicious activity
- [ ] Regular log review

---

## Build Optimization

### Frontend Optimization

```json
{
  "scripts": {
    "build": "vite build --minify terser",
    "build:analyze": "vite build --analyze",
    "build:report": "vite build --report"
  }
}
```

### Bundle Size Targets

| Category | Target |
|----------|--------|
| Main bundle | < 200KB |
| Vendor bundle | < 300KB |
| CSS bundle | < 50KB |
| Total gzipped | < 300KB |

### Optimization Techniques

1. **Code Splitting**: Lazy load routes and components
2. **Tree Shaking**: Remove unused code
3. **Minification**: Minify all assets
4. **Compression**: Enable gzip/brotli
5. **Image Optimization**: Compress and serve WebP
6. **Caching**: Implement aggressive caching
7. **CDN**: Use CDN for static assets

---

## Database Migrations

### Migration Validation

```bash
# Generate migrations
pnpm drizzle-kit generate

# Validate migrations
pnpm drizzle-kit validate

# Run migrations
pnpm drizzle-kit migrate

# Verify schema
pnpm drizzle-kit introspect
```

### Backup Strategy

```bash
# Daily backup
0 2 * * * pg_dump $DATABASE_URL | gzip > /backups/db_$(date +%Y%m%d).sql.gz

# Weekly backup to S3
0 3 * * 0 aws s3 cp /backups/db_$(date +%Y%m%d).sql.gz s3://backups/

# Retention: Keep 30 days locally, 90 days in S3
```

---

## Logging Setup

### Application Logging

```typescript
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname'
    }
  }
});

export default logger;
```

### Log Aggregation

```yaml
# filebeat.yml
filebeat.inputs:
- type: log
  enabled: true
  paths:
    - /var/log/app/*.log

output.elasticsearch:
  hosts: ["elasticsearch:9200"]

processors:
  - add_kubernetes_metadata:
  - add_docker_metadata:
```

---

## Error Monitoring

### Sentry Integration

```typescript
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

// Capture errors
try {
  // code
} catch (error) {
  Sentry.captureException(error);
}
```

### Health Checks

```typescript
app.get('/health', (req, res) => {
  const health = {
    status: 'UP',
    timestamp: new Date(),
    checks: {
      database: await checkDatabase(),
      redis: await checkRedis(),
      disk: await checkDiskSpace(),
      memory: await checkMemory()
    }
  };
  
  res.status(200).json(health);
});
```

---

## Deployment Checklist

### Pre-deployment

- [ ] All tests passing
- [ ] Code review completed
- [ ] Security review completed
- [ ] Performance benchmarks acceptable
- [ ] Database migrations tested
- [ ] Environment variables configured
- [ ] SSL certificates valid
- [ ] Backups created
- [ ] Rollback plan documented

### Deployment

- [ ] Deploy to staging first
- [ ] Run smoke tests
- [ ] Verify all services healthy
- [ ] Check logs for errors
- [ ] Monitor performance metrics
- [ ] Verify user-facing features

### Post-deployment

- [ ] Monitor error rates
- [ ] Monitor performance metrics
- [ ] Check user feedback
- [ ] Verify analytics data
- [ ] Document any issues
- [ ] Plan follow-up improvements

---

## Monitoring Dashboard

### Key Metrics

| Metric | Target | Alert Threshold |
|--------|--------|-----------------|
| Response Time (p95) | < 200ms | > 500ms |
| Error Rate | < 0.1% | > 1% |
| CPU Usage | < 70% | > 85% |
| Memory Usage | < 80% | > 90% |
| Database Connections | < 80% | > 90% |
| Redis Memory | < 80% | > 90% |

---

**Last Updated**: May 2026
**Status**: Production Ready
**Next Phase**: Stories Foundation Implementation
