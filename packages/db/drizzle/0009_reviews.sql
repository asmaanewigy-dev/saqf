CREATE TYPE "public"."review_status" AS ENUM('requested', 'in_review', 'done');--> statement-breakpoint
CREATE TYPE "public"."review_verdict" AS ENUM('ok', 'changes');--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"status" "review_status" DEFAULT 'requested' NOT NULL,
	"message" text,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"engineer_id" uuid,
	"claimed_at" timestamp with time zone,
	"verdict" "review_verdict",
	"summary" text,
	"notes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"done_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_project_id_unique" UNIQUE("project_id"),
	CONSTRAINT "reviews_status_check" CHECK (("reviews"."status" = 'requested' and "reviews"."engineer_id" is null and "reviews"."done_at" is null)
        or ("reviews"."status" = 'in_review' and "reviews"."claimed_at" is not null and "reviews"."done_at" is null)
        or ("reviews"."status" = 'done' and "reviews"."verdict" is not null and "reviews"."summary" is not null and "reviews"."done_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_engineer_id_users_id_fk" FOREIGN KEY ("engineer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reviews_status_idx" ON "reviews" USING btree ("status","requested_at");