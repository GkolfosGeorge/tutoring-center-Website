import { prisma } from "@/lib/prisma";

// Τα μαθήματα που έχει ΠΡΑΓΜΑΤΙΚΑ ένα τμήμα: ό,τι έχουν οι μαθητές του (φίλτρο
// StudentGroup.subjects, ή όλες οι εγγραφές τους όταν είναι null) + ό,τι είναι ήδη
// καταχωρημένο στο ημερολόγιο (ClassEvent) για το τμήμα. Χρησιμοποιείται από το
// Ημερολόγιο και από τις αναθέσεις καθηγητών, ώστε να ταιριάζουν ακριβώς με το
// ClassEvent.subject που μετράει τις ώρες (βλ. teachingHours.ts).
export async function getSubjectsByGroup(groupIds: string[] | undefined, schoolYearId: string): Promise<Map<string, string[]>> {
  const groups = await prisma.group.findMany({
    where: { schoolYearId, ...(groupIds ? { id: { in: groupIds } } : {}) },
    include: { members: { include: { student: { include: { enrollments: { select: { subject: true } } } } } } },
  });
  const events = await prisma.classEvent.findMany({
    where: { schoolYearId, groupName: { in: groups.map((g) => g.name) } },
    select: { groupName: true, subject: true },
    distinct: ["groupName", "subject"],
  });

  const result = new Map<string, string[]>();
  for (const g of groups) {
    const subjects = new Set<string>();
    for (const sg of g.members) {
      if (sg.subjects) {
        try {
          (JSON.parse(sg.subjects) as string[]).forEach((s) => subjects.add(s));
        } catch { /* ignore */ }
      } else {
        // null = all subjects — collect everything the student is enrolled in
        sg.student.enrollments.forEach((e) => subjects.add(e.subject));
      }
    }
    for (const e of events) if (e.groupName === g.name) subjects.add(e.subject);
    result.set(g.id, [...subjects].sort());
  }
  return result;
}
