import { prisma } from "@/lib/prisma";

// Ποιους καθηγητές πρέπει να αξιολογήσει ένας συγκεκριμένος μαθητής: μέσω
// των Τμημάτων του (StudentGroup) → TeacherAssignment αυτών των Τμημάτων,
// φιλτραρισμένο ως προς το ποιο μάθημα πραγματικά παρακολουθεί σε κάθε
// Τμήμα (StudentGroup.subjects — ίδιος έλεγχος με το studentsInGroup() στο
// api/class-events/route.ts).
export async function getTeachersForStudent(
  profileId: string,
  schoolYearId: string
): Promise<{ id: string; name: string; subject: string }[]> {
  const studentGroups = await prisma.studentGroup.findMany({
    where: { studentId: profileId, group: { schoolYearId } },
    include: {
      group: {
        include: {
          teacherAssignments: { include: { teacher: true } },
        },
      },
    },
  });

  const byId = new Map<string, { id: string; name: string; subject: string }>();

  for (const sg of studentGroups) {
    let allowedSubjects: string[] | null = null;
    if (sg.subjects) {
      try {
        const parsed: string[] = JSON.parse(sg.subjects);
        allowedSubjects = parsed.length > 0 ? parsed : null;
      } catch {
        allowedSubjects = null;
      }
    }

    for (const ta of sg.group.teacherAssignments) {
      if (allowedSubjects && !allowedSubjects.includes(ta.subject)) continue;
      byId.set(ta.teacher.id, {
        id: ta.teacher.id,
        name: ta.teacher.fullName,
        subject: ta.subject,
      });
    }
  }

  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, "el"));
}
