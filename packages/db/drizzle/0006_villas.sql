CREATE TYPE "public"."project_kind" AS ENUM('flat', 'villa');--> statement-breakpoint
ALTER TYPE "public"."space_type" ADD VALUE 'stairs';--> statement-breakpoint
ALTER TYPE "public"."space_type" ADD VALUE 'facade';--> statement-breakpoint
ALTER TYPE "public"."space_type" ADD VALUE 'roof';--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "kind" "project_kind" DEFAULT 'flat' NOT NULL;--> statement-breakpoint
ALTER TABLE "spaces" ADD COLUMN "storey" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "spaces" ADD CONSTRAINT "spaces_storey_check" CHECK ("spaces"."storey" between -1 and 4);