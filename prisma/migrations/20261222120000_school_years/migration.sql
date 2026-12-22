-- Εκπαιδευτικά έτη: νέοι πίνακες, backfill όλων των υπαρχόντων δεδομένων στο 2026-2027.

-- CreateTable
CREATE TABLE "SchoolYear" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startYear" INTEGER NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchoolYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentYear" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "schoolYearId" TEXT NOT NULL,
    "classYear" TEXT NOT NULL,
    "direction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentYear_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SchoolYear_name_key" ON "SchoolYear"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SchoolYear_startYear_key" ON "SchoolYear"("startYear");

-- Το τρέχον έτος
INSERT INTO "SchoolYear" ("id","name","startYear","isCurrent") VALUES ('sy_2026_2027','2026-2027',2026,true);

-- AlterTable
ALTER TABLE "Absence" ADD COLUMN "schoolYearId" TEXT;
UPDATE "Absence" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "Absence" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Announcement" ADD COLUMN "schoolYearId" TEXT;
UPDATE "Announcement" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "Announcement" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "ClassEvent" ADD COLUMN "schoolYearId" TEXT;
UPDATE "ClassEvent" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "ClassEvent" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "CourseFile" ADD COLUMN "schoolYearId" TEXT;
UPDATE "CourseFile" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "CourseFile" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "EvaluationSubmission" ADD COLUMN "schoolYearId" TEXT;
UPDATE "EvaluationSubmission" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "EvaluationSubmission" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Exam" ADD COLUMN "schoolYearId" TEXT;
UPDATE "Exam" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "Exam" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Grade" ADD COLUMN "schoolYearId" TEXT;
UPDATE "Grade" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "Grade" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Group" ADD COLUMN "schoolYearId" TEXT;
UPDATE "Group" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "Group" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- AlterTable
ALTER TABLE "SubjectEnrollment" ADD COLUMN "schoolYearId" TEXT;
UPDATE "SubjectEnrollment" SET "schoolYearId" = 'sy_2026_2027';
ALTER TABLE "SubjectEnrollment" ALTER COLUMN "schoolYearId" SET NOT NULL;

-- DropIndex
DROP INDEX "Group_name_key";

-- CreateIndex
CREATE INDEX "StudentYear_schoolYearId_idx" ON "StudentYear"("schoolYearId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentYear_studentId_schoolYearId_key" ON "StudentYear"("studentId", "schoolYearId");

-- CreateIndex
CREATE INDEX "Absence_schoolYearId_idx" ON "Absence"("schoolYearId");

-- CreateIndex
CREATE INDEX "Announcement_schoolYearId_idx" ON "Announcement"("schoolYearId");

-- CreateIndex
CREATE INDEX "ClassEvent_schoolYearId_idx" ON "ClassEvent"("schoolYearId");

-- CreateIndex
CREATE INDEX "CourseFile_schoolYearId_idx" ON "CourseFile"("schoolYearId");

-- CreateIndex
CREATE INDEX "EvaluationSubmission_schoolYearId_idx" ON "EvaluationSubmission"("schoolYearId");

-- CreateIndex
CREATE INDEX "Exam_schoolYearId_idx" ON "Exam"("schoolYearId");

-- CreateIndex
CREATE INDEX "Grade_schoolYearId_idx" ON "Grade"("schoolYearId");

-- CreateIndex
CREATE INDEX "Group_schoolYearId_idx" ON "Group"("schoolYearId");

-- CreateIndex
CREATE UNIQUE INDEX "Group_schoolYearId_name_key" ON "Group"("schoolYearId", "name");

-- CreateIndex
CREATE INDEX "SubjectEnrollment_schoolYearId_idx" ON "SubjectEnrollment"("schoolYearId");

-- AddForeignKey
ALTER TABLE "SubjectEnrollment" ADD CONSTRAINT "SubjectEnrollment_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grade" ADD CONSTRAINT "Grade_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Absence" ADD CONSTRAINT "Absence_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseFile" ADD CONSTRAINT "CourseFile_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassEvent" ADD CONSTRAINT "ClassEvent_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationSubmission" ADD CONSTRAINT "EvaluationSubmission_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentYear" ADD CONSTRAINT "StudentYear_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentYear" ADD CONSTRAINT "StudentYear_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Κάθε υπάρχων μαθητής συμμετέχει στο 2026-2027 με την τρέχουσα τάξη/κατεύθυνσή του
INSERT INTO "StudentYear" ("id","studentId","schoolYearId","classYear","direction")
SELECT 'sy_' || "id", "id", 'sy_2026_2027', "classYear", "direction" FROM "StudentProfile";

UPDATE "StudentProfile" SET "schoolYear" = '2026-2027';
