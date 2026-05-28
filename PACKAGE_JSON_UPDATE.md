# Package.json Updates for PostgreSQL Migration

## Remove These Dependencies (MySQL)
```json
{
  "mysql2": "^3.x.x",
  "drizzle-orm/mysql2": "removed"
}
```

## Add These Dependencies (PostgreSQL)
```json
{
  "pg": "^8.11.0",
  "drizzle-orm": "^0.29.0",
  "drizzle-kit": "^0.20.0"
}
```

## Complete Backend Dependencies List

### Core
```json
{
  "express": "^4.18.2",
  "@trpc/server": "^11.0.0",
  "@trpc/client": "^11.0.0",
  "zod": "^3.22.4"
}
```

### Database (PostgreSQL)
```json
{
  "pg": "^8.11.0",
  "drizzle-orm": "^0.29.0",
  "drizzle-kit": "^0.20.0"
}
```

### Authentication & Security
```json
{
  "jsonwebtoken": "^9.1.2",
  "argon2": "^0.31.2",
  "bcryptjs": "^2.4.3",
  "speakeasy": "^2.0.0",
  "qrcode": "^1.5.3",
  "crypto": "builtin"
}
```

### Session & Cache
```json
{
  "redis": "^4.6.0",
  "ioredis": "^5.3.0"
}
```

### Email & SMS
```json
{
  "nodemailer": "^6.9.7",
  "twilio": "^3.96.0"
}
```

### Utilities
```json
{
  "uuid": "^9.0.1",
  "ua-parser-js": "^1.0.37",
  "dotenv": "^16.3.1",
  "cors": "^2.8.5",
  "helmet": "^7.1.0",
  "express-rate-limit": "^7.1.0"
}
```

### Development
```json
{
  "vitest": "^1.0.0",
  "@vitest/ui": "^1.0.0",
  "supertest": "^6.3.3",
  "typescript": "^5.3.0",
  "tsx": "^4.7.0",
  "ts-node": "^10.9.0"
}
```

## Frontend Dependencies (No Changes)
```json
{
  "react": "^19.0.0",
  "react-dom": "^19.0.0",
  "wouter": "^3.7.1",
  "react-hook-form": "^7.48.0",
  "@hookform/resolvers": "^3.3.4",
  "@trpc/client": "^11.0.0",
  "@trpc/react-query": "^11.0.0",
  "@tanstack/react-query": "^5.0.0",
  "sonner": "^1.2.0",
  "lucide-react": "^0.294.0",
  "tailwindcss": "^4.0.0"
}
```

## Installation Commands

### Remove MySQL dependencies
```bash
npm uninstall mysql2 mysql
pnpm remove mysql2 mysql
```

### Install PostgreSQL dependencies
```bash
npm install pg drizzle-orm drizzle-kit
pnpm add pg drizzle-orm drizzle-kit
```

### Install all dependencies (fresh)
```bash
pnpm install
npm install
```

### Update existing dependencies
```bash
pnpm update
npm update
```

## Verification

After updating package.json, verify:

```bash
# Check installed packages
npm list pg drizzle-orm drizzle-kit

# Verify no MySQL packages
npm list mysql2 mysql

# Check TypeScript compilation
pnpm run build

# Run tests
pnpm run test
```
