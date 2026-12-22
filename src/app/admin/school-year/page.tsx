import { prisma } from "@/lib/prisma";
import { getCurrentYear, listYears, upcomingYearOptions } from "@/lib/schoolYear";
import SchoolYearClient from "./SchoolYearClient";

export const dynamic = "force-dynamic";

export default async function SchoolYearPage() {
  const [current, years] = await Promise.all([getCurrentYear(), listYears()]);

  const rows = await prisma.studentYear.findMany({
    where: { schoolYearId: current.id },
    select: { studentId: true, classYear: true, student: { select: { user: { select: { name: true } } } } },
  });
  const students = rows
    .map((r) => ({ id: r.studentId, name: r.student.user.name, classYear: r.classYear }))
    .sort((a, b) => a.name.localeCompare(b.name, "el"));

  const latest = Math.max(...years.map((y) => y.startYear));

  return (
    <SchoolYearClient
      current={{ id: current.id, name: current.name, startYear: current.startYear }}
      years={years.map((y) => ({ id: y.id, name: y.name, isCurrent: y.isCurrent }))}
      upcoming={upcomingYearOptions(latest, 6)}
      students={students}
    />
  );
}
