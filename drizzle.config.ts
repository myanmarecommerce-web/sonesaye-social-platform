import { defineConfig } from "drizzle-kit";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run drizzle commands");
}

export default defineConfig({
  schema: [
    "./drizzle/schema.ts",
    "./drizzle/schema-feed.ts",
    "./drizzle/schema-reels.ts",
    "./drizzle/schema-chat.ts",
    "./drizzle/schema-marketplace.ts",
    "./drizzle/schema-groups.ts",
    "./drizzle/schema-stories.ts",
    "./drizzle/schema-business.ts",
    "./drizzle/schema-ai-assistant.ts",
    "./drizzle/schema-ai-search.ts",
  ],
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString,
  },
  migrations: {
    prefix: "timestamp",
  },
  verbose: true,
  strict: true,
});
