ALTER TABLE "otps" ADD COLUMN "code_hash" text;
ALTER TABLE "otps" ADD COLUMN "created_at" timestamp DEFAULT now();
/*
   Data Migration Required:
   1. Run script to hash 'code' -> 'code_hash'
   2. Verify all code_hash are set
   3. ALTER TABLE "otps" ALTER COLUMN "code_hash" SET NOT NULL;
   4. ALTER TABLE "otps" DROP COLUMN "code";
*/