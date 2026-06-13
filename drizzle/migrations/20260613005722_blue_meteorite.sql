CREATE TYPE "public"."search_content_type" AS ENUM('post', 'product', 'group', 'page', 'video', 'live_shopping', 'creator_content', 'arts_culture');--> statement-breakpoint
CREATE TYPE "public"."search_query_type" AS ENUM('keyword', 'semantic', 'hybrid', 'suggestion');--> statement-breakpoint
CREATE TABLE "search_analytics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" timestamp NOT NULL,
	"total_queries" integer DEFAULT 0,
	"unique_users" integer DEFAULT 0,
	"average_results_per_query" numeric(5, 2),
	"average_response_time" numeric(8, 2),
	"click_through_rate" numeric(5, 2),
	"top_queries" jsonb,
	"top_results" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query_hash" varchar(255) NOT NULL,
	"query" text NOT NULL,
	"results" jsonb NOT NULL,
	"summary" text,
	"recommendations" jsonb,
	"expires_at" timestamp NOT NULL,
	"hit_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "search_cache_query_hash_unique" UNIQUE("query_hash")
);
--> statement-breakpoint
CREATE TABLE "search_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"description" text,
	"icon" text,
	"order" integer DEFAULT 0,
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "search_categories_name_unique" UNIQUE("name"),
	CONSTRAINT "search_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "search_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query_id" uuid NOT NULL,
	"user_id" uuid,
	"result_id" uuid NOT NULL,
	"rating" integer,
	"relevant" boolean,
	"comment" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_filters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"query" text NOT NULL,
	"filters" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"query" text NOT NULL,
	"results_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_index" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content_type" "search_content_type" NOT NULL,
	"content_id" uuid NOT NULL,
	"title" varchar(500) NOT NULL,
	"description" text,
	"content" text,
	"keywords" text,
	"embedding" text,
	"embedding_model" varchar(50) DEFAULT 'text-embedding-3-small',
	"metadata" jsonb,
	"popularity" integer DEFAULT 0,
	"engagement" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"indexed_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_indexing_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_type" varchar(50) NOT NULL,
	"content_type" "search_content_type",
	"status" varchar(50) DEFAULT 'pending',
	"total_items" integer DEFAULT 0,
	"processed_items" integer DEFAULT 0,
	"failed_items" integer DEFAULT 0,
	"error_message" text,
	"started_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_queries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"query" text NOT NULL,
	"query_type" "search_query_type" DEFAULT 'keyword',
	"results_count" integer DEFAULT 0,
	"response_time" integer,
	"clicked_result_id" uuid,
	"clicked_position" integer,
	"successful" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_ranking_models" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"version" integer NOT NULL,
	"description" text,
	"weights" jsonb,
	"active" boolean DEFAULT false,
	"accuracy" numeric(5, 2),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_rankings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query_id" uuid NOT NULL,
	"index_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"relevance_score" numeric(5, 3),
	"engagement_score" numeric(5, 3),
	"recency_score" numeric(5, 3),
	"popularity_score" numeric(5, 3),
	"personalization_score" numeric(5, 3),
	"total_score" numeric(5, 3),
	"clicked" boolean DEFAULT false,
	"clicked_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "search_suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query" varchar(255) NOT NULL,
	"frequency" integer DEFAULT 1,
	"category" varchar(50),
	"trending" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "search_suggestions_query_unique" UNIQUE("query")
);
--> statement-breakpoint
CREATE INDEX "idx_search_analytics_date" ON "search_analytics" USING btree ("date");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_search_cache_query_hash" ON "search_cache" USING btree ("query_hash");--> statement-breakpoint
CREATE INDEX "idx_search_cache_expires_at" ON "search_cache" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "idx_search_cache_hit_count" ON "search_cache" USING btree ("hit_count");--> statement-breakpoint
CREATE INDEX "idx_search_category_name" ON "search_categories" USING btree ("name");--> statement-breakpoint
CREATE INDEX "idx_search_category_slug" ON "search_categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "idx_search_feedback_query_id" ON "search_feedback" USING btree ("query_id");--> statement-breakpoint
CREATE INDEX "idx_search_feedback_user_id" ON "search_feedback" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_search_feedback_result_id" ON "search_feedback" USING btree ("result_id");--> statement-breakpoint
CREATE INDEX "idx_search_filters_user" ON "search_filters" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_search_history_user_id" ON "search_history" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_search_history_text" ON "search_history" USING btree ("query");--> statement-breakpoint
CREATE INDEX "idx_search_history_created_at" ON "search_history" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_search_index_content_type" ON "search_index" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "idx_search_index_content_id" ON "search_index" USING btree ("content_id");--> statement-breakpoint
CREATE INDEX "idx_search_index_title" ON "search_index" USING btree ("title");--> statement-breakpoint
CREATE INDEX "idx_search_index_popularity" ON "search_index" USING btree ("popularity");--> statement-breakpoint
CREATE INDEX "idx_search_index_engagement" ON "search_index" USING btree ("engagement");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_search_index_content_type_id" ON "search_index" USING btree ("content_type","content_id");--> statement-breakpoint
CREATE INDEX "idx_indexing_job_type" ON "search_indexing_jobs" USING btree ("job_type");--> statement-breakpoint
CREATE INDEX "idx_indexing_job_status" ON "search_indexing_jobs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_indexing_job_content_type" ON "search_indexing_jobs" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "idx_search_queries_user_id" ON "search_queries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_search_queries_text" ON "search_queries" USING btree ("query");--> statement-breakpoint
CREATE INDEX "idx_search_queries_created_at" ON "search_queries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_ranking_model_name" ON "search_ranking_models" USING btree ("name");--> statement-breakpoint
CREATE INDEX "idx_ranking_model_active" ON "search_ranking_models" USING btree ("active");--> statement-breakpoint
CREATE INDEX "idx_search_rankings_query_id" ON "search_rankings" USING btree ("query_id");--> statement-breakpoint
CREATE INDEX "idx_search_rankings_index_id" ON "search_rankings" USING btree ("index_id");--> statement-breakpoint
CREATE INDEX "idx_search_rankings_rank_pos" ON "search_rankings" USING btree ("rank");--> statement-breakpoint
CREATE INDEX "idx_search_rankings_total_score" ON "search_rankings" USING btree ("total_score");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_search_suggestions_query" ON "search_suggestions" USING btree ("query");--> statement-breakpoint
CREATE INDEX "idx_search_suggestions_frequency" ON "search_suggestions" USING btree ("frequency");--> statement-breakpoint
CREATE INDEX "idx_search_suggestions_trending" ON "search_suggestions" USING btree ("trending");