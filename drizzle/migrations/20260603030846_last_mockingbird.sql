CREATE TYPE "public"."notification_channel" AS ENUM('in_app', 'email', 'admin_alert');--> statement-breakpoint
CREATE TYPE "public"."notification_event_type" AS ENUM('verification_submitted', 'verification_under_review', 'verification_approved', 'verification_rejected', 'verification_suspended', 'additional_documents_requested');--> statement-breakpoint
CREATE TYPE "public"."notification_status" AS ENUM('pending', 'delivered', 'failed', 'read', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."uploaded_document_status" AS ENUM('pending', 'uploaded', 'verified', 'rejected', 'expired');--> statement-breakpoint
CREATE TYPE "public"."uploaded_document_type" AS ENUM('business_license', 'owner_id', 'tax_certificate', 'address_proof');--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE 'business_owner' BEFORE 'admin';--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE 'super_admin' BEFORE 'moderator';--> statement-breakpoint
CREATE TABLE "admin_alerts" (
	"id" text PRIMARY KEY NOT NULL,
	"notification_id" text NOT NULL,
	"severity" varchar(20) DEFAULT 'info' NOT NULL,
	"target_admin_ids" text[] NOT NULL,
	"title" varchar(255) NOT NULL,
	"message" text NOT NULL,
	"action_url" text,
	"is_acknowledged" boolean DEFAULT false NOT NULL,
	"acknowledged_at" timestamp,
	"acknowledged_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_delivery_log" (
	"id" text PRIMARY KEY NOT NULL,
	"notification_id" text NOT NULL,
	"channel" "notification_channel" NOT NULL,
	"status" "notification_status" DEFAULT 'pending' NOT NULL,
	"delivered_at" timestamp,
	"failure_reason" text,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"next_retry_at" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"verification_updates" boolean DEFAULT true NOT NULL,
	"email_notifications" boolean DEFAULT true NOT NULL,
	"admin_alerts" boolean DEFAULT false NOT NULL,
	"digest_frequency" varchar(20) DEFAULT 'immediate' NOT NULL,
	"unsubscribed_channels" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notification_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "notification_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"event_type" "notification_event_type" NOT NULL,
	"channel" "notification_channel" NOT NULL,
	"title" varchar(255) NOT NULL,
	"message_template" text NOT NULL,
	"metadata" jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notification_templates_event_type_unique" UNIQUE("event_type")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"user_id" text NOT NULL,
	"event_type" "notification_event_type" NOT NULL,
	"channel" "notification_channel" NOT NULL,
	"title" varchar(255) NOT NULL,
	"message" text NOT NULL,
	"metadata" jsonb,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp,
	"status" "notification_status" DEFAULT 'pending' NOT NULL,
	"delivered_at" timestamp,
	"failure_reason" text,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uploaded_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"verification_request_id" text NOT NULL,
	"document_type" "uploaded_document_type" NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"file_size" integer NOT NULL,
	"storage_key" varchar(500) NOT NULL,
	"storage_url" text NOT NULL,
	"status" "uploaded_document_status" DEFAULT 'uploaded',
	"verification_notes" text,
	"rejection_reason" text,
	"document_hash" varchar(255),
	"uploaded_at" timestamp DEFAULT now() NOT NULL,
	"verified_at" timestamp,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "uploaded_documents_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
ALTER TABLE "reel_hashtags" ALTER COLUMN "trending_score" SET DEFAULT '0';--> statement-breakpoint
ALTER TABLE "uploaded_documents" ADD CONSTRAINT "uploaded_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploaded_documents" ADD CONSTRAINT "uploaded_documents_verification_request_id_verification_requests_id_fk" FOREIGN KEY ("verification_request_id") REFERENCES "public"."verification_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_alerts_notification_id_idx" ON "admin_alerts" USING btree ("notification_id");--> statement-breakpoint
CREATE INDEX "admin_alerts_severity_idx" ON "admin_alerts" USING btree ("severity");--> statement-breakpoint
CREATE INDEX "admin_alerts_is_acknowledged_idx" ON "admin_alerts" USING btree ("is_acknowledged");--> statement-breakpoint
CREATE INDEX "notification_delivery_log_notification_id_idx" ON "notification_delivery_log" USING btree ("notification_id");--> statement-breakpoint
CREATE INDEX "notification_delivery_log_channel_idx" ON "notification_delivery_log" USING btree ("channel");--> statement-breakpoint
CREATE INDEX "notification_delivery_log_status_idx" ON "notification_delivery_log" USING btree ("status");--> statement-breakpoint
CREATE INDEX "notification_delivery_log_next_retry_idx" ON "notification_delivery_log" USING btree ("next_retry_at");--> statement-breakpoint
CREATE INDEX "notification_preferences_user_id_idx" ON "notification_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_templates_event_channel_unique" ON "notification_templates" USING btree ("event_type","channel");--> statement-breakpoint
CREATE INDEX "notifications_user_id_idx" ON "notifications" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "notifications_business_id_idx" ON "notifications" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "notifications_event_type_idx" ON "notifications" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "notifications_channel_idx" ON "notifications" USING btree ("channel");--> statement-breakpoint
CREATE INDEX "notifications_status_idx" ON "notifications" USING btree ("status");--> statement-breakpoint
CREATE INDEX "notifications_is_read_idx" ON "notifications" USING btree ("is_read");--> statement-breakpoint
CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_user_event_unique" ON "notifications" USING btree ("user_id","event_type");--> statement-breakpoint
CREATE INDEX "idx_uploaded_documents_user_id" ON "uploaded_documents" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_uploaded_documents_verification_request_id" ON "uploaded_documents" USING btree ("verification_request_id");--> statement-breakpoint
CREATE INDEX "idx_uploaded_documents_document_type" ON "uploaded_documents" USING btree ("document_type");--> statement-breakpoint
CREATE INDEX "idx_uploaded_documents_status" ON "uploaded_documents" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_uploaded_documents_storage_key" ON "uploaded_documents" USING btree ("storage_key");--> statement-breakpoint
CREATE INDEX "idx_uploaded_documents_uploaded_at" ON "uploaded_documents" USING btree ("uploaded_at");