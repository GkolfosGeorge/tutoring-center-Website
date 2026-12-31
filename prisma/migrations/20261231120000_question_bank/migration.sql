-- CreateTable
CREATE TABLE "BankQuestion" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT true,
    "grade" TEXT NOT NULL,
    "unit" INTEGER NOT NULL,
    "type" INTEGER NOT NULL,
    "difficulty" INTEGER,
    "question" TEXT NOT NULL,
    "solution" TEXT NOT NULL,
    "inTests" BOOLEAN NOT NULL,
    "family" TEXT,
    "figures" JSONB NOT NULL,
    "publicationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankFigure" (
    "name" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankFigure_pkey" PRIMARY KEY ("name","hash")
);

-- CreateTable
CREATE TABLE "BankUnit" (
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "BankUnit_pkey" PRIMARY KEY ("number")
);

-- CreateTable
CREATE TABLE "BankPublication" (
    "id" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "commitSha" TEXT NOT NULL,
    "added" INTEGER NOT NULL,
    "changed" INTEGER NOT NULL,
    "removed" INTEGER NOT NULL,

    CONSTRAINT "BankPublication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankStagingQuestion" (
    "code" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "unit" INTEGER NOT NULL,
    "type" INTEGER NOT NULL,
    "difficulty" INTEGER,
    "question" TEXT NOT NULL,
    "solution" TEXT NOT NULL,
    "inTests" BOOLEAN NOT NULL,
    "family" TEXT,

    CONSTRAINT "BankStagingQuestion_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "BankStagingFigure" (
    "name" TEXT NOT NULL,
    "content" TEXT NOT NULL,

    CONSTRAINT "BankStagingFigure_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "BankStagingUnit" (
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "BankStagingUnit_pkey" PRIMARY KEY ("number")
);

-- CreateTable
CREATE TABLE "BankStagingMeta" (
    "id" INTEGER NOT NULL,
    "commitSha" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL,
    "questionCount" INTEGER NOT NULL,

    CONSTRAINT "BankStagingMeta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BankQuestion_isCurrent_unit_type_idx" ON "BankQuestion"("isCurrent", "unit", "type");

-- CreateIndex
CREATE UNIQUE INDEX "BankQuestion_code_version_key" ON "BankQuestion"("code", "version");

-- AddForeignKey
ALTER TABLE "BankQuestion" ADD CONSTRAINT "BankQuestion_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "BankPublication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

