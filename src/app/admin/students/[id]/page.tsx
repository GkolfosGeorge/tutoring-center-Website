import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSelectedYear } from "@/lib/schoolYear";
import StudentCard from "./StudentCard";

export const dynamic = "force-dynamic";

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const year = await getSelectedYear();

  const profile = await prisma.studentProfile.findUnique({
    where: { id },
    include: {
      user: true,
      enrollments: { where: { schoolYearId: year.id }, include: { slots: { include: { group: { select: { name: true } } } } }, orderBy: { subject: "asc" } },
      grades: { where: { schoolYearId: year.id }, orderBy: { date: "desc" }, take: 10 },
      groups: { where: { group: { schoolYearId: year.id } }, include: { group: true } },
      years: { where: { schoolYearId: year.id } },
    },
  });

  if (!profile) notFound();

  // Η τάξη/κατεύθυνση είναι του έτους που βλέπουμε (π.χ. Β' Λυκείου το 2026-27, Γ' το 2027-28).
  const { years, ...rest } = profile;
  const inYear = years.length > 0;
  const yearProfile = {
    ...rest,
    classYear: years[0]?.classYear ?? rest.classYear,
    direction: years[0] ? years[0].direction : rest.direction,
    schoolYear: year.name,
  };

  return <StudentCard profile={yearProfile} readOnly={year.locked} inYear={inYear} endedAt={years[0]?.endedAt?.toISOString() ?? null} endReason={years[0]?.endReason ?? null} />;
}
