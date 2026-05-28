# Authentication System Dependencies

## Backend Dependencies

### Core
```json
{
  "express": "^4.18.2",
  "nestjs/common": "^10.0.0",
  "nestjs/core": "^10.0.0",
  "trpc/server": "^11.0.0"
}
```

### Authentication & Security
```json
{
  "jsonwebtoken": "^9.1.2",
  "argon2": "^0.31.2",
  "bcryptjs": "^2.4.3",
  "speakeasy": "^2.0.0",
  "qrcode": "^1.5.3"
}
```

### Database
```json
{
  "drizzle-orm": "^0.29.0",
  "drizzle-kit": "^0.20.0",
  "pg": "^8.11.0",
  "mongodb": "^6.3.0"
}
```

### Validation
```json
{
  "zod": "^3.22.4"
}
```

### Utilities
```json
{
  "uuid": "^9.0.1",
  "ua-parser-js": "^1.0.37",
  "nodemailer": "^6.9.7",
  "twilio": "^3.96.0"
}
```

### Testing
```json
{
  "vitest": "^1.0.0",
  "@vitest/ui": "^1.0.0",
  "supertest": "^6.3.3"
}
```

## Frontend Dependencies

### Core
```json
{
  "react": "^19.0.0",
  "react-dom": "^19.0.0",
  "wouter": "^3.7.1"
}
```

### Forms & Validation
```json
{
  "react-hook-form": "^7.48.0",
  "@hookform/resolvers": "^3.3.4",
  "zod": "^3.22.4"
}
```

### UI Components
```json
{
  "@radix-ui/react-dialog": "^1.1.1",
  "@radix-ui/react-tabs": "^1.0.4",
  "@radix-ui/react-checkbox": "^1.0.4",
  "lucide-react": "^0.294.0"
}
```

### Notifications
```json
{
  "sonner": "^1.2.0"
}
```

### API Client
```json
{
  "@trpc/client": "^11.0.0",
  "@trpc/react-query": "^11.0.0",
  "@tanstack/react-query": "^5.0.0"
}
```

### Styling
```json
{
  "tailwindcss": "^4.0.0",
  "postcss": "^8.4.32",
  "autoprefixer": "^10.4.16"
}
```

## Installation

### Backend
```bash
npm install express @nestjs/common @nestjs/core @trpc/server jsonwebtoken argon2 zod drizzle-orm pg uuid ua-parser-js nodemailer

# Dev dependencies
npm install --save-dev vitest @vitest/ui supertest
```

### Frontend
```bash
npm install react react-dom wouter react-hook-form @hookform/resolvers zod @radix-ui/react-dialog @radix-ui/react-tabs @radix-ui/react-checkbox lucide-react sonner @trpc/client @trpc/react-query @tanstack/react-query tailwindcss postcss autoprefixer
```

## Version Compatibility

| Package | Min Version | Tested Version |
|---------|------------|-----------------|
| Node.js | 18.0.0 | 20.10.0 |
| npm | 8.0.0 | 10.2.0 |
| React | 18.0.0 | 19.0.0 |
| TypeScript | 4.9.0 | 5.3.0 |
| PostgreSQL | 12.0 | 15.0 |
| MongoDB | 4.0 | 7.0 |
| Redis | 6.0 | 7.0 |

## Optional Dependencies

### OAuth
```bash
npm install google-auth-library facebook-sdk
```

### Email
```bash
npm install @sendgrid/mail
```

### SMS
```bash
npm install twilio
```

### 2FA
```bash
npm install speakeasy qrcode
```

### Monitoring
```bash
npm install sentry winston pino
```

## Security Audit

Run security audit:
```bash
npm audit
npm audit fix
npm audit fix --force  # Use with caution
```

## Update Dependencies

```bash
# Check for updates
npm outdated

# Update all
npm update

# Update specific package
npm install package@latest

# Update to major version
npm install package@major
```

## Peer Dependencies

Ensure these are installed:
```bash
npm install react react-dom
npm install tailwindcss postcss autoprefixer
```

## Troubleshooting

### Dependency Conflicts
```bash
# Clear cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Build Errors
```bash
# Rebuild native modules
npm rebuild

# Clear build cache
npm run build -- --reset-cache
```

### Version Issues
```bash
# Check installed versions
npm list [package-name]

# Lock specific version
npm install package@1.2.3 --save-exact
```

---

**Last Updated**: May 28, 2026
