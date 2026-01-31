ALTER TABLE "otps" ADD COLUMN "failed_attempts" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "otps" ADD COLUMN "blocked_until" timestamp;