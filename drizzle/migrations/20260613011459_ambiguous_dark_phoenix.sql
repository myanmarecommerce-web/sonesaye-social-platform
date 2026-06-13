CREATE TYPE "public"."account_type" AS ENUM('asset', 'liability', 'equity', 'revenue', 'expense');--> statement-breakpoint
CREATE TYPE "public"."customer_status" AS ENUM('active', 'inactive', 'prospect', 'lost');--> statement-breakpoint
CREATE TYPE "public"."inventory_status" AS ENUM('in_stock', 'low_stock', 'out_of_stock', 'discontinued');--> statement-breakpoint
CREATE TYPE "public"."lead_status" AS ENUM('new', 'contacted', 'qualified', 'converted', 'lost');--> statement-breakpoint
CREATE TYPE "public"."transaction_type" AS ENUM('income', 'expense', 'transfer');--> statement-breakpoint
CREATE TABLE "accounting_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"type" "account_type" NOT NULL,
	"balance" numeric(12, 2) DEFAULT '0',
	"description" text,
	"is_active" boolean DEFAULT true,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "idx_accounts_user_code" UNIQUE("user_id","code")
);
--> statement-breakpoint
CREATE TABLE "analytics_business_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" timestamp NOT NULL,
	"total_revenue" numeric(12, 2) DEFAULT '0',
	"total_expenses" numeric(12, 2) DEFAULT '0',
	"total_orders" integer DEFAULT 0,
	"total_customers" integer DEFAULT 0,
	"average_order_value" numeric(12, 2) DEFAULT '0',
	"conversion_rate" numeric(5, 2) DEFAULT '0',
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "crm_customer_activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"activity_type" text NOT NULL,
	"description" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "analytics_customer_analytics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"date" timestamp NOT NULL,
	"purchases" integer DEFAULT 0,
	"revenue" numeric(12, 2) DEFAULT '0',
	"last_purchase_date" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "crm_customer_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"content" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "crm_customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"address" text,
	"city" text,
	"state" text,
	"country" text,
	"postal_code" text,
	"status" "customer_status" DEFAULT 'active',
	"segment" text,
	"total_purchases" numeric(12, 2) DEFAULT '0',
	"total_spent" numeric(12, 2) DEFAULT '0',
	"last_purchase_date" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "inventory_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"warehouse_id" uuid,
	"quantity" integer DEFAULT 0,
	"reorder_level" integer DEFAULT 10,
	"reorder_quantity" integer DEFAULT 50,
	"status" "inventory_status" DEFAULT 'in_stock',
	"last_restock_date" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "accounting_journal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" timestamp NOT NULL,
	"description" text,
	"reference" text,
	"total_debit" numeric(12, 2) DEFAULT '0',
	"total_credit" numeric(12, 2) DEFAULT '0',
	"status" text DEFAULT 'draft',
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "accounting_journal_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"journal_entry_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"debit" numeric(12, 2) DEFAULT '0',
	"credit" numeric(12, 2) DEFAULT '0',
	"description" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "crm_leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"company" text,
	"status" "lead_status" DEFAULT 'new',
	"source" text,
	"notes" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "analytics_product_analytics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"date" timestamp NOT NULL,
	"views" integer DEFAULT 0,
	"clicks" integer DEFAULT 0,
	"purchases" integer DEFAULT 0,
	"revenue" numeric(12, 2) DEFAULT '0',
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sales_order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price" numeric(12, 2) NOT NULL,
	"total_price" numeric(12, 2) NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sales_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"customer_id" uuid,
	"order_number" text NOT NULL,
	"total_amount" numeric(12, 2) DEFAULT '0',
	"tax_amount" numeric(12, 2) DEFAULT '0',
	"discount_amount" numeric(12, 2) DEFAULT '0',
	"status" text DEFAULT 'pending',
	"order_date" timestamp DEFAULT now(),
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "idx_sales_orders_number" UNIQUE("user_id","order_number")
);
--> statement-breakpoint
CREATE TABLE "inventory_stock_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inventory_id" uuid NOT NULL,
	"movement_type" text NOT NULL,
	"quantity" integer NOT NULL,
	"reason" text,
	"reference" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "accounting_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" "transaction_type" NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"description" text,
	"category" text,
	"date" timestamp NOT NULL,
	"reference" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "inventory_warehouses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"city" text,
	"state" text,
	"country" text,
	"capacity" integer,
	"current_utilization" integer DEFAULT 0,
	"is_default" boolean DEFAULT false,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "idx_warehouses_user_default" UNIQUE("user_id","is_default")
);
--> statement-breakpoint
CREATE INDEX "idx_accounts_user_id" ON "accounting_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_accounts_type" ON "accounting_accounts" USING btree ("type");--> statement-breakpoint
CREATE INDEX "idx_business_metrics_user_id" ON "analytics_business_metrics" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_business_metrics_date" ON "analytics_business_metrics" USING btree ("date");--> statement-breakpoint
CREATE INDEX "idx_customer_activity_customer_id" ON "crm_customer_activity" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "idx_customer_activity_type" ON "crm_customer_activity" USING btree ("activity_type");--> statement-breakpoint
CREATE INDEX "idx_customer_analytics_user_id" ON "analytics_customer_analytics" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_customer_analytics_customer_id" ON "analytics_customer_analytics" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "idx_customer_analytics_date" ON "analytics_customer_analytics" USING btree ("date");--> statement-breakpoint
CREATE INDEX "idx_customer_notes_customer_id" ON "crm_customer_notes" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "idx_customers_user_id" ON "crm_customers" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_customers_email" ON "crm_customers" USING btree ("email");--> statement-breakpoint
CREATE INDEX "idx_customers_status" ON "crm_customers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_inventory_user_id" ON "inventory_items" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_inventory_product_id" ON "inventory_items" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_inventory_warehouse_id" ON "inventory_items" USING btree ("warehouse_id");--> statement-breakpoint
CREATE INDEX "idx_inventory_status" ON "inventory_items" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_journal_entries_user_id" ON "accounting_journal_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_journal_entries_date" ON "accounting_journal_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "idx_journal_entries_status" ON "accounting_journal_entries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_journal_lines_journal_entry_id" ON "accounting_journal_lines" USING btree ("journal_entry_id");--> statement-breakpoint
CREATE INDEX "idx_leads_user_id" ON "crm_leads" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_leads_status" ON "crm_leads" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_leads_email" ON "crm_leads" USING btree ("email");--> statement-breakpoint
CREATE INDEX "idx_product_analytics_user_id" ON "analytics_product_analytics" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_product_analytics_product_id" ON "analytics_product_analytics" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_product_analytics_date" ON "analytics_product_analytics" USING btree ("date");--> statement-breakpoint
CREATE INDEX "idx_sales_order_items_order_id" ON "sales_order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_sales_orders_user_id" ON "sales_orders" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_sales_orders_customer_id" ON "sales_orders" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "idx_sales_orders_status" ON "sales_orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_stock_movements_inventory_id" ON "inventory_stock_movements" USING btree ("inventory_id");--> statement-breakpoint
CREATE INDEX "idx_transactions_user_id" ON "accounting_transactions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_transactions_type" ON "accounting_transactions" USING btree ("type");--> statement-breakpoint
CREATE INDEX "idx_transactions_date" ON "accounting_transactions" USING btree ("date");--> statement-breakpoint
CREATE INDEX "idx_warehouses_user_id" ON "inventory_warehouses" USING btree ("user_id");