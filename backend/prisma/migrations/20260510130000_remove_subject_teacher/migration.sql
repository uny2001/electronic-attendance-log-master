-- DropForeignKey
ALTER TABLE "public"."Subject" DROP CONSTRAINT IF EXISTS "Subject_teacherUserId_fkey";

-- AlterTable
ALTER TABLE "public"."Subject" DROP COLUMN IF EXISTS "teacherUserId";
