import { appRouter } from "./server/routers.js";
import { createContext } from "./server/_core/context.js";
import { getDb } from "./server/db.js";

await getDb();
// Create a mock context for Founder
const ctx = {
  req: { headers: {}, cookies: {} } as any,
  res: { cookie() {}, clearCookie() {} } as any,
  user: { id: "user_8539363a83ea77b11716f137", openId: "founder", email: "founder@sonesaye.com", role: "admin" }
};

const caller = appRouter.createCaller(ctx);
try {
  const result = await caller.posts.getFeed({ limit: 10, offset: 0 });
  console.log("tRPC posts.getFeed success:", JSON.stringify(result, null, 2));
} catch (err) {
  console.error("tRPC posts.getFeed error:", err);
}
process.exit(0);
