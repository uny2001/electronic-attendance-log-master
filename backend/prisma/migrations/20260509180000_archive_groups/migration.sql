-- AlterEnum
ALTER TYPE "public"."UserStatus" ADD VALUE IF NOT EXISTS 'GRADUATED';

-- CreateEnum
CREATE TYPE "public"."GroupStatus" AS ENUM ('ACTIVE', 'GRADUATED', 'ARCHIVED');

-- AlterTable
ALTER TABLE "public"."Group"
  ADD COLUMN "status" "public"."GroupStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "graduatedAt" TIMESTAMP(3),
  ADD COLUMN "archivedAt" TIMESTAMP(3),
  ADD COLUMN "archiveRetainUntil" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Group_status_idx" ON "public"."Group"("status");

-- CreateIndex
CREATE INDEX "Group_archiveRetainUntil_idx" ON "public"."Group"("archiveRetainUntil");
