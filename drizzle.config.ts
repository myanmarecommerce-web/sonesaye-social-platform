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
    './drizzle/schema-payment.ts',
    './drizzle/schema-shipping.ts',
    './drizzle/schema-returns.ts',
    './drizzle/schema-loyalty.ts',
    './drizzle/schema-live-platform.ts',
    './drizzle/schema-social.ts',
    './drizzle/schema-feed.ts',
    './drizzle/schema-reels.ts',
    './drizzle/schema-stories.ts',
    './drizzle/schema-chat.ts',
    './drizzle/schema-groups.ts',
    './drizzle/schema-notifications.ts',
    './drizzle/schema-search.ts',
    './drizzle/schema-verification-documents.ts',
    './drizzle/schema-inventory.ts',
    './drizzle/schema-order.ts',
    './drizzle/schema-language.ts',
    './drizzle/schema-communication.ts',
    './drizzle/schema-identity.ts',
    './drizzle/schema-developer.ts',
    './drizzle/schema-data-platform.ts',
    './drizzle/schema-aios.ts',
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
