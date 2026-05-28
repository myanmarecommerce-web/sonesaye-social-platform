# Quick Command Reference - PostgreSQL Setup

## One-Liner Setup (Copy & Paste)

```bash
# Complete setup in one command
git clone <repo> && cd myanmarecommerce-social && pnpm install && cp .env.postgresql .env.local && export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social" && psql "$DATABASE_URL" -f drizzle/migrations/0001_initial_schema.sql && echo "✅ Setup complete! Run: pnpm run dev"
```

---

## Installation

```bash
# 1. Install dependencies
pnpm install

# 2. Copy environment
cp .env.postgresql .env.local

# 3. Set database URL
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social"
```

---

## Database Setup

### Create Database (First Time)

```bash
# Using psql directly
psql -U postgres << EOF
CREATE DATABASE myanmarecommerce_social
  ENCODING 'UTF8'
  LC_COLLATE 'en_US.UTF-8'
  LC_CTYPE 'en_US.UTF-8';
GRANT ALL PRIVILEGES ON DATABASE myanmarecommerce_social TO postgres;
EOF

# Or using connection string
psql "$DATABASE_URL" -c "SELECT 1"
```

### Apply Migrations

```bash
# Apply initial schema
psql "$DATABASE_URL" -f drizzle/migrations/0001_initial_schema.sql

# Verify tables
psql "$DATABASE_URL" -c "\dt"
```

### Seed Database

```bash
pnpm tsx server/seed.ts
```

---

## Start Services

### Docker Compose (Easiest)

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f
```

### Manual (3 Terminals)

```bash
# Terminal 1: PostgreSQL & Redis
docker-compose up -d postgres redis

# Terminal 2: Backend
pnpm run dev

# Terminal 3: Frontend
pnpm run dev --prefix client
```

---

## Verify Setup

```bash
# Check PostgreSQL
psql -U postgres -c "SELECT 1" && echo "✅ PostgreSQL OK"

# Check Redis
redis-cli ping && echo "✅ Redis OK"

# Check Backend
curl http://localhost:3000/api/health && echo "✅ Backend OK"

# Check Frontend
curl http://localhost:5173/ > /dev/null && echo "✅ Frontend OK"
```

---

## Common Tasks

### View Database

```bash
# Connect to database
psql "$DATABASE_URL"

# List tables
\dt

# View users
SELECT id, email, username FROM users;

# View sessions
SELECT id, user_id, is_active FROM sessions;

# Exit
\q
```

### Backup Database

```bash
# Backup
pg_dump "$DATABASE_URL" > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore
psql "$DATABASE_URL" < backup.sql
```

### Reset Database

```bash
# Drop and recreate
psql -U postgres << EOF
DROP DATABASE IF EXISTS myanmarecommerce_social;
CREATE DATABASE myanmarecommerce_social ENCODING 'UTF8';
EOF

# Re-apply migrations
psql "$DATABASE_URL" -f drizzle/migrations/0001_initial_schema.sql
```

### Run Tests

```bash
# Run all tests
pnpm run test

# Run with UI
pnpm run test:ui

# Run specific test
pnpm run test auth.test.ts

# Watch mode
pnpm run test --watch
```

### Build & Deploy

```bash
# Build TypeScript
pnpm run build

# Build Docker images
docker-compose build

# Push to registry
docker tag myanmarecommerce-social:latest your-registry/myanmarecommerce-social:latest
docker push your-registry/myanmarecommerce-social:latest
```

---

## Troubleshooting

```bash
# Check if PostgreSQL is running
pg_isready -h localhost -p 5432

# Check if Redis is running
redis-cli ping

# Check port usage
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# View PostgreSQL logs
tail -f /var/log/postgresql/postgresql.log

# View application logs
docker-compose logs -f backend

# Clear node_modules and reinstall
rm -rf node_modules pnpm-lock.yaml && pnpm install

# Check environment variables
env | grep DATABASE_URL
env | grep JWT_SECRET
```

---

## Environment Variables

```bash
# Required
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-here

# Optional
GOOGLE_CLIENT_ID=your-google-id
GOOGLE_CLIENT_SECRET=your-google-secret
FACEBOOK_APP_ID=your-facebook-id
FACEBOOK_APP_SECRET=your-facebook-secret

# Server
PORT=3000
NODE_ENV=development
```

---

## Development Workflow

```bash
# 1. Make changes to code
# 2. Changes auto-reload via HMR

# 3. Run tests
pnpm run test

# 4. Check TypeScript
pnpm run build

# 5. Commit changes
git add .
git commit -m "feat: add authentication"

# 6. Push to repository
git push origin main
```

---

## Production Deployment

```bash
# Build production image
docker build -t myanmarecommerce-social:latest .

# Run production container
docker run -d \
  --name myanmarecommerce \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@db:5432/db" \
  -e JWT_SECRET="your-secret" \
  myanmarecommerce-social:latest

# Check logs
docker logs -f myanmarecommerce
```

---

## Useful Links

- PostgreSQL Docs: https://www.postgresql.org/docs/
- Drizzle ORM: https://orm.drizzle.team/
- tRPC: https://trpc.io/
- React: https://react.dev/
- Tailwind CSS: https://tailwindcss.com/

---

**Pro Tips:**

✅ Always backup before major changes
✅ Use environment variables for secrets
✅ Run tests before committing
✅ Keep dependencies updated
✅ Monitor database performance
✅ Use connection pooling in production
✅ Enable query logging for debugging
✅ Set up automated backups

---

**Last Updated**: May 28, 2026
