CREATE TYPE "public"."building_status" AS ENUM('brick', 'plastered');--> statement-breakpoint
CREATE TYPE "public"."space_type" AS ENUM('reception', 'bedroom', 'bath', 'kitchen', 'corridor', 'balcony');--> statement-breakpoint
CREATE TYPE "public"."tier" AS ENUM('eco', 'mid', 'lux');--> statement-breakpoint
CREATE TYPE "public"."unit" AS ENUM('م²', 'م ط', 'نقطة', 'عدد', 'طقم');--> statement-breakpoint
CREATE TABLE "catalog_items" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"unit" "unit" NOT NULL,
	"labor" numeric(12, 2) NOT NULL,
	"waste" numeric(5, 4) DEFAULT 0 NOT NULL,
	"pack_size" numeric(8, 3),
	"pack_name" text,
	"group_name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "catalog_items_labor_check" CHECK ("catalog_items"."labor" >= 0),
	CONSTRAINT "catalog_items_waste_check" CHECK ("catalog_items"."waste" >= 0 and "catalog_items"."waste" < 1),
	CONSTRAINT "catalog_items_pack_check" CHECK ("catalog_items"."pack_size" is null or "catalog_items"."pack_size" > 0)
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"valid_from" date NOT NULL,
	"valid_days" smallint DEFAULT 30 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prices_price_check" CHECK ("prices"."price" > 0),
	CONSTRAINT "prices_valid_days_check" CHECK ("prices"."valid_days" > 0)
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_key" text NOT NULL,
	"tier" "tier" NOT NULL,
	"name" text NOT NULL,
	"supplier_id" uuid NOT NULL,
	"swatch_color" text,
	"swatch_size" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"floor" text DEFAULT '' NOT NULL,
	"height" numeric(4, 2) NOT NULL,
	"status" "building_status" NOT NULL,
	"level" "tier" NOT NULL,
	"budget" integer NOT NULL,
	"reserve" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_height_check" CHECK ("projects"."height" > 0),
	CONSTRAINT "projects_budget_check" CHECK ("projects"."budget" >= 0)
);
--> statement-breakpoint
CREATE TABLE "space_selections" (
	"space_id" uuid NOT NULL,
	"item_key" text NOT NULL,
	"tier" "tier" NOT NULL,
	CONSTRAINT "space_selections_space_id_item_key_pk" PRIMARY KEY("space_id","item_key")
);
--> statement-breakpoint
CREATE TABLE "spaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"type" "space_type" NOT NULL,
	"name" text NOT NULL,
	"length" numeric(5, 2) NOT NULL,
	"width" numeric(5, 2) NOT NULL,
	"doors" smallint DEFAULT 0 NOT NULL,
	"windows" smallint DEFAULT 0 NOT NULL,
	"keep" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "spaces_size_check" CHECK ("spaces"."length" > 0 and "spaces"."width" > 0),
	CONSTRAINT "spaces_openings_check" CHECK ("spaces"."doors" >= 0 and "spaces"."windows" >= 0)
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"area" text NOT NULL,
	"phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "suppliers_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "prices" ADD CONSTRAINT "prices_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_item_key_catalog_items_key_fk" FOREIGN KEY ("item_key") REFERENCES "public"."catalog_items"("key") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_selections" ADD CONSTRAINT "space_selections_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_selections" ADD CONSTRAINT "space_selections_item_key_catalog_items_key_fk" FOREIGN KEY ("item_key") REFERENCES "public"."catalog_items"("key") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "spaces" ADD CONSTRAINT "spaces_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "prices_product_date_idx" ON "prices" USING btree ("product_id","valid_from");--> statement-breakpoint
CREATE UNIQUE INDEX "products_item_tier_idx" ON "products" USING btree ("item_key","tier");--> statement-breakpoint
CREATE INDEX "projects_user_idx" ON "projects" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "spaces_project_idx" ON "spaces" USING btree ("project_id");