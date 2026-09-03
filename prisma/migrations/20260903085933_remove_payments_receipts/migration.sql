-- DropForeignKey
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_studentId_fkey";

-- DropForeignKey
ALTER TABLE "Receipt" DROP CONSTRAINT "Receipt_studentId_fkey";

-- AlterTable
ALTER TABLE "StudentProfile" DROP COLUMN "afm",
DROP COLUMN "doy",
DROP COLUMN "tuitionBalance";

-- DropTable
DROP TABLE "Payment";

-- DropTable
DROP TABLE "Receipt";

