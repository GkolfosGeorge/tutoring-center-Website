import type { Prisma } from "@prisma/client";

// Ομαδική δημιουργία/διαγραφή παρουσιών (SessionStatus). Λίγα queries ανεξάρτητα από το
// πλήθος μαθητών/εβδομάδων: εκατοντάδες ταυτόχρονα queries εξαντλούν το connection pool
// (3 συνδέσεις σε server με 1 CPU) και αποτυγχάνουν με P2024.
type Db = Prisma.TransactionClient;

async function enrollmentsInGroup(db: Db, schoolYearId: string, groupName: string, subject: string): Promise<{ id: string; endedAt: Date | null }[]> {
  const studentGroups = await db.studentGroup.findMany({
    where: { group: { name: groupName, schoolYearId } },
    include: { student: { include: { enrollments: true, years: { where: { schoolYearId }, select: { endedAt: true } } } } },
  });

  return studentGroups
    .filter((sg) => {
      if (!sg.subjects) return true;
      try {
        const subs: string[] = JSON.parse(sg.subjects);
        return subs.length === 0 || subs.includes(subject);
      } catch {
        return true;
      }
    })
    .flatMap((sg) => sg.student.enrollments.filter((e) => e.subject === subject).map((e) => ({ id: e.id, endedAt: sg.student.years[0]?.endedAt ?? null })));
}

async function enrollmentIdsInGroup(db: Db, schoolYearId: string, groupName: string, subject: string): Promise<string[]> {
  return (await enrollmentsInGroup(db, schoolYearId, groupName, subject)).map((e) => e.id);
}

export async function linkStudents(db: Db, schoolYearId: string, groupName: string, subject: string, dates: Date[]) {
  const enrollments = await enrollmentsInGroup(db, schoolYearId, groupName, subject);
  const ids = enrollments.map((e) => e.id);
  if (ids.length === 0 || dates.length === 0) return;
  await db.sessionStatus.createMany({
    // Μαθητής που διέκοψε δεν παίρνει συνεδρίες μετά την ημερομηνία διακοπής.
    data: enrollments.flatMap((e) =>
      dates.filter((date) => !e.endedAt || date <= e.endedAt).map((date) => ({ enrollmentId: e.id, date, held: true })),
    ),
    skipDuplicates: true,
  });
  await db.sessionStatus.updateMany({
    where: { enrollmentId: { in: ids }, date: { in: dates }, held: false },
    data: { held: true },
  });
}

export async function unlinkStudents(db: Db, schoolYearId: string, groupName: string, subject: string, dates: Date[]) {
  const ids = await enrollmentIdsInGroup(db, schoolYearId, groupName, subject);
  if (ids.length === 0 || dates.length === 0) return;
  await db.sessionStatus.deleteMany({ where: { enrollmentId: { in: ids }, date: { in: dates } } });
}
