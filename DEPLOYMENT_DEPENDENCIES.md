# DEPLOYMENT DEPENDENCIES
**Sonesaye Myanmar E-Commerce & Social Platform**

**Document Date:** June 23, 2026  
**Version:** 1.0  
**Status:** PRODUCTION READY

---

## SYSTEM REQUIREMENTS

### Minimum Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| Node.js | 18.x | 22.13.0 |
| npm/pnpm | 8.x | 9.x |
| RAM | 512 MB | 2 GB |
| CPU | 1 vCPU | 2 vCPU |
| Disk | 5 GB | 20 GB |
| OS | Linux/macOS/Windows | Linux (Ubuntu 20.04+) |

### Runtime Dependencies

**Node.js Packages:** 45 production dependencies  
**Total Size:** ~500 MB (with node_modules)  
**Lock File:** pnpm-lock.yaml

---

## DATABASE REQUIREMENTS

### PostgreSQL

**Version:** 12.x or higher (tested on 14.x, 15.x)  
**Connection Type:** TCP/IP with SSL  
**Port:** 5432 (default)  
**Authentication:** Password-based

**Connection String Format:**
```
postgresql://username:password@hostname:5432/database_name?sslmode=require
```

**Required Permissions:**
- CREATE TABLE
- CREATE INDEX
- CREATE FOREIGN KEY
- INSERT, SELECT, UPDATE, DELETE

**Database Size:** ~100 MB (initial)  
**Connection Pool:** 20 connections (configurable)

### Database Tables (19 total)

**Core:**
- users
- sessions
- oauth_accounts

**Social:**
- posts, post_likes, post_comments
- stories, reels
- groups, group_members, group_posts

**Marketplace:**
- products, product_reviews, product_images

**Payments:**
- wallet_accounts, wallet_transactions

**Business:**
- business_metrics, seller_analytics

**Search:**
- search_index

### Initial Setup

```bash
# Generate migrations
npm run db:push

# Apply migrations
npx drizzle-kit migrate
```

---

## ENVIRONMENT VARIABLES

### Required Variables (12 total)

```bash
# Server Configuration
NODE_ENV=production
PORT=3000

# Database
DATABASE_URL=postgresql://user:password@host:5432/sonesaye

# Manus OAuth
VITE_APP_ID=app_xxxxxxxxxxxxx
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://login.manus.im

# Session & Security
JWT_SECRET=your-very-long-secret-key-minimum-32-characters

# Owner Information
OWNER_OPEN_ID=user_xxxxxxxxxxxxx
OWNER_NAME=Sonesaye

# Manus APIs
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=key_xxxxxxxxxxxxx
VITE_FRONTEND_FORGE_API_KEY=key_xxxxxxxxxxxxx
VITE_FRONTEND_FORGE_API_URL=https://api.manus.im

# Analytics
VITE_ANALYTICS_ENDPOINT=https://analytics.manus.im
VITE_ANALYTICS_WEBSITE_ID=site_xxxxxxxxxxxxx
```

### Optional Variables

```bash
# Redis (for caching/sessions)
REDIS_URL=redis://localhost:6379

# AWS S3 (for file storage)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...

# Logging
LOG_LEVEL=info

# Feature Flags
ENABLE_CHAT=true
ENABLE_WALLET=true
ENABLE_BUSINESS_SUITE=true
```

---

## PRODUCTION DEPENDENCIES

### Core Framework (3)
```json
{
  "express": "^4.21.2",
  "@trpc/server": "^11.17.0",
  "@trpc/client": "^11.17.0"
}
```

### Database (2)
```json
{
  "drizzle-orm": "^0.45.2",
  "pg": "^8.11.3"
}
```

### Frontend (5)
```json
{
  "react": "^19.2.1",
  "react-dom": "^19.2.1",
  "react-hook-form": "^7.64.0",
  "@tanstack/react-query": "^5.90.2",
  "wouter": "^3.3.5"
}
```

### Real-time (2)
```json
{
  "socket.io": "^4.8.3",
  "socket.io-client": "^4.8.3"
}
```

