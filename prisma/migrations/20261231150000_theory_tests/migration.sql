-- CreateTable
CREATE TABLE "TheoryTest" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "schoolYearId" TEXT NOT NULL,
    "studentId" TEXT,
    "studentName" TEXT,
    "units" INTEGER[],
    "difficulty" INTEGER NOT NULL,
    "day" TEXT NOT NULL,
    "daySeq" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TheoryTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TheoryTestItem" (
    "testId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,

    CONSTRAINT "TheoryTestItem_pkey" PRIMARY KEY ("testId","position")
);

-- CreateIndex
CREATE UNIQUE INDEX "TheoryTest_code_key" ON "TheoryTest"("code");

-- CreateIndex
CREATE INDEX "TheoryTest_schoolYearId_createdAt_idx" ON "TheoryTest"("schoolYearId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TheoryTest_studentId_day_daySeq_key" ON "TheoryTest"("studentId", "day", "daySeq");

-- CreateIndex
CREATE INDEX "TheoryTestItem_code_version_idx" ON "TheoryTestItem"("code", "version");

-- AddForeignKey
ALTER TABLE "TheoryTest" ADD CONSTRAINT "TheoryTest_schoolYearId_fkey" FOREIGN KEY ("schoolYearId") REFERENCES "SchoolYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TheoryTest" ADD CONSTRAINT "TheoryTest_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TheoryTestItem" ADD CONSTRAINT "TheoryTestItem_testId_fkey" FOREIGN KEY ("testId") REFERENCES "TheoryTest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TheoryTestItem" ADD CONSTRAINT "TheoryTestItem_code_version_fkey" FOREIGN KEY ("code", "version") REFERENCES "BankQuestion"("code", "version") ON DELETE RESTRICT ON UPDATE CASCADE;

