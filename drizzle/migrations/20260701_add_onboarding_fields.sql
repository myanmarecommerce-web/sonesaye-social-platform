-- Add onboarding fields to users table
ALTER TABLE "users" ADD COLUMN "onboarding_completed" boolean DEFAULT false;
ALTER TABLE "users" ADD COLUMN "account_purpose" varchar(50) DEFAULT 'personal';
ALTER TABLE "users" ADD COLUMN "gender" varchar(20);
ALTER TABLE "users" ADD COLUMN "business_categories" jsonb;

-- Create index for onboarding_completed for faster queries
CREATE INDEX "idx_users_onboarding_completed" ON "users" ("onboarding_completed");
