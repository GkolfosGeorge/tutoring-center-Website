-- DropForeignKey
ALTER TABLE "ClassEvent" DROP CONSTRAINT "ClassEvent_teacherId_fkey";

-- DropIndex
DROP INDEX "ClassEvent_teacherId_idx";

-- AlterTable
ALTER TABLE "ClassEvent" DROP COLUMN "teacherId";

