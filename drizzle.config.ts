import { defineConfig } from "drizzle-kit";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run drizzle commands");
}

export default defineConfig({
  schema: [
    './drizzle/schema.ts',
    './drizzle/schema-marketplace.ts',
    './drizzle/schema-ai-assistant.ts',
    './drizzle/schema-ai-search.ts',
    './drizzle/schema-business-suite.ts',
    './drizzle/schema-creator-economy.ts',
    './drizzle/schema-beta-program.ts',
    './drizzle/schema-growth.ts',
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
