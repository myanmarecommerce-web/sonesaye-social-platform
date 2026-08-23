import { getFeedPosts, getDb } from "./server/db.ts";
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:SoneSaye@K098178s@localhost:5432/sonesaye";
await getDb();
const posts = await getFeedPosts("user_8539363a83ea77b11716f137", 10, 0);
console.log("Direct getFeedPosts result length:", posts.length);
console.log("First post:", JSON.stringify(posts[0], null, 2));
process.exit(0);
