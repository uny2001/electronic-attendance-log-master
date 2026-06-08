-- CreateEnum
DO $$
BEGIN
  CREATE TYPE "public"."StudentStatus" AS ENUM ('ACTIVE', 'ACADEMIC_LEAVE', 'EXPELLED', 'GRADUATED', 'TRANSFERRED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable
ALTER TABLE "public"."StudentProfile"
  ADD COLUMN IF NOT EXISTS "status" "public"."StudentStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "graduatedAt" TIMESTAMP(3);

-- Backfill data from the previous temporary model where graduation was stored on User.status.
UPDATE "public"."StudentProfile" sp
SET "status" = 'GRADUATED',
    "graduatedAt" = COALESCE(
      (
        SELECT g."graduatedAt"
        FROM "public"."Group" g
        WHERE g."id" = sp."groupId"
      ),
      CURRENT_TIMESTAMP
    )
FROM "public"."User" u
WHERE sp."userId" = u."id"
  AND u."status"::text = 'GRADUATED';

UPDATE "public"."User"
SET "status" = 'INACTIVE'
WHERE "status"::text = 'GRADUATED';
