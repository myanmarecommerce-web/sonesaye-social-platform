CREATE TABLE "live_shopping_purchases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"pinned_product_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price" numeric(12, 2) NOT NULL,
	"total_price" numeric(12, 2) NOT NULL,
	"currency" varchar(10) DEFAULT 'MMK',
	"payment_status" varchar(50) DEFAULT 'pending',
	"order_status" varchar(50) DEFAULT 'confirmed',
	"shipping_address" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "pinned_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"host_id" uuid NOT NULL,
	"pinned_at" timestamp NOT NULL,
	"unpinned_at" timestamp,
	"is_active" boolean DEFAULT true,
	"display_order" integer DEFAULT 0,
	"is_primary" boolean DEFAULT false,
	"product_snapshot" jsonb,
	"impressions" integer DEFAULT 0,
	"clicks" integer DEFAULT 0,
	"purchases" integer DEFAULT 0,
	"total_revenue" numeric(12, 2) DEFAULT '0',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sales_activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"activity_type" varchar(50) NOT NULL,
	"product_id" uuid,
	"pinned_product_id" uuid,
	"buyer_id" uuid,
	"quantity" integer,
	"amount" numeric(12, 2),
	"display_name" varchar(255),
	"display_image" text,
	"is_public" boolean DEFAULT true,
	"is_notifiable" boolean DEFAULT false,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "stock_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"pinned_product_id" uuid NOT NULL,
	"previous_stock" integer NOT NULL,
	"new_stock" integer NOT NULL,
	"change_quantity" integer NOT NULL,
	"change_reason" varchar(50) NOT NULL,
	"related_purchase_id" uuid,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "live_shopping_purchases" ADD CONSTRAINT "live_shopping_purchases_session_id_live_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."live_sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_purchases" ADD CONSTRAINT "live_shopping_purchases_pinned_product_id_pinned_products_id_fk" FOREIGN KEY ("pinned_product_id") REFERENCES "public"."pinned_products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pinned_products" ADD CONSTRAINT "pinned_products_session_id_live_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."live_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pinned_products" ADD CONSTRAINT "pinned_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_activity_log" ADD CONSTRAINT "sales_activity_log_session_id_live_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."live_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_activity_log" ADD CONSTRAINT "sales_activity_log_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_activity_log" ADD CONSTRAINT "sales_activity_log_pinned_product_id_pinned_products_id_fk" FOREIGN KEY ("pinned_product_id") REFERENCES "public"."pinned_products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_snapshots" ADD CONSTRAINT "stock_snapshots_session_id_live_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."live_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_snapshots" ADD CONSTRAINT "stock_snapshots_pinned_product_id_pinned_products_id_fk" FOREIGN KEY ("pinned_product_id") REFERENCES "public"."pinned_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_snapshots" ADD CONSTRAINT "stock_snapshots_related_purchase_id_live_shopping_purchases_id_fk" FOREIGN KEY ("related_purchase_id") REFERENCES "public"."live_shopping_purchases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "live_purchase_session_id_idx" ON "live_shopping_purchases" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "live_purchase_pinned_product_id_idx" ON "live_shopping_purchases" USING btree ("pinned_product_id");--> statement-breakpoint
CREATE INDEX "live_purchase_buyer_id_idx" ON "live_shopping_purchases" USING btree ("buyer_id");--> statement-breakpoint
CREATE INDEX "live_purchase_payment_status_idx" ON "live_shopping_purchases" USING btree ("payment_status");--> statement-breakpoint
CREATE INDEX "live_purchase_order_status_idx" ON "live_shopping_purchases" USING btree ("order_status");--> statement-breakpoint
CREATE INDEX "pinned_session_id_idx" ON "pinned_products" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "pinned_product_id_idx" ON "pinned_products" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "pinned_host_id_idx" ON "pinned_products" USING btree ("host_id");--> statement-breakpoint
CREATE INDEX "pinned_is_active_idx" ON "pinned_products" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "pinned_is_primary_idx" ON "pinned_products" USING btree ("is_primary");--> statement-breakpoint
CREATE INDEX "activity_session_id_idx" ON "sales_activity_log" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "activity_type_idx" ON "sales_activity_log" USING btree ("activity_type");--> statement-breakpoint
CREATE INDEX "activity_is_public_idx" ON "sales_activity_log" USING btree ("is_public");--> statement-breakpoint
CREATE INDEX "activity_created_at_idx" ON "sales_activity_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "stock_snapshot_session_id_idx" ON "stock_snapshots" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "stock_snapshot_pinned_product_id_idx" ON "stock_snapshots" USING btree ("pinned_product_id");--> statement-breakpoint
CREATE INDEX "stock_snapshot_change_reason_idx" ON "stock_snapshots" USING btree ("change_reason");