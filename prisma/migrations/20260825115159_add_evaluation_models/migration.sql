-- CreateEnum
CREATE TYPE "ClassYear" AS ENUM ('A_GYMNASIOU', 'B_GYMNASIOU', 'G_GYMNASIOU', 'A_LYKEIOU', 'B_LYKEIOU', 'G_LYKEIOU', 'A_EPAL', 'B_EPAL', 'G_EPAL');

-- CreateEnum
CREATE TYPE "QuestionCategory" AS ENUM ('TEACHER', 'SELF', 'INSTITUTION', 'PORTAL');

-- CreateTable
CREATE TABLE "EvaluationTeacher" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "classYear" "ClassYear" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EvaluationTeacher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionSet" (
    "id" TEXT NOT NULL,
    "category" "QuestionCategory" NOT NULL,
    "version" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "questionSetId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvaluationSubmission" (
    "id" TEXT NOT NULL,
    "classYear" "ClassYear" NOT NULL,
    "studentName" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "selfComment" TEXT,
    "institutionComment" TEXT,

    CONSTRAINT "EvaluationSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherAnswer" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "comment" TEXT,

    CONSTRAINT "TeacherAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SelfAnswer" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "SelfAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstitutionAnswer" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "InstitutionAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortalAnswer" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "PortalAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EvaluationTeacher_classYear_idx" ON "EvaluationTeacher"("classYear");

-- CreateIndex
CREATE INDEX "QuestionSet_category_isActive_idx" ON "QuestionSet"("category", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionSet_category_version_key" ON "QuestionSet"("category", "version");

-- CreateIndex
CREATE INDEX "Question_questionSetId_idx" ON "Question"("questionSetId");

-- CreateIndex
CREATE INDEX "EvaluationSubmission_classYear_idx" ON "EvaluationSubmission"("classYear");

-- CreateIndex
CREATE INDEX "EvaluationSubmission_submittedAt_idx" ON "EvaluationSubmission"("submittedAt");

-- CreateIndex
CREATE INDEX "TeacherAnswer_submissionId_idx" ON "TeacherAnswer"("submissionId");

-- CreateIndex
CREATE INDEX "TeacherAnswer_teacherId_idx" ON "TeacherAnswer"("teacherId");

-- CreateIndex
CREATE INDEX "SelfAnswer_submissionId_idx" ON "SelfAnswer"("submissionId");

-- CreateIndex
CREATE INDEX "InstitutionAnswer_submissionId_idx" ON "InstitutionAnswer"("submissionId");

-- CreateIndex
CREATE INDEX "PortalAnswer_submissionId_idx" ON "PortalAnswer"("submissionId");

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_questionSetId_fkey" FOREIGN KEY ("questionSetId") REFERENCES "QuestionSet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAnswer" ADD CONSTRAINT "TeacherAnswer_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "EvaluationSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAnswer" ADD CONSTRAINT "TeacherAnswer_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "EvaluationTeacher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAnswer" ADD CONSTRAINT "TeacherAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelfAnswer" ADD CONSTRAINT "SelfAnswer_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "EvaluationSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelfAnswer" ADD CONSTRAINT "SelfAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionAnswer" ADD CONSTRAINT "InstitutionAnswer_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "EvaluationSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionAnswer" ADD CONSTRAINT "InstitutionAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortalAnswer" ADD CONSTRAINT "PortalAnswer_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "EvaluationSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortalAnswer" ADD CONSTRAINT "PortalAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

