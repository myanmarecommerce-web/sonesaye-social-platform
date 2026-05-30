CREATE TYPE "public"."engagement_type" AS ENUM('like', 'comment', 'share', 'save', 'view', 'click');--> statement-breakpoint
CREATE TYPE "public"."feed_type" AS ENUM('following', 'for_you', 'trending', 'explore');--> statement-breakpoint
CREATE TYPE "public"."post_type" AS ENUM('text', 'image', 'video', 'carousel', 'link', 'poll', 'story');--> statement-breakpoint
CREATE TYPE "public"."chat_type" AS ENUM('direct', 'group');--> statement-breakpoint
CREATE TYPE "public"."message_type" AS ENUM('text', 'image', 'video', 'voice', 'file', 'system');--> statement-breakpoint
CREATE TYPE "public"."business_role" AS ENUM('owner', 'manager', 'staff', 'accountant', 'sales');--> statement-breakpoint
CREATE TYPE "public"."business_status" AS ENUM('active', 'inactive', 'suspended', 'closed');--> statement-breakpoint
CREATE TYPE "public"."business_type" AS ENUM('sole_proprietor', 'partnership', 'corporation', 'llc', 'non_profit', 'other');--> statement-breakpoint
CREATE TYPE "public"."verification_document_type" AS ENUM('business_registration', 'tax_id', 'business_license', 'bank_statement', 'utility_bill', 'government_id', 'incorporation_certificate', 'other');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('pending', 'under_review', 'approved', 'rejected', 'expired', 'resubmit_required');--> statement-breakpoint
CREATE TABLE "engagements" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"post_id" text NOT NULL,
	"engagement_type" "engagement_type" NOT NULL,
	"comment_text" text,
	"parent_comment_id" text,
	"ip_address" varchar(45),
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "feed_analytics" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"post_id" text NOT NULL,
	"impressions" integer DEFAULT 0,
	"clicks" integer DEFAULT 0,
	"engagements" integer DEFAULT 0,
	"shares" integer DEFAULT 0,
	"saves" integer DEFAULT 0,
	"time_spent" integer DEFAULT 0,
	"scroll_depth" numeric(5, 2),
	"conversions" integer DEFAULT 0,
	"date" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feeds" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"post_id" text NOT NULL,
	"feed_type" "feed_type" NOT NULL,
	"rank" integer,
	"score" numeric(10, 4),
	"reason" varchar(255),
	"is_viewed" boolean DEFAULT false,
	"viewed_at" timestamp,
	"added_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "hashtags" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"post_count" integer DEFAULT 0,
	"trending_score" numeric(10, 4) DEFAULT '0',
	"description" text,
	"category" varchar(100),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "hashtags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "post_hashtags" (
	"post_id" text NOT NULL,
	"hashtag_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "post_hashtags_post_id_hashtag_id_pk" PRIMARY KEY("post_id","hashtag_id")
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"content" text,
	"post_type" "post_type" DEFAULT 'text' NOT NULL,
	"media_urls" jsonb,
	"thumbnail" text,
	"title" varchar(255),
	"description" text,
	"hashtags" jsonb,
	"mentions" jsonb,
	"location" jsonb,
	"like_count" integer DEFAULT 0,
	"comment_count" integer DEFAULT 0,
	"share_count" integer DEFAULT 0,
	"save_count" integer DEFAULT 0,
	"view_count" integer DEFAULT 0,
	"engagement_score" numeric(10, 4) DEFAULT '0',
	"trending_score" numeric(10, 4) DEFAULT '0',
	"relevance_score" numeric(10, 4) DEFAULT '0',
	"is_published" boolean DEFAULT true,
	"is_deleted" boolean DEFAULT false,
	"is_draft" boolean DEFAULT false,
	"is_pinned" boolean DEFAULT false,
	"visibility" varchar(20) DEFAULT 'public',
	"allow_comments" boolean DEFAULT true,
	"allow_shares" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"published_at" timestamp,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "trending_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"post_id" text NOT NULL,
	"trending_score" numeric(10, 4) NOT NULL,
	"velocity_score" numeric(10, 4),
	"burst_score" numeric(10, 4),
	"category" varchar(100),
	"region" varchar(100),
	"global_rank" integer,
	"category_rank" integer,
	"region_rank" integer,
	"trending_started_at" timestamp DEFAULT now(),
	"trending_ended_at" timestamp,
	"calculated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"preferred_post_types" jsonb,
	"blocked_users" jsonb,
	"muted_users" jsonb,
	"blocked_hashtags" jsonb,
	"prioritize_following" boolean DEFAULT true,
	"enable_for_you" boolean DEFAULT true,
	"enable_trending" boolean DEFAULT true,
	"show_adult_content" boolean DEFAULT false,
	"show_violent_content" boolean DEFAULT false,
	"language" varchar(10) DEFAULT 'en',
	"track_engagement" boolean DEFAULT true,
	"allow_recommendations" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "reel_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"is_public" boolean DEFAULT false,
	"reel_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_comment_likes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"comment_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reel_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"parent_comment_id" uuid,
	"content" text NOT NULL,
	"like_count" integer DEFAULT 0,
	"reply_count" integer DEFAULT 0,
	"is_deleted" boolean DEFAULT false,
	"is_pinned" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_effects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"category" varchar(50) NOT NULL,
	"preview_url" text,
	"usage_count" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_hashtag_mappings" (
	"reel_id" uuid NOT NULL,
	"hashtag_id" uuid NOT NULL,
	CONSTRAINT "reel_hashtag_mappings_reel_id_hashtag_id_pk" PRIMARY KEY("reel_id","hashtag_id")
);
--> statement-breakpoint
CREATE TABLE "reel_hashtags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"hashtag" varchar(255) NOT NULL,
	"usage_count" integer DEFAULT 0,
	"trending_score" numeric DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reel_hashtags_hashtag_unique" UNIQUE("hashtag")
);
--> statement-breakpoint
CREATE TABLE "reel_likes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reel_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_music" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"artist" varchar(255) NOT NULL,
	"audio_url" text NOT NULL,
	"duration" integer NOT NULL,
	"usage_count" integer DEFAULT 0,
	"is_original" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_saves" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reel_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"collection_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reel_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"share_type" varchar(50) NOT NULL,
	"target_user_id" uuid,
	"external_url" text,
	"message" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reel_id" uuid NOT NULL,
	"quality" varchar(50) NOT NULL,
	"bitrate" integer NOT NULL,
	"resolution" varchar(50) NOT NULL,
	"playlist_url" text NOT NULL,
	"file_size" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reel_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reel_id" uuid NOT NULL,
	"user_id" uuid,
	"watch_duration" integer NOT NULL,
	"completion_rate" numeric,
	"quality" varchar(50),
	"device_type" varchar(50),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(255),
	"description" text,
	"original_video_url" text,
	"video_url" text NOT NULL,
	"thumbnail_url" text,
	"duration" integer NOT NULL,
	"width" integer,
	"height" integer,
	"file_size" integer,
	"mime_type" varchar(50),
	"video_codec" varchar(50),
	"audio_codec" varchar(50),
	"bitrate" integer,
	"fps" numeric,
	"view_count" integer DEFAULT 0,
	"like_count" integer DEFAULT 0,
	"comment_count" integer DEFAULT 0,
	"share_count" integer DEFAULT 0,
	"save_count" integer DEFAULT 0,
	"status" varchar(50) DEFAULT 'processing',
	"processing_progress" integer DEFAULT 0,
	"error_message" text,
	"is_published" boolean DEFAULT false,
	"is_deleted" boolean DEFAULT false,
	"visibility" varchar(50) DEFAULT 'public',
	"tags" jsonb,
	"hashtags" jsonb,
	"music" jsonb,
	"effects" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"published_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "video_processing_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reel_id" uuid NOT NULL,
	"job_type" varchar(50) NOT NULL,
	"status" varchar(50) DEFAULT 'pending',
	"priority" integer DEFAULT 0,
	"progress" integer DEFAULT 0,
	"input_path" text,
	"output_path" text,
	"parameters" jsonb,
	"error_message" text,
	"retry_count" integer DEFAULT 0,
	"max_retries" integer DEFAULT 3,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"started_at" timestamp,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "blocked_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"blocked_user_id" uuid NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "call_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"initiator_id" uuid NOT NULL,
	"call_type" varchar(50) NOT NULL,
	"status" varchar(50) NOT NULL,
	"started_at" timestamp,
	"ended_at" timestamp,
	"duration" integer,
	"participants" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"conversation_id" uuid NOT NULL,
	"message_id" uuid,
	"type" varchar(50) NOT NULL,
	"title" varchar(255) NOT NULL,
	"body" text,
	"is_read" boolean DEFAULT false,
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversation_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" varchar(50) DEFAULT 'member',
	"notification_level" varchar(50) DEFAULT 'all',
	"is_muted" boolean DEFAULT false,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	"left_at" timestamp,
	"last_read_message_id" uuid,
	"last_read_at" timestamp,
	"unread_count" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "conversation_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"allow_members_to_add" boolean DEFAULT true,
	"allow_members_to_remove" boolean DEFAULT false,
	"allow_members_to_change_info" boolean DEFAULT false,
	"enable_voice_notes" boolean DEFAULT true,
	"enable_media_sharing" boolean DEFAULT true,
	"enable_file_sharing" boolean DEFAULT true,
	"enable_reactions" boolean DEFAULT true,
	"require_approval_to_join" boolean DEFAULT false,
	"disable_notifications" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "conversation_settings_conversation_id_unique" UNIQUE("conversation_id")
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "chat_type" NOT NULL,
	"name" varchar(255),
	"description" text,
	"avatar_url" text,
	"created_by" uuid NOT NULL,
	"member_count" integer DEFAULT 0,
	"message_count" integer DEFAULT 0,
	"last_message_at" timestamp,
	"last_message_content" text,
	"last_message_sender_id" uuid,
	"is_archived" boolean DEFAULT false,
	"is_pinned" boolean DEFAULT false,
	"is_muted" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_reads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"read_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"type" "message_type" DEFAULT 'text' NOT NULL,
	"content" text,
	"media_url" text,
	"media_type" varchar(50),
	"media_thumbnail_url" text,
	"media_size" integer,
	"media_duration" integer,
	"reply_to_message_id" uuid,
	"mentions" jsonb,
	"reactions" jsonb,
	"is_edited" boolean DEFAULT false,
	"edited_at" timestamp,
	"is_deleted" boolean DEFAULT false,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "online_status" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"is_online" boolean DEFAULT false,
	"last_seen_at" timestamp DEFAULT now() NOT NULL,
	"device_type" varchar(50),
	"socket_id" varchar(255),
	CONSTRAINT "online_status_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "typing_indicators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_number" varchar(50) NOT NULL,
	"order_id" uuid NOT NULL,
	"seller_id" uuid NOT NULL,
	"status" varchar(50) DEFAULT 'draft',
	"issue_date" timestamp,
	"due_date" timestamp,
	"subtotal" numeric(12, 2) NOT NULL,
	"tax_amount" numeric(12, 2) DEFAULT '0',
	"total_amount" numeric(12, 2) NOT NULL,
	"paid_amount" numeric(12, 2) DEFAULT '0',
	"pdf_url" text,
	"qr_code_url" text,
	"notes" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "invoices_invoice_number_unique" UNIQUE("invoice_number")
);
--> statement-breakpoint
CREATE TABLE "live_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seller_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"status" varchar(50) DEFAULT 'scheduled',
	"stream_url" text,
	"thumbnail_url" text,
	"scheduled_start_at" timestamp,
	"actual_start_at" timestamp,
	"ended_at" timestamp,
	"viewer_count" integer DEFAULT 0,
	"products_sold" integer DEFAULT 0,
	"revenue" numeric(12, 2) DEFAULT '0',
	"featured_products" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"price_per_unit" numeric(12, 2) NOT NULL,
	"total_price" numeric(12, 2) NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_number" varchar(50) NOT NULL,
	"buyer_id" uuid NOT NULL,
	"seller_id" uuid NOT NULL,
	"status" varchar(50) DEFAULT 'pending',
	"payment_status" varchar(50) DEFAULT 'pending',
	"shipping_status" varchar(50) DEFAULT 'pending',
	"subtotal" numeric(12, 2) NOT NULL,
	"tax_amount" numeric(12, 2) DEFAULT '0',
	"shipping_cost" numeric(12, 2) DEFAULT '0',
	"discount_amount" numeric(12, 2) DEFAULT '0',
	"total_amount" numeric(12, 2) NOT NULL,
	"shipping_address" jsonb,
	"billing_address" jsonb,
	"invoice_number" varchar(50),
	"invoice_url" text,
	"qr_invoice_url" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"shipped_at" timestamp,
	"delivered_at" timestamp,
	CONSTRAINT "orders_order_number_unique" UNIQUE("order_number")
);
--> statement-breakpoint
CREATE TABLE "product_attributes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"type" varchar(50) NOT NULL,
	"values" jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "product_attributes_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "product_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"parent_id" uuid,
	"image" text,
	"display_order" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "product_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "product_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"order_id" uuid,
	"rating" integer NOT NULL,
	"title" varchar(255),
	"content" text,
	"images" jsonb DEFAULT '[]'::jsonb,
	"videos" jsonb DEFAULT '[]'::jsonb,
	"helpful_count" integer DEFAULT 0,
	"unhelpful_count" integer DEFAULT 0,
	"is_verified_purchase" boolean DEFAULT false,
	"status" varchar(50) DEFAULT 'pending',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "product_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"sku" varchar(100),
	"barcode" varchar(100),
	"attributes" jsonb NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"compare_at_price" numeric(12, 2),
	"cost_price" numeric(12, 2),
	"stock" integer DEFAULT 0,
	"reserved_stock" integer DEFAULT 0,
	"available_stock" integer DEFAULT 0,
	"image" text,
	"images" jsonb DEFAULT '[]'::jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "product_variants_sku_unique" UNIQUE("sku")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seller_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"short_description" varchar(500),
	"base_price" numeric(12, 2) NOT NULL,
	"compare_at_price" numeric(12, 2),
	"cost_price" numeric(12, 2),
	"sku" varchar(100),
	"barcode" varchar(100),
	"total_stock" integer DEFAULT 0,
	"reserved_stock" integer DEFAULT 0,
	"available_stock" integer DEFAULT 0,
	"low_stock_threshold" integer DEFAULT 10,
	"primary_image" text,
	"images" jsonb DEFAULT '[]'::jsonb,
	"videos" jsonb DEFAULT '[]'::jsonb,
	"status" varchar(50) DEFAULT 'draft',
	"visibility" varchar(50) DEFAULT 'public',
	"is_featured" boolean DEFAULT false,
	"is_sponsored" boolean DEFAULT false,
	"is_verified" boolean DEFAULT false,
	"verification_badge" varchar(50),
	"average_rating" numeric(3, 2) DEFAULT '0',
	"review_count" integer DEFAULT 0,
	"view_count" integer DEFAULT 0,
	"purchase_count" integer DEFAULT 0,
	"wishlist_count" integer DEFAULT 0,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"published_at" timestamp,
	CONSTRAINT "products_sku_unique" UNIQUE("sku")
);
--> statement-breakpoint
CREATE TABLE "sponsored_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"seller_id" uuid NOT NULL,
	"campaign_name" varchar(255) NOT NULL,
	"status" varchar(50) DEFAULT 'active',
	"daily_budget" numeric(12, 2) NOT NULL,
	"total_budget" numeric(12, 2) NOT NULL,
	"cost_per_click" numeric(8, 4),
	"impressions" integer DEFAULT 0,
	"clicks" integer DEFAULT 0,
	"conversions" integer DEFAULT 0,
	"revenue" numeric(12, 2) DEFAULT '0',
	"start_date" timestamp NOT NULL,
	"end_date" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"type" varchar(50) NOT NULL,
	"quantity" integer NOT NULL,
	"reference" varchar(100),
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "warehouse_stock" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"quantity" integer DEFAULT 0,
	"reserved_quantity" integer DEFAULT 0,
	"available_quantity" integer DEFAULT 0,
	"last_counted_at" timestamp,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "unique_warehouse_variant" UNIQUE("warehouse_id","variant_id")
);
--> statement-breakpoint
CREATE TABLE "warehouses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seller_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"address" text,
	"city" varchar(100),
	"state" varchar(100),
	"country" varchar(100),
	"zip_code" varchar(20),
	"is_default" boolean DEFAULT false,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "banned_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"reason" text,
	"banned_by" uuid NOT NULL,
	"banned_at" timestamp DEFAULT now(),
	"unban_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "business_group_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"business_name" varchar(255),
	"business_type" varchar(100),
	"business_url" text,
	"is_paid" boolean DEFAULT false,
	"subscription_price" numeric(10, 2),
	"subscription_billing_cycle" varchar(50),
	"can_live_sell" boolean DEFAULT false,
	"can_sell_products" boolean DEFAULT false,
	"can_create_events" boolean DEFAULT false,
	"total_revenue" numeric(12, 2) DEFAULT '0',
	"active_subscribers" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "business_group_settings_group_id_unique" UNIQUE("group_id")
);
--> statement-breakpoint
CREATE TABLE "group_announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"created_by" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"content" text NOT NULL,
	"priority" varchar(50) DEFAULT 'normal',
	"is_pinned" boolean DEFAULT true,
	"is_active" boolean DEFAULT true,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "group_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"description" text,
	"icon" text,
	"display_order" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "group_categories_name_unique" UNIQUE("name"),
	CONSTRAINT "group_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "group_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"invited_by" uuid NOT NULL,
	"invited_user" uuid,
	"invited_email" varchar(255),
	"status" varchar(50) DEFAULT 'pending',
	"expires_at" timestamp,
	"accepted_at" timestamp,
	"token" varchar(255),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "group_invites_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "group_join_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" varchar(50) DEFAULT 'pending',
	"message" text,
	"responded_by" uuid,
	"response_message" text,
	"responded_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "group_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" varchar(50) DEFAULT 'member',
	"status" varchar(50) DEFAULT 'active',
	"joined_at" timestamp DEFAULT now(),
	"left_at" timestamp,
	"can_post" boolean DEFAULT true,
	"can_comment" boolean DEFAULT true,
	"can_moderate" boolean DEFAULT false,
	"can_manage_members" boolean DEFAULT false,
	"can_edit_group" boolean DEFAULT false,
	"last_active_at" timestamp DEFAULT now(),
	"post_count" integer DEFAULT 0,
	"metadata" jsonb,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "group_moderation_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"moderator_id" uuid NOT NULL,
	"action" varchar(100) NOT NULL,
	"target_type" varchar(50),
	"target_id" uuid,
	"reason" text,
	"notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "group_post_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"parent_comment_id" uuid,
	"content" text NOT NULL,
	"images" jsonb DEFAULT '[]'::jsonb,
	"like_count" integer DEFAULT 0,
	"reply_count" integer DEFAULT 0,
	"status" varchar(50) DEFAULT 'approved',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "group_post_engagement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(50) DEFAULT 'like',
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "group_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"content" text NOT NULL,
	"images" jsonb DEFAULT '[]'::jsonb,
	"videos" jsonb DEFAULT '[]'::jsonb,
	"type" varchar(50) DEFAULT 'post',
	"like_count" integer DEFAULT 0,
	"comment_count" integer DEFAULT 0,
	"share_count" integer DEFAULT 0,
	"status" varchar(50) DEFAULT 'approved',
	"is_pinned" boolean DEFAULT false,
	"pinned_at" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "group_recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"group_id" uuid NOT NULL,
	"score" numeric(8, 4) DEFAULT '0',
	"reason" varchar(100),
	"viewed_at" timestamp,
	"joined_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"expires_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "group_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" varchar(50) DEFAULT 'active',
	"tier" varchar(50) DEFAULT 'basic',
	"price" numeric(10, 2) NOT NULL,
	"billing_cycle" varchar(50),
	"start_date" timestamp DEFAULT now(),
	"renewal_date" timestamp,
	"cancelled_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"about" text,
	"created_by" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"type" varchar(50) DEFAULT 'public',
	"category" varchar(100),
	"sub_category" varchar(100),
	"cover_image" text,
	"icon" text,
	"is_active" boolean DEFAULT true,
	"is_featured" boolean DEFAULT false,
	"is_verified" boolean DEFAULT false,
	"verification_badge" varchar(50),
	"member_count" integer DEFAULT 0,
	"post_count" integer DEFAULT 0,
	"rules" jsonb DEFAULT '[]'::jsonb,
	"guidelines" text,
	"allow_member_posts" boolean DEFAULT true,
	"allow_member_invites" boolean DEFAULT false,
	"require_approval" boolean DEFAULT false,
	"moderation_level" varchar(50) DEFAULT 'moderate',
	"view_count" integer DEFAULT 0,
	"engagement_score" numeric(8, 2) DEFAULT '0',
	"is_business" boolean DEFAULT false,
	"business_type" varchar(100),
	"is_paid" boolean DEFAULT false,
	"subscription_price" numeric(10, 2),
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"archived_at" timestamp,
	CONSTRAINT "groups_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "trending_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"score" numeric(10, 2) DEFAULT '0',
	"new_members_today" integer DEFAULT 0,
	"posts_today" integer DEFAULT 0,
	"engagement_today" integer DEFAULT 0,
	"rank" integer DEFAULT 0,
	"calculated_at" timestamp DEFAULT now(),
	"expires_at" timestamp,
	CONSTRAINT "trending_groups_group_id_unique" UNIQUE("group_id")
);
--> statement-breakpoint
CREATE TABLE "stories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"content" text,
	"media_url" text,
	"media_type" text NOT NULL,
	"media_duration" integer,
	"media_size" integer,
	"media_thumbnail" text,
	"media_metadata" jsonb,
	"story_group_id" uuid NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	"is_public" boolean DEFAULT true NOT NULL,
	"allow_sharing" boolean DEFAULT true NOT NULL,
	"view_count" integer DEFAULT 0 NOT NULL,
	"unique_viewer_count" integer DEFAULT 0 NOT NULL,
	"share_count" integer DEFAULT 0 NOT NULL,
	"location" text,
	"caption" text,
	"tags" text[],
	"mentions" uuid[]
);
--> statement-breakpoint
CREATE TABLE "story_analytics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_group_id" uuid NOT NULL,
	"date" timestamp NOT NULL,
	"view_count" integer DEFAULT 0 NOT NULL,
	"unique_viewers" integer DEFAULT 0 NOT NULL,
	"share_count" integer DEFAULT 0 NOT NULL,
	"mobile_views" integer DEFAULT 0 NOT NULL,
	"tablet_views" integer DEFAULT 0 NOT NULL,
	"desktop_views" integer DEFAULT 0 NOT NULL,
	"avg_watch_duration" integer,
	"complete_view_percentage" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_cleanup_queue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"expires_at" timestamp NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"media_url" text,
	"thumbnail_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"processed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "story_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"last_story_at" timestamp DEFAULT now() NOT NULL,
	"story_count" integer DEFAULT 1 NOT NULL,
	"total_viewers" integer DEFAULT 0 NOT NULL,
	"cached_thumbnail" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"shared_by" uuid NOT NULL,
	"shared_with" uuid,
	"share_type" text NOT NULL,
	"message" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_viewers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"viewer_id" uuid NOT NULL,
	"viewed_at" timestamp DEFAULT now() NOT NULL,
	"watch_duration" integer,
	"is_complete_view" boolean DEFAULT false NOT NULL,
	"device_type" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_analytics" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"date" timestamp NOT NULL,
	"total_sales" numeric(15, 2) DEFAULT '0',
	"total_orders" integer DEFAULT 0,
	"average_order_value" numeric(15, 2) DEFAULT '0',
	"products_viewed" integer DEFAULT 0,
	"products_added" integer DEFAULT 0,
	"conversion_rate" numeric(5, 2) DEFAULT '0',
	"new_customers" integer DEFAULT 0,
	"returning_customers" integer DEFAULT 0,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"business_id" text,
	"action" varchar(100) NOT NULL,
	"entity_type" varchar(100) NOT NULL,
	"entity_id" text NOT NULL,
	"changes" jsonb,
	"ip_address" varchar(45),
	"user_agent" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"business_name" varchar(255) NOT NULL,
	"business_type" "business_type" NOT NULL,
	"business_description" text,
	"business_logo" text,
	"business_banner" text,
	"business_website" varchar(255),
	"business_phone" varchar(20),
	"business_email" varchar(255) NOT NULL,
	"address_line1" varchar(255) NOT NULL,
	"address_line2" varchar(255),
	"city" varchar(100) NOT NULL,
	"state" varchar(100) NOT NULL,
	"postal_code" varchar(20) NOT NULL,
	"country" varchar(100) NOT NULL,
	"tax_id" varchar(50),
	"business_registration_number" varchar(100),
	"business_license_number" varchar(100),
	"business_license_expiry" timestamp,
	"status" "business_status" DEFAULT 'active',
	"is_verified" boolean DEFAULT false,
	"verification_badge_type" varchar(50),
	"total_revenue" numeric(15, 2) DEFAULT '0',
	"total_orders" integer DEFAULT 0,
	"average_rating" numeric(3, 2) DEFAULT '0',
	"total_reviews" integer DEFAULT 0,
	"invoice_branding_enabled" boolean DEFAULT false,
	"invoice_logo_url" text,
	"invoice_footer_text" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "business_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "business_profiles_tax_id_unique" UNIQUE("tax_id"),
	CONSTRAINT "business_profiles_business_registration_number_unique" UNIQUE("business_registration_number")
);
--> statement-breakpoint
CREATE TABLE "business_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"invoice_prefix" varchar(20) DEFAULT 'INV',
	"invoice_start_number" integer DEFAULT 1000,
	"invoice_current_number" integer DEFAULT 1000,
	"invoice_tax_rate" numeric(5, 2) DEFAULT '0',
	"accepted_payment_methods" jsonb,
	"default_payment_method" varchar(50),
	"notify_on_new_order" boolean DEFAULT true,
	"notify_on_payment" boolean DEFAULT true,
	"notify_on_review" boolean DEFAULT true,
	"auto_approve_orders" boolean DEFAULT false,
	"require_signature_on_delivery" boolean DEFAULT false,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_settings_business_id_unique" UNIQUE("business_id")
);
--> statement-breakpoint
CREATE TABLE "business_team_members" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"user_id" text NOT NULL,
	"business_role" "business_role" NOT NULL,
	"permissions" jsonb,
	"is_active" boolean DEFAULT true,
	"invitation_token" varchar(255),
	"invitation_expires_at" timestamp,
	"metadata" jsonb,
	"joined_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"verification_request_id" text NOT NULL,
	"business_id" text NOT NULL,
	"document_type" "verification_document_type" NOT NULL,
	"document_name" varchar(255) NOT NULL,
	"document_url" text NOT NULL,
	"document_hash" varchar(255),
	"is_verified" boolean DEFAULT false,
	"verification_notes" text,
	"expires_at" timestamp,
	"metadata" jsonb,
	"uploaded_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"status" "verification_status" DEFAULT 'pending',
	"request_type" varchar(50) NOT NULL,
	"submitted_at" timestamp DEFAULT now(),
	"submitted_by" text,
	"reviewed_at" timestamp,
	"reviewed_by" text,
	"review_notes" text,
	"rejection_reason" text,
	"expires_at" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verified_badges" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"badge_type" varchar(50) NOT NULL,
	"badge_icon" text,
	"badge_color" varchar(7),
	"is_active" boolean DEFAULT true,
	"display_priority" integer DEFAULT 0,
	"expires_at" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "verified_badges_business_id_unique" UNIQUE("business_id")
);
--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_analytics" ADD CONSTRAINT "story_analytics_story_group_id_story_groups_id_fk" FOREIGN KEY ("story_group_id") REFERENCES "public"."story_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_cleanup_queue" ADD CONSTRAINT "story_cleanup_queue_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_groups" ADD CONSTRAINT "story_groups_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_shares" ADD CONSTRAINT "story_shares_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_shares" ADD CONSTRAINT "story_shares_shared_by_users_id_fk" FOREIGN KEY ("shared_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_viewers" ADD CONSTRAINT "story_viewers_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_viewers" ADD CONSTRAINT "story_viewers_viewer_id_users_id_fk" FOREIGN KEY ("viewer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_analytics" ADD CONSTRAINT "business_analytics_business_id_business_profiles_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_audit_logs" ADD CONSTRAINT "business_audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_audit_logs" ADD CONSTRAINT "business_audit_logs_business_id_business_profiles_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_settings" ADD CONSTRAINT "business_settings_business_id_business_profiles_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_team_members" ADD CONSTRAINT "business_team_members_business_id_business_profiles_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_team_members" ADD CONSTRAINT "business_team_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_verification_request_id_verification_requests_id_fk" FOREIGN KEY ("verification_request_id") REFERENCES "public"."verification_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_business_id_business_profiles_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_business_id_business_profiles_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verified_badges" ADD CONSTRAINT "verified_badges_business_id_business_profiles_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_engagements_user_id" ON "engagements" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_engagements_post_id" ON "engagements" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "idx_engagements_engagement_type" ON "engagements" USING btree ("engagement_type");--> statement-breakpoint
CREATE INDEX "idx_engagements_created_at" ON "engagements" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_engagements_user_post" ON "engagements" USING btree ("user_id","post_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_engagements_unique" ON "engagements" USING btree ("user_id","post_id","engagement_type");--> statement-breakpoint
CREATE INDEX "idx_feed_analytics_user_id" ON "feed_analytics" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_feed_analytics_post_id" ON "feed_analytics" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "idx_feed_analytics_date" ON "feed_analytics" USING btree ("date");--> statement-breakpoint
CREATE INDEX "idx_feeds_user_id" ON "feeds" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_feeds_post_id" ON "feeds" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "idx_feeds_feed_type" ON "feeds" USING btree ("feed_type");--> statement-breakpoint
CREATE INDEX "idx_feeds_user_feed_type" ON "feeds" USING btree ("user_id","feed_type");--> statement-breakpoint
CREATE INDEX "idx_feeds_score" ON "feeds" USING btree ("score");--> statement-breakpoint
CREATE INDEX "idx_feeds_is_viewed" ON "feeds" USING btree ("is_viewed");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_hashtags_name" ON "hashtags" USING btree ("name");--> statement-breakpoint
CREATE INDEX "idx_hashtags_trending_score" ON "hashtags" USING btree ("trending_score");--> statement-breakpoint
CREATE INDEX "idx_hashtags_post_count" ON "hashtags" USING btree ("post_count");--> statement-breakpoint
CREATE INDEX "idx_post_hashtags_post_id" ON "post_hashtags" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "idx_post_hashtags_hashtag_id" ON "post_hashtags" USING btree ("hashtag_id");--> statement-breakpoint
CREATE INDEX "idx_posts_user_id" ON "posts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_posts_created_at" ON "posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_posts_engagement_score" ON "posts" USING btree ("engagement_score");--> statement-breakpoint
CREATE INDEX "idx_posts_trending_score" ON "posts" USING btree ("trending_score");--> statement-breakpoint
CREATE INDEX "idx_posts_is_published" ON "posts" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "idx_posts_is_deleted" ON "posts" USING btree ("is_deleted");--> statement-breakpoint
CREATE INDEX "idx_posts_post_type" ON "posts" USING btree ("post_type");--> statement-breakpoint
CREATE INDEX "idx_trending_posts_post_id" ON "trending_posts" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "idx_trending_posts_trending_score" ON "trending_posts" USING btree ("trending_score");--> statement-breakpoint
CREATE INDEX "idx_trending_posts_global_rank" ON "trending_posts" USING btree ("global_rank");--> statement-breakpoint
CREATE INDEX "idx_trending_posts_category" ON "trending_posts" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_trending_posts_region" ON "trending_posts" USING btree ("region");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_user_preferences_user_id" ON "user_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_collections_user_id" ON "reel_collections" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_comment_likes_comment_id" ON "reel_comment_likes" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "idx_reel_comment_likes_user_id" ON "reel_comment_likes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_comment_likes_unique" ON "reel_comment_likes" USING btree ("comment_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_comments_reel_id" ON "reel_comments" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_reel_comments_user_id" ON "reel_comments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_comments_parent_id" ON "reel_comments" USING btree ("parent_comment_id");--> statement-breakpoint
CREATE INDEX "idx_reel_comments_created_at" ON "reel_comments" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_reel_effects_name" ON "reel_effects" USING btree ("name");--> statement-breakpoint
CREATE INDEX "idx_reel_effects_category" ON "reel_effects" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_reel_effects_usage_count" ON "reel_effects" USING btree ("usage_count");--> statement-breakpoint
CREATE INDEX "idx_reel_hashtag_mappings_reel_id" ON "reel_hashtag_mappings" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_reel_hashtag_mappings_hashtag_id" ON "reel_hashtag_mappings" USING btree ("hashtag_id");--> statement-breakpoint
CREATE INDEX "idx_reel_hashtags_hashtag" ON "reel_hashtags" USING btree ("hashtag");--> statement-breakpoint
CREATE INDEX "idx_reel_hashtags_usage_count" ON "reel_hashtags" USING btree ("usage_count");--> statement-breakpoint
CREATE INDEX "idx_reel_hashtags_trending_score" ON "reel_hashtags" USING btree ("trending_score");--> statement-breakpoint
CREATE INDEX "idx_reel_likes_reel_id" ON "reel_likes" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_reel_likes_user_id" ON "reel_likes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_likes_unique" ON "reel_likes" USING btree ("reel_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_music_title" ON "reel_music" USING btree ("title");--> statement-breakpoint
CREATE INDEX "idx_reel_music_artist" ON "reel_music" USING btree ("artist");--> statement-breakpoint
CREATE INDEX "idx_reel_music_usage_count" ON "reel_music" USING btree ("usage_count");--> statement-breakpoint
CREATE INDEX "idx_reel_saves_reel_id" ON "reel_saves" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_reel_saves_user_id" ON "reel_saves" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_saves_unique" ON "reel_saves" USING btree ("reel_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_shares_reel_id" ON "reel_shares" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_reel_shares_user_id" ON "reel_shares" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_shares_created_at" ON "reel_shares" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_reel_variants_reel_id" ON "reel_variants" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_reel_variants_quality" ON "reel_variants" USING btree ("quality");--> statement-breakpoint
CREATE INDEX "idx_reel_views_reel_id" ON "reel_views" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_reel_views_user_id" ON "reel_views" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reel_views_created_at" ON "reel_views" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_reels_user_id" ON "reels" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_reels_status" ON "reels" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_reels_is_published" ON "reels" USING btree ("is_published");--> statement-breakpoint
CREATE INDEX "idx_reels_created_at" ON "reels" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_reels_view_count" ON "reels" USING btree ("view_count");--> statement-breakpoint
CREATE INDEX "idx_reels_like_count" ON "reels" USING btree ("like_count");--> statement-breakpoint
CREATE INDEX "idx_video_jobs_reel_id" ON "video_processing_jobs" USING btree ("reel_id");--> statement-breakpoint
CREATE INDEX "idx_video_jobs_status" ON "video_processing_jobs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_video_jobs_priority" ON "video_processing_jobs" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "idx_video_jobs_created_at" ON "video_processing_jobs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_blocked_users_user_id" ON "blocked_users" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_blocked_users_blocked_user_id" ON "blocked_users" USING btree ("blocked_user_id");--> statement-breakpoint
CREATE INDEX "idx_blocked_users_unique" ON "blocked_users" USING btree ("user_id","blocked_user_id");--> statement-breakpoint
CREATE INDEX "idx_call_history_conversation_id" ON "call_history" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_call_history_initiator_id" ON "call_history" USING btree ("initiator_id");--> statement-breakpoint
CREATE INDEX "idx_call_history_status" ON "call_history" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_call_history_created_at" ON "call_history" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_chat_notifications_user_id" ON "chat_notifications" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_chat_notifications_conversation_id" ON "chat_notifications" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_chat_notifications_is_read" ON "chat_notifications" USING btree ("is_read");--> statement-breakpoint
CREATE INDEX "idx_chat_notifications_created_at" ON "chat_notifications" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_conv_members_conversation_id" ON "conversation_members" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_conv_members_user_id" ON "conversation_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_conv_members_unique" ON "conversation_members" USING btree ("conversation_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_conv_settings_conversation_id" ON "conversation_settings" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_conversations_type" ON "conversations" USING btree ("type");--> statement-breakpoint
CREATE INDEX "idx_conversations_created_by" ON "conversations" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "idx_conversations_last_message_at" ON "conversations" USING btree ("last_message_at");--> statement-breakpoint
CREATE INDEX "idx_conversations_is_archived" ON "conversations" USING btree ("is_archived");--> statement-breakpoint
CREATE INDEX "idx_message_reads_message_id" ON "message_reads" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "idx_message_reads_user_id" ON "message_reads" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_message_reads_unique" ON "message_reads" USING btree ("message_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_messages_conversation_id" ON "messages" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_messages_sender_id" ON "messages" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "idx_messages_created_at" ON "messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_messages_type" ON "messages" USING btree ("type");--> statement-breakpoint
CREATE INDEX "idx_messages_is_deleted" ON "messages" USING btree ("is_deleted");--> statement-breakpoint
CREATE INDEX "idx_online_status_user_id" ON "online_status" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_online_status_is_online" ON "online_status" USING btree ("is_online");--> statement-breakpoint
CREATE INDEX "idx_typing_indicators_conversation_id" ON "typing_indicators" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_typing_indicators_user_id" ON "typing_indicators" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "invoice_number_idx" ON "invoices" USING btree ("invoice_number");--> statement-breakpoint
CREATE INDEX "invoice_order_id_idx" ON "invoices" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "invoice_seller_id_idx" ON "invoices" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "invoice_status_idx" ON "invoices" USING btree ("status");--> statement-breakpoint
CREATE INDEX "live_seller_id_idx" ON "live_sessions" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "live_status_idx" ON "live_sessions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "item_order_id_idx" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "item_variant_id_idx" ON "order_items" USING btree ("variant_id");--> statement-breakpoint
CREATE INDEX "order_buyer_id_idx" ON "orders" USING btree ("buyer_id");--> statement-breakpoint
CREATE INDEX "order_seller_id_idx" ON "orders" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "order_number_idx" ON "orders" USING btree ("order_number");--> statement-breakpoint
CREATE INDEX "order_status_idx" ON "orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "order_invoice_number_idx" ON "orders" USING btree ("invoice_number");--> statement-breakpoint
CREATE INDEX "attribute_name_idx" ON "product_attributes" USING btree ("name");--> statement-breakpoint
CREATE INDEX "marketplace_category_parent_id_idx" ON "product_categories" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "marketplace_category_slug_idx" ON "product_categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "marketplace_category_active_idx" ON "product_categories" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "review_product_id_idx" ON "product_reviews" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "review_buyer_id_idx" ON "product_reviews" USING btree ("buyer_id");--> statement-breakpoint
CREATE INDEX "review_rating_idx" ON "product_reviews" USING btree ("rating");--> statement-breakpoint
CREATE INDEX "variant_product_id_idx" ON "product_variants" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "variant_sku_idx" ON "product_variants" USING btree ("sku");--> statement-breakpoint
CREATE INDEX "variant_active_idx" ON "product_variants" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "product_seller_id_idx" ON "products" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "product_category_id_idx" ON "products" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "product_slug_idx" ON "products" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "product_sku_idx" ON "products" USING btree ("sku");--> statement-breakpoint
CREATE INDEX "product_status_idx" ON "products" USING btree ("status");--> statement-breakpoint
CREATE INDEX "product_visibility_idx" ON "products" USING btree ("visibility");--> statement-breakpoint
CREATE INDEX "product_featured_idx" ON "products" USING btree ("is_featured");--> statement-breakpoint
CREATE INDEX "product_rating_idx" ON "products" USING btree ("average_rating");--> statement-breakpoint
CREATE INDEX "sponsored_product_id_idx" ON "sponsored_products" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "sponsored_seller_id_idx" ON "sponsored_products" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "sponsored_status_idx" ON "sponsored_products" USING btree ("status");--> statement-breakpoint
CREATE INDEX "movement_warehouse_id_idx" ON "stock_movements" USING btree ("warehouse_id");--> statement-breakpoint
CREATE INDEX "movement_variant_id_idx" ON "stock_movements" USING btree ("variant_id");--> statement-breakpoint
CREATE INDEX "movement_type_idx" ON "stock_movements" USING btree ("type");--> statement-breakpoint
CREATE INDEX "movement_created_at_idx" ON "stock_movements" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "stock_warehouse_id_idx" ON "warehouse_stock" USING btree ("warehouse_id");--> statement-breakpoint
CREATE INDEX "stock_variant_id_idx" ON "warehouse_stock" USING btree ("variant_id");--> statement-breakpoint
CREATE INDEX "warehouse_seller_id_idx" ON "warehouses" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "warehouse_default_idx" ON "warehouses" USING btree ("is_default");--> statement-breakpoint
CREATE INDEX "ban_group_id_idx" ON "banned_members" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "ban_user_id_idx" ON "banned_members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_group_user_ban" ON "banned_members" USING btree ("group_id","user_id");--> statement-breakpoint
CREATE INDEX "business_group_id_idx" ON "business_group_settings" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "business_paid_idx" ON "business_group_settings" USING btree ("is_paid");--> statement-breakpoint
CREATE INDEX "announcement_group_id_idx" ON "group_announcements" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "announcement_active_idx" ON "group_announcements" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "category_slug_idx" ON "group_categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "category_active_idx" ON "group_categories" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "invite_group_id_idx" ON "group_invites" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "invite_user_id_idx" ON "group_invites" USING btree ("invited_user");--> statement-breakpoint
CREATE INDEX "invite_status_idx" ON "group_invites" USING btree ("status");--> statement-breakpoint
CREATE INDEX "invite_token_idx" ON "group_invites" USING btree ("token");--> statement-breakpoint
CREATE INDEX "request_group_id_idx" ON "group_join_requests" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "request_user_id_idx" ON "group_join_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "request_status_idx" ON "group_join_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "member_group_id_idx" ON "group_members" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "member_user_id_idx" ON "group_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "member_role_idx" ON "group_members" USING btree ("role");--> statement-breakpoint
CREATE INDEX "member_status_idx" ON "group_members" USING btree ("status");--> statement-breakpoint
CREATE INDEX "moderation_group_id_idx" ON "group_moderation_logs" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "moderation_moderator_id_idx" ON "group_moderation_logs" USING btree ("moderator_id");--> statement-breakpoint
CREATE INDEX "moderation_action_idx" ON "group_moderation_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "comment_post_id_idx" ON "group_post_comments" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "comment_author_id_idx" ON "group_post_comments" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "comment_parent_id_idx" ON "group_post_comments" USING btree ("parent_comment_id");--> statement-breakpoint
CREATE INDEX "engagement_post_id_idx" ON "group_post_engagement" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "engagement_user_id_idx" ON "group_post_engagement" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "post_group_id_idx" ON "group_posts" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "post_author_id_idx" ON "group_posts" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "post_status_idx" ON "group_posts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "post_pinned_idx" ON "group_posts" USING btree ("is_pinned");--> statement-breakpoint
CREATE INDEX "post_created_at_idx" ON "group_posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "recommendation_user_id_idx" ON "group_recommendations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "recommendation_group_id_idx" ON "group_recommendations" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "recommendation_score_idx" ON "group_recommendations" USING btree ("score");--> statement-breakpoint
CREATE INDEX "subscription_group_id_idx" ON "group_subscriptions" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "subscription_user_id_idx" ON "group_subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "subscription_status_idx" ON "group_subscriptions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "group_owner_id_idx" ON "groups" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "group_slug_idx" ON "groups" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "group_type_idx" ON "groups" USING btree ("type");--> statement-breakpoint
CREATE INDEX "group_category_idx" ON "groups" USING btree ("category");--> statement-breakpoint
CREATE INDEX "group_active_idx" ON "groups" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "group_featured_idx" ON "groups" USING btree ("is_featured");--> statement-breakpoint
CREATE INDEX "group_business_idx" ON "groups" USING btree ("is_business");--> statement-breakpoint
CREATE INDEX "trending_group_id_idx" ON "trending_groups" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "trending_score_idx" ON "trending_groups" USING btree ("score");--> statement-breakpoint
CREATE INDEX "trending_rank_idx" ON "trending_groups" USING btree ("rank");--> statement-breakpoint
CREATE INDEX "stories_author_id_idx" ON "stories" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "stories_story_group_id_idx" ON "stories" USING btree ("story_group_id");--> statement-breakpoint
CREATE INDEX "stories_expires_at_idx" ON "stories" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "stories_created_at_idx" ON "stories" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "story_analytics_story_group_id_idx" ON "story_analytics" USING btree ("story_group_id");--> statement-breakpoint
CREATE INDEX "story_analytics_date_idx" ON "story_analytics" USING btree ("date");--> statement-breakpoint
CREATE INDEX "story_cleanup_queue_expires_at_idx" ON "story_cleanup_queue" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "story_cleanup_queue_status_idx" ON "story_cleanup_queue" USING btree ("status");--> statement-breakpoint
CREATE INDEX "story_groups_user_id_idx" ON "story_groups" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "story_groups_last_story_at_idx" ON "story_groups" USING btree ("last_story_at");--> statement-breakpoint
CREATE INDEX "story_shares_story_id_idx" ON "story_shares" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "story_shares_shared_by_idx" ON "story_shares" USING btree ("shared_by");--> statement-breakpoint
CREATE INDEX "story_viewers_story_id_idx" ON "story_viewers" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "story_viewers_viewer_id_idx" ON "story_viewers" USING btree ("viewer_id");--> statement-breakpoint
CREATE INDEX "story_viewers_story_viewer_idx" ON "story_viewers" USING btree ("story_id","viewer_id");--> statement-breakpoint
CREATE INDEX "idx_business_analytics_business_id" ON "business_analytics" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "idx_business_analytics_date" ON "business_analytics" USING btree ("date");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_business_analytics_business_date" ON "business_analytics" USING btree ("business_id","date");--> statement-breakpoint
CREATE INDEX "idx_business_audit_logs_user_id" ON "business_audit_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_business_audit_logs_business_id" ON "business_audit_logs" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "idx_business_audit_logs_action" ON "business_audit_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "idx_business_audit_logs_entity_type" ON "business_audit_logs" USING btree ("entity_type");--> statement-breakpoint
CREATE INDEX "idx_business_audit_logs_created_at" ON "business_audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_business_profiles_user_id" ON "business_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_business_profiles_business_name" ON "business_profiles" USING btree ("business_name");--> statement-breakpoint
CREATE INDEX "idx_business_profiles_status" ON "business_profiles" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_business_profiles_is_verified" ON "business_profiles" USING btree ("is_verified");--> statement-breakpoint
CREATE INDEX "idx_business_profiles_tax_id" ON "business_profiles" USING btree ("tax_id");--> statement-breakpoint
CREATE INDEX "idx_business_settings_business_id" ON "business_settings" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "idx_business_team_members_business_id" ON "business_team_members" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "idx_business_team_members_user_id" ON "business_team_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_business_team_members_business_role" ON "business_team_members" USING btree ("business_role");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_business_team_members_business_user" ON "business_team_members" USING btree ("business_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_verification_documents_verification_request_id" ON "verification_documents" USING btree ("verification_request_id");--> statement-breakpoint
CREATE INDEX "idx_verification_documents_business_id" ON "verification_documents" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "idx_verification_documents_document_type" ON "verification_documents" USING btree ("document_type");--> statement-breakpoint
CREATE INDEX "idx_verification_requests_business_id" ON "verification_requests" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "idx_verification_requests_status" ON "verification_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_verification_requests_submitted_at" ON "verification_requests" USING btree ("submitted_at");--> statement-breakpoint
CREATE INDEX "idx_verified_badges_business_id" ON "verified_badges" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "idx_verified_badges_badge_type" ON "verified_badges" USING btree ("badge_type");--> statement-breakpoint
CREATE INDEX "idx_verified_badges_is_active" ON "verified_badges" USING btree ("is_active");