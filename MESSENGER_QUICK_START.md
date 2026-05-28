# 🚀 Messenger System Quick Start

## 5-Minute Setup

### 1. Install Dependencies

```bash
pnpm install
pnpm add socket.io @socket.io/redis-adapter redis
pnpm add -D @types/socket.io
```

### 2. Database Setup

```bash
# Generate migrations
pnpm drizzle-kit generate

# Apply migrations
pnpm drizzle-kit migrate
```

### 3. Environment Variables

```bash
# .env
DATABASE_URL=postgresql://user:password@localhost:5432/myanmarecommerce_social
REDIS_URL=redis://localhost:6379
SOCKET_IO_CORS_ORIGIN=http://localhost:5173
NODE_ENV=development
```

### 4. Start Services

```bash
# Terminal 1: Backend
pnpm run dev

# Terminal 2: Frontend
pnpm run dev:client

# Terminal 3: Redis (if not running)
redis-server
```

### 5. Test Messenger

```bash
# Navigate to /messenger page
# Open two browser windows
# Send messages between them
# Test real-time updates
```

---

## Key Components

| Component | Location | Purpose |
|-----------|----------|---------|
| MessengerLayout | `client/src/components/Messenger/MessengerLayout.tsx` | Main container |
| ConversationList | `client/src/components/Messenger/ConversationList.tsx` | Chat list |
| ConversationScreen | `client/src/components/Messenger/ConversationScreen.tsx` | Chat view |
| MessageBubble | `client/src/components/Messenger/MessageBubble.tsx` | Message display |
| SocketGateway | `server/services/socket-gateway.ts` | WebSocket server |
| Chat Router | `server/routers/chat.router.ts` | tRPC APIs |

---

## Common Commands

```bash
# Check Redis
redis-cli --stat

# Check database
psql myanmarecommerce_social -c "SELECT COUNT(*) FROM conversations;"

# View logs
tail -f .manus-logs/devserver.log

# Run tests
pnpm test

# Build for production
pnpm build
```

---

## API Endpoints

```bash
# Create direct message
curl -X POST http://localhost:3000/api/trpc/chat.createDirectMessage \
  -H "Content-Type: application/json" \
  -d '{"recipientId":"uuid","content":"Hello"}'

# Get conversations
curl http://localhost:3000/api/trpc/chat.getConversations

# Send message
curl -X POST http://localhost:3000/api/trpc/chat.sendMessage \
  -H "Content-Type: application/json" \
  -d '{"conversationId":"uuid","content":"Hi"}'
```

---

## WebSocket Events

```typescript
// Client-side listening
socket.on('message:new', (data) => {
  console.log('New message:', data);
});

socket.on('typing:indicator', (data) => {
  console.log('User typing:', data);
});

socket.on('user:online', (data) => {
  console.log('User online:', data);
});
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Socket.IO not connecting | Check CORS settings, verify Redis running |
| Messages not appearing | Check database, verify Socket.IO events |
| High memory usage | Implement pagination, add indexes |
| Slow message delivery | Add database indexes, use caching |

---

## Performance Tips

1. ✅ Use WebSockets for real-time
2. ✅ Cache conversation list
3. ✅ Implement message pagination
4. ✅ Add database indexes
5. ✅ Monitor connection health

---

## Next Steps

1. ✅ Setup database and Redis
2. ✅ Install dependencies
3. ✅ Start backend and frontend
4. ✅ Test messaging
5. 📊 Monitor performance
6. 🚀 Deploy to production

See `MESSENGER_SYSTEM_GUIDE.md` for detailed documentation.
