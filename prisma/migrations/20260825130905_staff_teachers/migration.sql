-- DropForeignKey
ALTER TABLE "TeacherAnswer" DROP CONSTRAINT "TeacherAnswer_teacherId_fkey";

-- AlterTable
ALTER TABLE "ClassEvent" ADD COLUMN     "teacherId" TEXT;

-- DropTable
DROP TABLE "EvaluationTeacher";

-- DropTable
DROP TABLE "Teacher";

-- DropTable
DROP TABLE "playing_with_neon";

-- CreateTable
CREATE TABLE "StaffTeacher" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffTeacher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherAssignment" (
    "id" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeacherAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffTeacher_email_key" ON "StaffTeacher"("email");

-- CreateIndex
CREATE INDEX "TeacherAssignment_groupId_idx" ON "TeacherAssignment"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherAssignment_teacherId_groupId_key" ON "TeacherAssignment"("teacherId", "groupId");

-- CreateIndex
CREATE INDEX "ClassEvent_teacherId_idx" ON "ClassEvent"("teacherId");

-- AddForeignKey
ALTER TABLE "ClassEvent" ADD CONSTRAINT "ClassEvent_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "StaffTeacher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "StaffTeacher"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAnswer" ADD CONSTRAINT "TeacherAnswer_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "StaffTeacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

