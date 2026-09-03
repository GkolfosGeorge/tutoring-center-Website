-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN     "panhellenicCity" TEXT,
ADD COLUMN     "panhellenicGeneralScore" DOUBLE PRECISION,
ADD COLUMN     "panhellenicGrades" TEXT,
ADD COLUMN     "panhellenicInstitution" TEXT,
ADD COLUMN     "panhellenicPoints" DOUBLE PRECISION,
ADD COLUMN     "panhellenicSchool" TEXT;

-- AlterTable
ALTER TABLE "SuccessStory" ADD COLUMN     "city" TEXT;

-- Data fix: unify Γ' Λυκείου direction naming with SuccessStory's own
-- "Οικονομίας/Πληροφορικής" (see CLAUDE.md) — was "Τεχνολογική" before.
UPDATE "StudentProfile" SET "direction" = 'Οικονομίας/Πληροφορικής' WHERE "direction" = 'Τεχνολογική';

