ALTER TABLE "quote_requests" ADD COLUMN "offer" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "valid_days" smallint;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "replied_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_reply_check" CHECK (("quote_requests"."status" = 'wait' and "quote_requests"."offer" is null and "quote_requests"."valid_days" is null and "quote_requests"."replied_at" is null)
        or ("quote_requests"."status" = 'ok' and "quote_requests"."offer" > 0 and "quote_requests"."valid_days" > 0 and "quote_requests"."replied_at" is not null));