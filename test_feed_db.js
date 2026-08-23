import { getDb, db } from "./server/db.ts";
await getDb();
const posts = await db.getFeedPosts("user_8539363a83ea77b11716f137", 10, 0);
console.log("Direct db.getFeedPosts result length:", posts.length);
console.log("First post:", JSON.stringify(posts[0], null, 2));
process.exit(0);
