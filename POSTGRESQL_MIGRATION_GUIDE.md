# PostgreSQL Migration Guide - Myanmarecommerce Social

## Overview

This guide provides step-by-step instructions to migrate from MySQL to PostgreSQL and set up the complete authentication system for the Myanmarecommerce Social platform.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation Steps](#installation-steps)
3. [Database Setup](#database-setup)
4. [Running Migrations](#running-migrations)
5. [Seeding Database](#seeding-database)
6. [Starting Services](#starting-services)
7. [Verification](#verification)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements

- **Node.js**: v22.13.0 or higher
- **PostgreSQL**: v16 or higher
- **Redis**: v7 or higher
- **npm/pnpm**: Latest version
- **Docker**: (Optional, for containerized setup)
- **Git**: For version control

### Install Required Tools

#### macOS
```bash
# Using Homebrew
brew install node postgresql redis
brew services start postgresql
brew services start redis
```

#### Ubuntu/Debian
```bash
# Update package manager
sudo apt-get update

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib

# Install Redis
sudo apt-get install -y redis-server

# Start services
sudo systemctl start postgresql
sudo systemctl start redis-server
```

#### Windows
```bash
# Using Chocolatey
choco install nodejs postgresql redis

# Or download installers from:
# - Node.js: https://nodejs.org/
# - PostgreSQL: https://www.postgresql.org/download/windows/
# - Redis: https://github.com/microsoftarchive/redis/releases
```

---

## Installation Steps

### Step 1: Clone and Setup Project

```bash
# Clone repository
git clone <repository-url>
cd myanmarecommerce-social

# Install pnpm globally
npm install -g pnpm

# Install dependencies
pnpm install

# Install PostgreSQL driver
pnpm add pg
pnpm add -D @types/pg
```

### Step 2: Configure Environment Variables

```bash
# Copy environment template
cp .env.postgresql .env.local

# Edit .env.local with your settings
nano .env.local
# or
code .env.local
```

**Required Environment Variables:**

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social

# Server
NODE_ENV=development
PORT=3000
HOST=0.0.0.0

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-long-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-characters-long-here
JWT_EXPIRY=900
JWT_REFRESH_EXPIRY=604800

# OAuth (Optional)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
FACEBOOK_APP_ID=your-facebook-app-id
FACEBOOK_APP_SECRET=your-facebook-app-secret

# Redis
REDIS_URL=redis://localhost:6379

# Frontend
VITE_APP_TITLE=Myanmarecommerce Social
VITE_FRONTEND_URL=http://localhost:5173
```

### Step 3: Verify PostgreSQL Installation

```bash
# Check PostgreSQL version
psql --version

# Connect to PostgreSQL
psql -U postgres

# In PostgreSQL shell
\l  # List databases
\du # List users
\q  # Quit
```

---

## Database Setup

### Option A: Using Docker Compose (Recommended)

```bash
# Start all services (PostgreSQL, Redis, Backend, Frontend)
docker-compose up -d

# Check services status
docker-compose ps

# View logs
docker-compose logs -f postgres
docker-compose logs -f redis
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop services
docker-compose down

# Remove volumes (WARNING: deletes data)
docker-compose down -v
```

### Option B: Manual PostgreSQL Setup

```bash
# Connect as postgres user
psql -U postgres

# Create database
CREATE DATABASE myanmarecommerce_social
  ENCODING 'UTF8'
  LC_COLLATE 'en_US.UTF-8'
  LC_CTYPE 'en_US.UTF-8';

# Create user
CREATE USER myanmarecommerce WITH PASSWORD 'secure_password';

# Grant privileges
GRANT ALL PRIVILEGES ON DATABASE myanmarecommerce_social TO myanmarecommerce;

# Connect to new database
\c myanmarecommerce_social

# Grant schema privileges
GRANT ALL ON SCHEMA public TO myanmarecommerce;

# Verify connection
\dt  # List tables (should be empty)
\q   # Quit
```

### Option C: Using Connection String

```bash
# Set DATABASE_URL
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social"

# Or in .env file
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social
```

---

## Running Migrations

### Step 1: Apply Initial Schema

```bash
# Run migration SQL file
psql -U postgres -d myanmarecommerce_social -f drizzle/migrations/0001_initial_schema.sql

# Or using connection string
psql "$DATABASE_URL" -f drizzle/migrations/0001_initial_schema.sql

# Verify tables created
psql "$DATABASE_URL" -c "\dt"
```

### Step 2: Generate Drizzle Migrations (if schema changes)

```bash
# Generate new migrations from schema.ts changes
pnpm drizzle-kit generate

# Review generated SQL
cat drizzle/migrations/*.sql

# Push migrations to database
pnpm drizzle-kit push
```

### Step 3: Verify Schema

```bash
# Connect to database
psql "$DATABASE_URL"

# List all tables
\dt

# List specific table structure
\d users
\d sessions
\d devices
\d login_history
\d otps
\d auth_providers

# Check indexes
\di

# Check enums
\dT

# Quit
\q
```

---

## Seeding Database

### Create Seed Script

```bash
# Create seed file
cat > server/seed.ts << 'EOF'
import { getDb } from './db';
import { users } from '../drizzle/schema';
import crypto from 'crypto';

async function seed() {
  const db = await getDb();
  if (!db) {
    console.error('Database connection failed');
    process.exit(1);
  }

  try {
    // Insert test user
    await db.insert(users).values({
      id: crypto.randomUUID(),
      email: 'test@example.com',
      phone: '+95912345678',
      username: 'testuser',
      displayName: 'Test User',
      passwordHash: 'hashed_password_here',
      passwordSalt: 'salt_here',
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
      isBanned: false,
      role: 'user',
      isVerified: false,
      twoFactorEnabled: false,
      language: 'en',
      timezone: 'UTC',
      notificationsEnabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('✅ Database seeded successfully');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();
EOF
```

### Run Seed Script

```bash
# Using tsx
pnpm tsx server/seed.ts

# Or using ts-node
pnpm ts-node server/seed.ts

# Or using npm script (add to package.json)
pnpm seed
```

---

## Starting Services

### Option 1: Using Docker Compose (All Services)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Option 2: Manual Setup (Individual Services)

#### Terminal 1: Start PostgreSQL

```bash
# macOS
brew services start postgresql

# Ubuntu
sudo systemctl start postgresql

# Windows (if installed as service)
# Already running, or start from Services app
```

#### Terminal 2: Start Redis

```bash
# macOS
brew services start redis

# Ubuntu
sudo systemctl start redis-server

# Windows (if installed as service)
# Already running, or start from Services app

# Or run directly
redis-server
```

#### Terminal 3: Start Backend

```bash
# Navigate to project root
cd /path/to/myanmarecommerce-social

# Install dependencies
pnpm install

# Start development server
pnpm run dev

# Expected output:
# [2026-05-28T02:30:00.000Z] Server running on http://localhost:3000/
# [2026-05-28T02:30:00.000Z] [Database] PostgreSQL connection established
```

#### Terminal 4: Start Frontend

```bash
# Navigate to project root
cd /path/to/myanmarecommerce-social

# Start Vite dev server
pnpm run dev --prefix client

# Expected output:
# VITE v5.0.0  ready in 1234 ms
# ➜  Local:   http://localhost:5173/
# ➜  press h to show help
```

---

## Verification

### Check Services Status

```bash
# Check PostgreSQL
psql -U postgres -c "SELECT 1"

# Check Redis
redis-cli ping
# Expected: PONG

# Check Backend API
curl http://localhost:3000/api/health
# Expected: 200 OK

# Check Frontend
curl http://localhost:5173/
# Expected: HTML response
```

### Test Authentication Endpoints

```bash
# Register new user
curl -X POST http://localhost:3000/api/trpc/auth.register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "SecurePassword123!",
    "username": "newuser",
    "displayName": "New User"
  }'

# Login
curl -X POST http://localhost:3000/api/trpc/auth.login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "SecurePassword123!"
  }'

# Get current user
curl -X GET http://localhost:3000/api/trpc/auth.me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Database Verification

```bash
# Connect to database
psql "$DATABASE_URL"

# Check users table
SELECT id, email, username, created_at FROM users;

# Check sessions
SELECT id, user_id, is_active, created_at FROM sessions;

# Check devices
SELECT id, user_id, device_name, device_type FROM devices;

# Check login history
SELECT id, user_id, status, method, created_at FROM login_history;

# Exit
\q
```

---

## Complete Command Reference

### Quick Start (All-in-One)

```bash
# 1. Setup
git clone <repo>
cd myanmarecommerce-social
pnpm install
cp .env.postgresql .env.local

# 2. Database
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social"
psql "$DATABASE_URL" -f drizzle/migrations/0001_initial_schema.sql

# 3. Start services
# Terminal 1
docker-compose up -d postgres redis

# Terminal 2
pnpm run dev

# Terminal 3
pnpm run dev --prefix client

# 4. Verify
curl http://localhost:3000/api/health
curl http://localhost:5173/
```

### Development Commands

```bash
# Install dependencies
pnpm install

# Build project
pnpm run build

# Run tests
pnpm run test

# Run tests with UI
pnpm run test:ui

# Lint code
pnpm run lint

# Format code
pnpm run format

# Generate Drizzle migrations
pnpm drizzle-kit generate

# Push migrations to database
pnpm drizzle-kit push

# Seed database
pnpm tsx server/seed.ts

# Start development server
pnpm run dev

# Start frontend dev server
pnpm run dev --prefix client
```

### Database Commands

```bash
# Connect to database
psql "$DATABASE_URL"

# Backup database
pg_dump "$DATABASE_URL" > backup.sql

# Restore database
psql "$DATABASE_URL" < backup.sql

# Drop database
psql -U postgres -c "DROP DATABASE myanmarecommerce_social;"

# Create database
psql -U postgres -c "CREATE DATABASE myanmarecommerce_social;"
```

### Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Rebuild images
docker-compose build --no-cache

# Remove volumes
docker-compose down -v

# Execute command in container
docker-compose exec postgres psql -U postgres -d myanmarecommerce_social
```

---

## Troubleshooting

### PostgreSQL Connection Issues

**Problem**: `connect ECONNREFUSED 127.0.0.1:5432`

**Solution**:
```bash
# Check if PostgreSQL is running
pg_isready -h localhost -p 5432

# Start PostgreSQL
brew services start postgresql  # macOS
sudo systemctl start postgresql # Ubuntu

# Verify connection string
echo $DATABASE_URL

# Test connection
psql "$DATABASE_URL" -c "SELECT 1"
```

### Redis Connection Issues

**Problem**: `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Solution**:
```bash
# Check if Redis is running
redis-cli ping

# Start Redis
brew services start redis  # macOS
sudo systemctl start redis-server # Ubuntu

# Verify connection
redis-cli -h localhost -p 6379 ping
```

### Database Migration Issues

**Problem**: `relation "users" already exists`

**Solution**:
```bash
# Drop and recreate database
psql -U postgres -c "DROP DATABASE myanmarecommerce_social;"
psql -U postgres -c "CREATE DATABASE myanmarecommerce_social;"

# Re-run migrations
psql "$DATABASE_URL" -f drizzle/migrations/0001_initial_schema.sql
```

### TypeScript Errors

**Problem**: `Cannot find module 'pg'`

**Solution**:
```bash
# Reinstall dependencies
pnpm install

# Clear cache
pnpm store prune

# Rebuild
pnpm run build
```

### Port Already in Use

**Problem**: `Error: listen EADDRINUSE :::3000`

**Solution**:
```bash
# Find process using port
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill process
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows

# Or use different port
PORT=3001 pnpm run dev
```

### Authentication Errors

**Problem**: `JWT verification failed`

**Solution**:
```bash
# Verify JWT_SECRET is set
echo $JWT_SECRET

# Check .env file
cat .env.local | grep JWT

# Regenerate secrets
JWT_SECRET=$(openssl rand -hex 32)
JWT_REFRESH_SECRET=$(openssl rand -hex 32)
```

### Database Permissions

**Problem**: `permission denied for schema public`

**Solution**:
```bash
# Connect as postgres
psql -U postgres -d myanmarecommerce_social

# Grant permissions
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres;

# Exit
\q
```

---

## Performance Optimization

### PostgreSQL Tuning

```bash
# Edit postgresql.conf
sudo nano /etc/postgresql/16/main/postgresql.conf

# Recommended settings for development:
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 4MB
min_wal_size = 1GB
max_wal_size = 4GB

# Restart PostgreSQL
sudo systemctl restart postgresql
```

### Connection Pooling

```bash
# Install pgBouncer
sudo apt-get install pgbouncer

# Configure pgbouncer.ini
sudo nano /etc/pgbouncer/pgbouncer.ini

# Set connection pool
pool_mode = transaction
max_client_conn = 1000
default_pool_size = 25
```

### Query Optimization

```bash
# Enable query logging
psql "$DATABASE_URL" -c "ALTER SYSTEM SET log_min_duration_statement = 1000;"
psql "$DATABASE_URL" -c "SELECT pg_reload_conf();"

# View slow queries
tail -f /var/log/postgresql/postgresql.log
```

---

## Next Steps

1. **Configure OAuth**: Set up Google and Facebook OAuth credentials
2. **Setup Email Service**: Configure SMTP for OTP and password reset
3. **Setup SMS Service**: Configure Twilio for SMS OTP
4. **Enable 2FA**: Implement two-factor authentication
5. **Setup Monitoring**: Configure logging and monitoring
6. **Deploy**: Deploy to production environment

---

## Support & Resources

- **Documentation**: See `README.md`
- **API Documentation**: See `AUTHENTICATION.md`
- **Troubleshooting**: See section above
- **Issues**: Report on GitHub
- **Community**: Join Discord/Slack

---

**Last Updated**: May 28, 2026
**Version**: 1.0.0
**Status**: Production Ready
