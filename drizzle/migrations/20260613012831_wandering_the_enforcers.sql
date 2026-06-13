CREATE TYPE "public"."content_type" AS ENUM('post', 'reel', 'article', 'video', 'product', 'course', 'ebook', 'template');--> statement-breakpoint
CREATE TYPE "public"."creator_status" AS ENUM('pending', 'active', 'suspended', 'deactivated');--> statement-breakpoint
CREATE TYPE "public"."payout_status" AS ENUM('pending', 'processing', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."subscription_tier" AS ENUM('basic', 'premium', 'elite', 'vip');--> statement-breakpoint
CREATE TABLE "affiliate_conversions" (
	"id" text PRIMARY KEY NOT NULL,
	"program_id" text NOT NULL,
	"creator_id" text NOT NULL,
	"user_id" text NOT NULL,
	"product_id" text NOT NULL,
	"sale_amount" numeric(10, 2) NOT NULL,
	"commission" numeric(10, 2) NOT NULL,
	"status" text DEFAULT 'pending',
	"converted_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "affiliate_programs" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"commission_rate" numeric(5, 2) NOT NULL,
	"affiliate_link" text,
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "affiliate_programs_affiliate_link_unique" UNIQUE("affiliate_link")
);
--> statement-breakpoint
CREATE TABLE "brand_collaborations" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"brand_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"budget" numeric(15, 2) NOT NULL,
	"deliverables" jsonb,
	"timeline" jsonb,
	"status" text DEFAULT 'pending',
	"creator_response" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "creator_admin_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"admin_id" text NOT NULL,
	"creator_id" text NOT NULL,
	"action" text NOT NULL,
	"reason" text,
	"details" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "creator_analytics" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"date" text NOT NULL,
	"followers" integer DEFAULT 0,
	"new_followers" integer DEFAULT 0,
	"unfollows" integer DEFAULT 0,
	"total_views" integer DEFAULT 0,
	"total_engagements" integer DEFAULT 0,
	"total_comments" integer DEFAULT 0,
	"total_shares" integer DEFAULT 0,
	"total_likes" integer DEFAULT 0,
	"engagement_rate" numeric(5, 2) DEFAULT '0',
	"impressions" integer DEFAULT 0,
	"clicks" integer DEFAULT 0,
	"conversions" integer DEFAULT 0,
	"revenue" numeric(15, 2) DEFAULT '0',
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "creator_payouts" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"currency" text DEFAULT 'USD',
	"payment_method" text,
	"status" "payout_status" DEFAULT 'pending',
	"transaction_id" text,
	"failure_reason" text,
	"requested_at" timestamp DEFAULT now(),
	"processed_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "creator_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"display_name" text NOT NULL,
	"bio" text,
	"profile_image" text,
	"cover_image" text,
	"category" text,
	"website" text,
	"social_links" jsonb,
	"status" "creator_status" DEFAULT 'pending',
	"verification_status" "verification_status" DEFAULT 'unverified',
	"verification_badge" boolean DEFAULT false,
	"total_followers" integer DEFAULT 0,
	"total_posts" integer DEFAULT 0,
	"total_earnings" numeric(15, 2) DEFAULT '0',
	"monthly_earnings" numeric(15, 2) DEFAULT '0',
	"engagement_rate" numeric(5, 2) DEFAULT '0',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "creator_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "creator_revenue" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"month" text NOT NULL,
	"subscription_revenue" numeric(15, 2) DEFAULT '0',
	"premium_content_revenue" numeric(15, 2) DEFAULT '0',
	"digital_product_revenue" numeric(15, 2) DEFAULT '0',
	"tips_revenue" numeric(15, 2) DEFAULT '0',
	"affiliate_revenue" numeric(15, 2) DEFAULT '0',
	"sponsorship_revenue" numeric(15, 2) DEFAULT '0',
	"total_revenue" numeric(15, 2) DEFAULT '0',
	"platform_fee" numeric(15, 2) DEFAULT '0',
	"net_revenue" numeric(15, 2) DEFAULT '0',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "creator_subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"tier_id" text NOT NULL,
	"creator_id" text NOT NULL,
	"status" text DEFAULT 'active',
	"price" numeric(10, 2) NOT NULL,
	"renewal_date" timestamp,
	"cancelled_at" timestamp,
	"subscribed_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "creator_verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"document_type" text,
	"document_url" text,
	"status" "verification_status" DEFAULT 'pending',
	"rejection_reason" text,
	"submitted_at" timestamp DEFAULT now(),
	"verified_at" timestamp,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "digital_products" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"price" numeric(10, 2) NOT NULL,
	"file_url" text,
	"file_size" integer,
	"download_url" text,
	"category" text,
	"sales" integer DEFAULT 0,
	"revenue" numeric(15, 2) DEFAULT '0',
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "premium_content" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"content_id" text NOT NULL,
	"content_type" "content_type" NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"price" numeric(10, 2) NOT NULL,
	"required_tier" "subscription_tier",
	"views" integer DEFAULT 0,
	"purchases" integer DEFAULT 0,
	"revenue" numeric(15, 2) DEFAULT '0',
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sponsored_content" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"brand_id" text NOT NULL,
	"content_id" text NOT NULL,
	"content_type" "content_type" NOT NULL,
	"sponsorship_amount" numeric(15, 2) NOT NULL,
	"deliverables" jsonb,
	"status" text DEFAULT 'pending',
	"start_date" timestamp,
	"end_date" timestamp,
	"impressions" integer DEFAULT 0,
	"engagements" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "subscription_tiers" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"name" text NOT NULL,
	"tier" "subscription_tier" NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"description" text,
	"benefits" jsonb,
	"max_members" integer,
	"current_members" integer DEFAULT 0,
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tips_and_donations" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"donor_id" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"message" text,
	"content_id" text,
	"anonymous" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "verification_requests" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "verification_requests" ALTER COLUMN "status" SET DEFAULT 'pending'::text;--> statement-breakpoint
ALTER TABLE "creator_profiles" ALTER COLUMN "verification_status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "creator_profiles" ALTER COLUMN "verification_status" SET DEFAULT 'unverified'::text;--> statement-breakpoint
ALTER TABLE "creator_verifications" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "creator_verifications" ALTER COLUMN "status" SET DEFAULT 'pending'::text;--> statement-breakpoint
DROP TYPE "public"."verification_status";--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('unverified', 'pending', 'verified', 'rejected');--> statement-breakpoint
ALTER TABLE "verification_requests" ALTER COLUMN "status" SET DEFAULT 'pending'::"public"."verification_status";--> statement-breakpoint
ALTER TABLE "verification_requests" ALTER COLUMN "status" SET DATA TYPE "public"."verification_status" USING "status"::"public"."verification_status";--> statement-breakpoint
ALTER TABLE "creator_profiles" ALTER COLUMN "verification_status" SET DEFAULT 'unverified'::"public"."verification_status";--> statement-breakpoint
ALTER TABLE "creator_profiles" ALTER COLUMN "verification_status" SET DATA TYPE "public"."verification_status" USING "verification_status"::"public"."verification_status";--> statement-breakpoint
ALTER TABLE "creator_verifications" ALTER COLUMN "status" SET DEFAULT 'pending'::"public"."verification_status";--> statement-breakpoint
ALTER TABLE "creator_verifications" ALTER COLUMN "status" SET DATA TYPE "public"."verification_status" USING "status"::"public"."verification_status";--> statement-breakpoint
CREATE INDEX "affiliate_conversions_program_id_idx" ON "affiliate_conversions" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "affiliate_conversions_creator_id_idx" ON "affiliate_conversions" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "affiliate_conversions_status_idx" ON "affiliate_conversions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "affiliate_programs_creator_id_idx" ON "affiliate_programs" USING btree ("creator_id");--> statement-breakpoint
CREATE UNIQUE INDEX "affiliate_programs_link_idx" ON "affiliate_programs" USING btree ("affiliate_link");--> statement-breakpoint
CREATE INDEX "brand_collaborations_creator_id_idx" ON "brand_collaborations" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "brand_collaborations_brand_id_idx" ON "brand_collaborations" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "brand_collaborations_status_idx" ON "brand_collaborations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "creator_admin_logs_admin_id_idx" ON "creator_admin_logs" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "creator_admin_logs_creator_id_idx" ON "creator_admin_logs" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "creator_analytics_creator_id_idx" ON "creator_analytics" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "creator_analytics_date_idx" ON "creator_analytics" USING btree ("date");--> statement-breakpoint
CREATE INDEX "creator_payouts_creator_id_idx" ON "creator_payouts" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "creator_payouts_status_idx" ON "creator_payouts" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "creator_profiles_user_id_idx" ON "creator_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "creator_profiles_status_idx" ON "creator_profiles" USING btree ("status");--> statement-breakpoint
CREATE INDEX "creator_profiles_verification_idx" ON "creator_profiles" USING btree ("verification_status");--> statement-breakpoint
CREATE INDEX "creator_revenue_creator_id_idx" ON "creator_revenue" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "creator_revenue_month_idx" ON "creator_revenue" USING btree ("month");--> statement-breakpoint
CREATE INDEX "creator_subscriptions_user_id_idx" ON "creator_subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "creator_subscriptions_creator_id_idx" ON "creator_subscriptions" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "creator_subscriptions_tier_id_idx" ON "creator_subscriptions" USING btree ("tier_id");--> statement-breakpoint
CREATE INDEX "creator_subscriptions_status_idx" ON "creator_subscriptions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "creator_verifications_creator_id_idx" ON "creator_verifications" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "creator_verifications_status_idx" ON "creator_verifications" USING btree ("status");--> statement-breakpoint
CREATE INDEX "digital_products_creator_id_idx" ON "digital_products" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "digital_products_category_idx" ON "digital_products" USING btree ("category");--> statement-breakpoint
CREATE INDEX "premium_content_creator_id_idx" ON "premium_content" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "premium_content_content_id_idx" ON "premium_content" USING btree ("content_id");--> statement-breakpoint
CREATE INDEX "sponsored_content_creator_id_idx" ON "sponsored_content" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "sponsored_content_brand_id_idx" ON "sponsored_content" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "sponsored_content_status_idx" ON "sponsored_content" USING btree ("status");--> statement-breakpoint
CREATE INDEX "subscription_tiers_creator_id_idx" ON "subscription_tiers" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "subscription_tiers_tier_idx" ON "subscription_tiers" USING btree ("tier");--> statement-breakpoint
CREATE INDEX "tips_and_donations_creator_id_idx" ON "tips_and_donations" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "tips_and_donations_donor_id_idx" ON "tips_and_donations" USING btree ("donor_id");