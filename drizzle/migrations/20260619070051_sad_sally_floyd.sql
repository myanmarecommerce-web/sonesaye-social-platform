CREATE TYPE "public"."friendship_status" AS ENUM('pending', 'accepted', 'blocked', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."relationship_type" AS ENUM('friend', 'following', 'blocked');--> statement-breakpoint
CREATE TABLE "friendships" (
	"id" text PRIMARY KEY NOT NULL,
	"requester_id" text NOT NULL,
	"recipient_id" text NOT NULL,
	"status" "friendship_status" DEFAULT 'pending' NOT NULL,
	"requested_at" timestamp DEFAULT now() NOT NULL,
	"responded_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "relationships" (
	"id" text PRIMARY KEY NOT NULL,
	"follower_id" text NOT NULL,
	"following_id" text NOT NULL,
	"type" "relationship_type" DEFAULT 'following' NOT NULL,
	"is_active" boolean DEFAULT true,
	"is_muted" boolean DEFAULT false,
	"is_notifications_disabled" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"full_name" varchar(255),
	"bio" text,
	"website" varchar(255),
	"location" varchar(255),
	"birth_date" timestamp,
	"avatar_url" text,
	"cover_image_url" text,
	"total_posts" integer DEFAULT 0,
	"total_followers" integer DEFAULT 0,
	"total_following" integer DEFAULT 0,
	"total_friends" integer DEFAULT 0,
	"is_public" boolean DEFAULT true,
	"is_verified" boolean DEFAULT false,
	"is_business" boolean DEFAULT false,
	"bio_metadata" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_requester_id_users_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_follower_id_users_id_fk" FOREIGN KEY ("follower_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_following_id_users_id_fk" FOREIGN KEY ("following_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_friendships_requester_id" ON "friendships" USING btree ("requester_id");--> statement-breakpoint
CREATE INDEX "idx_friendships_recipient_id" ON "friendships" USING btree ("recipient_id");--> statement-breakpoint
CREATE INDEX "idx_friendships_status" ON "friendships" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_friendships_unique" ON "friendships" USING btree ("requester_id","recipient_id");--> statement-breakpoint
CREATE INDEX "idx_relationships_follower_id" ON "relationships" USING btree ("follower_id");--> statement-breakpoint
CREATE INDEX "idx_relationships_following_id" ON "relationships" USING btree ("following_id");--> statement-breakpoint
CREATE INDEX "idx_relationships_type" ON "relationships" USING btree ("type");--> statement-breakpoint
CREATE INDEX "idx_relationships_is_active" ON "relationships" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_relationships_unique" ON "relationships" USING btree ("follower_id","following_id");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_user_profiles_user_id" ON "user_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_user_profiles_is_public" ON "user_profiles" USING btree ("is_public");--> statement-breakpoint
CREATE INDEX "idx_user_profiles_is_verified" ON "user_profiles" USING btree ("is_verified");--> statement-breakpoint
CREATE INDEX "idx_user_profiles_is_business" ON "user_profiles" USING btree ("is_business");