### Authentication (2)
```json
{
  "jose": "6.1.0",
  "cookie": "^1.0.2"
}
```

### Styling (27)
```json
{
  "tailwindcss": "^4.1.3",
  "@radix-ui/react-*": "^1.x.x",  // 25 packages
  "lucide-react": "^0.453.0"
}
```

### Security (2)
```json
{
  "helmet": "^8.2.0",
  "express-rate-limit": "^8.5.2"
}
```

### Utilities (4)
```json
{
  "zod": "^4.1.12",
  "superjson": "^1.13.3",
  "axios": "^1.17.0",
  "nanoid": "^5.1.5"
}
```

---

## BUILD DEPENDENCIES

### Build Tools (3)
```json
{
  "vite": "^5.4.0",
  "esbuild": "^0.24.0",
  "tsx": "^4.19.0"
}
```

### TypeScript (1)
```json
{
  "typescript": "^5.9.3"
}
```

### Testing (3)
```json
{
  "vitest": "^1.6.0",
  "@testing-library/react": "^16.3.2",
  "@testing-library/jest-dom": "^6.9.1"
}
```

### Code Quality (2)
```json
{
  "prettier": "^3.3.3",
  "eslint": "^9.x.x"
}
```

### Database Tools (1)
```json
{
  "drizzle-kit": "^0.26.0"
}
```

---

## INSTALLATION INSTRUCTIONS

### Step 1: Install Node.js

**Ubuntu/Debian:**
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**macOS:**
```bash
brew install node@22
```

**Windows:**
Download from https://nodejs.org/

### Step 2: Install pnpm

```bash
npm install -g pnpm@9
```

### Step 3: Clone Repository

```bash
git clone <repository-url>
cd myanmarecommerce-social
```

### Step 4: Install Dependencies

```bash
pnpm install
```

### Step 5: Setup Environment

```bash
# Create .env file
cp .env.example .env

# Edit .env with your values
nano .env
```

### Step 6: Setup Database

```bash
# Generate migrations
pnpm run db:push

# Apply migrations
npx drizzle-kit migrate
```

### Step 7: Build Application

```bash
pnpm run build
```

### Step 8: Start Application

```bash
# Development
pnpm run dev

# Production
pnpm start
```

---

## DOCKER DEPLOYMENT

### Dockerfile

```dockerfile
FROM node:22-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build application
RUN pnpm run build

# Expose port
EXPOSE 3000

# Start application
CMD ["pnpm", "start"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://user:password@postgres:5432/sonesaye
      - VITE_APP_ID=${VITE_APP_ID}
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - postgres

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=sonesaye
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

### Build & Run

```bash
# Build image
docker build -t sonesaye:latest .

# Run container
docker run -p 3000:3000 --env-file .env sonesaye:latest

# Or use Docker Compose
docker-compose up -d
```

---

## KUBERNETES DEPLOYMENT

### Deployment Manifest

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sonesaye-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: sonesaye
  template:
    metadata:
      labels:
        app: sonesaye
    spec:
      containers:
      - name: app
        image: sonesaye:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: sonesaye-secrets
              key: database-url
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
```

### Service Manifest

```yaml
apiVersion: v1
kind: Service
metadata:
  name: sonesaye-service
spec:
  type: LoadBalancer
  selector:
    app: sonesaye
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
```

---

## DIGITALOCEAN APP PLATFORM

### app.yaml Configuration

```yaml
name: sonesaye
services:
- name: web
  github:
    repo: your-username/myanmarecommerce-social
    branch: main
  build_command: pnpm run build
  run_command: pnpm start
  http_port: 3000
  envs:
  - key: NODE_ENV
    value: production
  - key: DATABASE_URL
    scope: RUN_AND_BUILD_TIME
    value: ${db.connection_string}

databases:
- name: db
  engine: PG
  version: "15"
```

### Deploy Steps

```bash
# Install doctl
brew install doctl

# Authenticate
doctl auth init

# Create app
doctl apps create --spec app.yaml

# View logs
doctl apps logs <app-id>
```

---

## AWS ELASTIC BEANSTALK

### .ebextensions/node.config

