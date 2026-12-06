CREATE TYPE "public"."price_source" AS ENUM('seed', 'admin', 'supplier');--> statement-breakpoint
ALTER TABLE "prices" ADD COLUMN "source" "price_source" DEFAULT 'admin' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "available" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "login" text;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_login_unique" UNIQUE("login");