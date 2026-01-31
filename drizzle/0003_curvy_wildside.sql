ALTER TABLE "otps" ADD COLUMN "code_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "otps" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "otps" DROP COLUMN "code";