```yaml
option_settings:
  aws:elasticbeanstalk:container:nodejs:
    NodeVersion: 22.13.0
  aws:elasticbeanstalk:application:environment:
    NODE_ENV: production
```

### Deploy Steps

```bash
# Install EB CLI
pip install awsebcli

# Initialize
eb init -p node.js-22 sonesaye

# Create environment
eb create sonesaye-env

# Deploy
eb deploy

# View logs
eb logs
```

---

## HEROKU DEPLOYMENT

### Procfile

```
web: npm start
release: npm run db:push
```

### Deploy Steps

```bash
# Install Heroku CLI
brew install heroku

# Login
heroku login

# Create app
heroku create sonesaye

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set DATABASE_URL=postgresql://...
heroku config:set VITE_APP_ID=...

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

---

## VERCEL DEPLOYMENT

### vercel.json

```json
{
  "buildCommand": "pnpm run build",
  "outputDirectory": ".",
  "env": {
    "NODE_ENV": "production"
  }
}
```

### Deploy Steps

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in dashboard
```

---

## MONITORING & MAINTENANCE

### Health Check Endpoint

```bash
curl http://localhost:3000/health
```

### Database Backup

```bash
# Backup
pg_dump -h localhost -U user sonesaye > backup.sql

# Restore
psql -h localhost -U user sonesaye < backup.sql
```

### Log Rotation

```bash
# Configure logrotate
sudo vi /etc/logrotate.d/sonesaye

# Content:
/var/log/sonesaye/*.log {
  daily
  rotate 7
  compress
  delaycompress
  notifempty
  create 0640 www-data www-data
}
```

### Performance Monitoring

```bash
# CPU & Memory
top

# Disk usage
df -h

# Network
netstat -an | grep ESTABLISHED | wc -l
```

---

## TROUBLESHOOTING

### Database Connection Issues

**Error:** `Error: There was an error establishing an SSL connection`

**Solution:**
```bash
# Update DATABASE_URL with SSL mode
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require

# Or disable SSL (dev only)
DATABASE_URL=postgresql://user:pass@host/db?sslmode=disable
```

### Build Failures

**Error:** `Cannot find module 'pg'`

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### Memory Issues

**Error:** `JavaScript heap out of memory`

**Solution:**
```bash
# Increase Node.js memory limit
NODE_OPTIONS=--max-old-space-size=2048 npm start
```

### Port Already in Use

**Error:** `Error: listen EADDRINUSE: address already in use :::3000`

**Solution:**
```bash
# Find process using port
lsof -i :3000

# Kill process
kill -9 <PID>

# Or use different port
PORT=3001 npm start
```

---

## DEPLOYMENT CHECKLIST

### Pre-Deployment
- [ ] All environment variables configured
- [ ] Database created and migrations applied
- [ ] SSL certificate obtained
- [ ] Backup strategy implemented
- [ ] Monitoring configured
- [ ] Security audit completed

### Deployment
- [ ] Code built successfully
- [ ] Dependencies installed
- [ ] Application started
- [ ] Health check passing
- [ ] Logs monitored
- [ ] Performance baseline recorded

### Post-Deployment
- [ ] Site accessibility verified
- [ ] OAuth login tested
- [ ] Database connectivity verified
- [ ] API endpoints tested
- [ ] Performance metrics collected
- [ ] Error monitoring active
- [ ] Backup verified

---

## SUPPORT & RESOURCES

### Documentation
- Project README: `README.md`
- Architecture: `PROJECT_STRUCTURE_REPORT.md`
- API Docs: `server/routers/` (tRPC procedures)
- Database Schema: `drizzle/schema*.ts`

### External Resources
- Node.js: https://nodejs.org/
- PostgreSQL: https://www.postgresql.org/
- Drizzle ORM: https://orm.drizzle.team/
- tRPC: https://trpc.io/
- React: https://react.dev/

### Support Channels
- GitHub Issues: Report bugs
- Email: support@sonesaye.com
- Telegram: @sonesaye_support

---

**Document Status:** ✅ COMPLETE  
**Last Updated:** June 23, 2026  
**Version:** 1.0  
**Deployment Ready:** YES
