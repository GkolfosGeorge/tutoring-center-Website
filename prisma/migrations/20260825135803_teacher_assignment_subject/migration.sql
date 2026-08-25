-- DropIndex
DROP INDEX "TeacherAssignment_groupId_idx";

-- DropIndex
DROP INDEX "TeacherAssignment_teacherId_groupId_key";

-- AlterTable
ALTER TABLE "StaffTeacher" DROP COLUMN "subject";

-- AlterTable
ALTER TABLE "TeacherAssignment" ADD COLUMN     "subject" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "TeacherAssignment_teacherId_idx" ON "TeacherAssignment"("teacherId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherAssignment_groupId_subject_key" ON "TeacherAssignment"("groupId", "subject");

