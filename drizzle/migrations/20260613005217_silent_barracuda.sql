CREATE TYPE "public"."ai_content_type" AS ENUM('post', 'product', 'group', 'page', 'video', 'news', 'creator_content', 'arts_culture');--> statement-breakpoint
CREATE TYPE "public"."ai_message_type" AS ENUM('text', 'recommendation', 'product_suggestion', 'content_discovery', 'platform_guidance');--> statement-breakpoint
CREATE TYPE "public"."ai_recommendation_type" AS ENUM('product', 'group', 'page', 'post', 'video', 'creator', 'content');--> statement-breakpoint
CREATE TYPE "public"."ai_search_type" AS ENUM('search', 'summarize', 'recommend', 'compare', 'explain');--> statement-breakpoint
CREATE TABLE "ai_admin_monitoring" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_type" varchar(100) NOT NULL,
	"event_data" jsonb,
	"severity" varchar(20) DEFAULT 'info',
	"resolved" boolean DEFAULT false,
	"resolved_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_assistant_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"avatar_url" text,
	"bio" text,
	"system_prompt" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "ai_assistant_accounts_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "ai_assistant_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"assistant_id" uuid NOT NULL,
	"title" varchar(255),
	"context" jsonb,
	"last_message_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_assistant_knowledge_base" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category" varchar(100) NOT NULL,
	"topic" varchar(255) NOT NULL,
	"content" text NOT NULL,
	"embedding" text,
	"embedding_model" varchar(50) DEFAULT 'text-embedding-3-small',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_assistant_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"message_type" "ai_message_type" DEFAULT 'text',
	"content" text NOT NULL,
	"metadata" jsonb,
	"tokens" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_assistant_recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"message_id" uuid,
	"recommendation_type" "ai_recommendation_type" NOT NULL,
	"target_id" uuid NOT NULL,
	"target_data" jsonb,
	"relevance_score" numeric(3, 2),
	"clicked" boolean DEFAULT false,
	"clicked_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_marketplace_recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"recommendation_type" varchar(50) NOT NULL,
	"relevance_score" numeric(3, 2),
	"clicked" boolean DEFAULT false,
	"purchased" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_prompt_management" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"category" varchar(100) NOT NULL,
	"prompt" text NOT NULL,
	"version" integer DEFAULT 1,
	"active" boolean DEFAULT true,
	"parameters" jsonb,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "ai_prompt_management_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "ai_search_index" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content_type" "ai_content_type" NOT NULL,
	"content_id" uuid NOT NULL,
	"title" varchar(255),
	"description" text,
	"content" text,
	"embedding" text,
	"embedding_model" varchar(50) DEFAULT 'text-embedding-3-small',
	"metadata" jsonb,
	"indexed_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_search_queries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"query" text NOT NULL,
	"query_type" "ai_search_type" DEFAULT 'search',
	"results_count" integer,
	"clicked_result_id" uuid,
	"response_time" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_search_rankings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query_id" uuid NOT NULL,
	"result_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"relevance_score" numeric(3, 2),
	"clicked" boolean DEFAULT false,
	"clicked_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ai_search_results_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query_hash" varchar(255) NOT NULL,
	"query" text NOT NULL,
	"results" jsonb NOT NULL,
	"summary" text,
	"recommendations" jsonb,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "ai_search_results_cache_query_hash_unique" UNIQUE("query_hash")
);
--> statement-breakpoint
CREATE TABLE "ai_usage_analytics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"feature_type" varchar(100) NOT NULL,
	"action_type" varchar(100) NOT NULL,
	"tokens_used" integer,
	"response_time" integer,
	"success" boolean DEFAULT true,
	"error_message" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX "idx_admin_monitoring_event" ON "ai_admin_monitoring" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "idx_admin_monitoring_severity" ON "ai_admin_monitoring" USING btree ("severity");--> statement-breakpoint
CREATE INDEX "idx_ai_assistant_user" ON "ai_assistant_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_ai_conversations_user" ON "ai_assistant_conversations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_ai_conversations_assistant" ON "ai_assistant_conversations" USING btree ("assistant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_ai_conversations_user_assistant" ON "ai_assistant_conversations" USING btree ("user_id","assistant_id");--> statement-breakpoint
CREATE INDEX "idx_ai_knowledge_category" ON "ai_assistant_knowledge_base" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_ai_knowledge_topic" ON "ai_assistant_knowledge_base" USING btree ("topic");--> statement-breakpoint
CREATE INDEX "idx_ai_messages_conversation" ON "ai_assistant_messages" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_ai_messages_sender" ON "ai_assistant_messages" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "idx_ai_recommendations_conversation" ON "ai_assistant_recommendations" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_ai_recommendations_message" ON "ai_assistant_recommendations" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "idx_ai_recommendations_target" ON "ai_assistant_recommendations" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "idx_marketplace_rec_user" ON "ai_marketplace_recommendations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_marketplace_rec_product" ON "ai_marketplace_recommendations" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_prompt_name" ON "ai_prompt_management" USING btree ("name");--> statement-breakpoint
CREATE INDEX "idx_prompt_category" ON "ai_prompt_management" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_prompt_active" ON "ai_prompt_management" USING btree ("active");--> statement-breakpoint
CREATE INDEX "idx_search_content_type" ON "ai_search_index" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "idx_search_content_id" ON "ai_search_index" USING btree ("content_id");--> statement-breakpoint
CREATE INDEX "idx_search_title" ON "ai_search_index" USING btree ("title");--> statement-breakpoint
CREATE INDEX "idx_search_queries_user" ON "ai_search_queries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_search_queries_query" ON "ai_search_queries" USING btree ("query");--> statement-breakpoint
CREATE INDEX "idx_search_rankings_query" ON "ai_search_rankings" USING btree ("query_id");--> statement-breakpoint
CREATE INDEX "idx_search_rankings_result" ON "ai_search_rankings" USING btree ("result_id");--> statement-breakpoint
CREATE INDEX "idx_search_cache_hash" ON "ai_search_results_cache" USING btree ("query_hash");--> statement-breakpoint
CREATE INDEX "idx_search_cache_expires" ON "ai_search_results_cache" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "idx_usage_analytics_user" ON "ai_usage_analytics" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_usage_analytics_feature" ON "ai_usage_analytics" USING btree ("feature_type");--> statement-breakpoint
CREATE INDEX "idx_usage_analytics_action" ON "ai_usage_analytics" USING btree ("action_type");