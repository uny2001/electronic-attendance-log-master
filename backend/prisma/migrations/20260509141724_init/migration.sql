-- CreateEnum
CREATE TYPE "public"."LessonType" AS ENUM ('LECTURE', 'PRACTICE', 'LAB', 'SEMINAR', 'OTHER');

-- AlterTable
ALTER TABLE "public"."ClassSession" ADD COLUMN     "teachingAssignmentId" TEXT;

-- CreateTable
CREATE TABLE "public"."TeachingAssignment" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "teacherUserId" TEXT NOT NULL,
    "lessonType" "public"."LessonType" NOT NULL DEFAULT 'LECTURE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeachingAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeachingAssignment_subjectId_groupId_teacherUserId_lessonTy_key" ON "public"."TeachingAssignment"("subjectId", "groupId", "teacherUserId", "lessonType");

-- AddForeignKey
ALTER TABLE "public"."TeachingAssignment" ADD CONSTRAINT "TeachingAssignment_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "public"."Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TeachingAssignment" ADD CONSTRAINT "TeachingAssignment_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "public"."Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TeachingAssignment" ADD CONSTRAINT "TeachingAssignment_teacherUserId_fkey" FOREIGN KEY ("teacherUserId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ClassSession" ADD CONSTRAINT "ClassSession_teachingAssignmentId_fkey" FOREIGN KEY ("teachingAssignmentId") REFERENCES "public"."TeachingAssignment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
