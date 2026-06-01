# Database Access Pattern

## Overview

The codebase uses an **async getDb() pattern** for database access. This document standardizes how all services and repositories should access the database.

## Current Pattern

### ✅ CORRECT: Using getDb() function

```typescript
import { getDb } from './db';

export async function getUserById(userId: string) {
  const db = await getDb();
  if (!db) {
    throw new Error('Database not available');
  }
  
  return db.select().from(users).where(eq(users.id, userId));
}
```

**Characteristics:**
- ✅ Async function call
- ✅ Null check for database availability
- ✅ Error handling
- ✅ Proper type inference

### ❌ INCORRECT: Importing db object

```typescript
// DO NOT DO THIS
import { db } from './db';  // ❌ db is not exported

export async function getUserById(userId: string) {
  return db.select().from(users).where(eq(users.id, userId));  // ❌ Wrong pattern
}
```

**Problems:**
- ❌ db object is not exported from db.ts
- ❌ No error handling
- ❌ No null check
- ❌ Synchronous assumption

## Service Pattern

### Repository Pattern

All database access should be through repositories:

```typescript
// server/repositories/user.repository.ts
import { getDb } from '../db';
import { users } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';

export interface IUserRepository {
  findById(id: string): Promise<User | undefined>;
  findByOpenId(openId: string): Promise<User | undefined>;
  create(data: InsertUser): Promise<User>;
  update(id: string, data: Partial<User>): Promise<User>;
}

export class UserRepository implements IUserRepository {
  async findById(id: string) {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    return db.select().from(users).where(eq(users.id, id)).then(rows => rows[0]);
  }

  async findByOpenId(openId: string) {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    return db.select().from(users).where(eq(users.openId, openId)).then(rows => rows[0]);
  }

  async create(data: InsertUser) {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const result = await db.insert(users).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<User>) {
    const db = await getDb();
    if (!db) throw new Error('Database not available');
    
    const result = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return result[0];
  }
}
```

### Service Pattern

Services use repositories:

```typescript
// server/services/user.service.ts
import { UserRepository } from '../repositories/user.repository';
import type { EnhancedContext } from '../_core/context-enhanced';

const userRepository = new UserRepository();

export async function getUserProfile(ctx: EnhancedContext, userId: string) {
  if (!ctx.user) {
    throw new Error('Authentication required');
  }

  const user = await userRepository.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  return user;
}
```

### tRPC Router Pattern

Routers use services:

```typescript
// server/routers/user.router.ts
import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import { getUserProfile } from '../services/user.service';

export const userRouter = router({
  getProfile: protectedProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ ctx, input }) => {
      return getUserProfile(ctx, input.userId);
    }),
});
```

## Error Handling

### Database Unavailable

```typescript
const db = await getDb();
if (!db) {
  // Database is not available
  // This can happen during:
  // - Local development without DATABASE_URL
  // - Connection pool exhaustion
  // - Database server down
  
  throw new Error('Database not available');
}
```

### Query Errors

```typescript
try {
  const result = await db.select().from(users).where(eq(users.id, userId));
  return result[0];
} catch (error) {
  console.error('Failed to fetch user:', error);
  throw new Error('Failed to fetch user');
}
```

## Connection Management

### Lazy Initialization

- Database connection is created on first `getDb()` call
- Connection pool is reused for subsequent calls
- No need to manage connections manually

### Graceful Shutdown

```typescript
// Called on application shutdown
import { closeDb } from './db';

process.on('SIGTERM', async () => {
  await closeDb();
  process.exit(0);
});
```

## Testing

### Mock Pattern

```typescript
// In tests
jest.mock('../db', () => ({
  getDb: jest.fn().mockResolvedValue({
    select: jest.fn().mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockResolvedValue([{ id: '1', name: 'Test' }]),
      }),
    }),
  }),
}));
```

### Integration Testing

```typescript
// Use real database for integration tests
const db = await getDb();
if (!db) {
  throw new Error('Test database not available');
}

// Run tests against real database
```

## Migration from Old Pattern

### Old Code (DO NOT USE)

```typescript
import { db } from '../db';  // ❌ WRONG

export async function getUser(id: string) {
  return db.select().from(users).where(eq(users.id, id));  // ❌ WRONG
}
```

### New Code (CORRECT)

```typescript
import { getDb } from '../db';  // ✅ CORRECT

export async function getUser(id: string) {
  const db = await getDb();  // ✅ CORRECT
  if (!db) throw new Error('Database not available');  // ✅ CORRECT
  
  return db.select().from(users).where(eq(users.id, id));
}
```

## Summary

| Aspect | Pattern |
|--------|---------|
| Import | `import { getDb } from './db'` |
| Usage | `const db = await getDb()` |
| Null Check | `if (!db) throw new Error(...)` |
| Organization | Repository → Service → Router |
| Error Handling | Try/catch with meaningful messages |
| Testing | Mock getDb() or use real database |

## References

- `server/db.ts` - Database initialization
- `server/repositories/` - Repository implementations
- `server/services/` - Service implementations
- `server/routers/` - tRPC router implementations
