import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWritableYear } from "@/lib/schoolYear";

// POST: προσθέτει υπάρχοντα μαθητή στο τρέχον έτος (π.χ. παλιός μαθητής που επιστρέφει).
// Τα προσωπικά στοιχεία μένουν· μαθήματα/τμήματα ξεκινούν από το μηδέν.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { id } = await params;
  const { classYear, direction } = await req.json();
  if (!classYear) return NextResponse.json({ error: "Λείπει η τάξη" }, { status: 400 });

  const profile = await prisma.studentProfile.findUnique({ where: { id } });
  if (!profile) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const exists = await prisma.studentYear.findUnique({
    where: { studentId_schoolYearId: { studentId: id, schoolYearId: w.year.id } },
  });
  if (exists) return NextResponse.json({ error: "Ο μαθητής συμμετέχει ήδη στο έτος" }, { status: 400 });

  await prisma.$transaction([
    prisma.studentYear.create({
      data: { studentId: id, schoolYearId: w.year.id, classYear, direction: direction || null },
    }),
    prisma.studentProfile.update({
      where: { id },
      data: { classYear, direction: direction || null, schoolYear: w.year.name },
    }),
  ]);

  return NextResponse.json({ success: true }, { status: 201 });
}

function parseDay(v: unknown): Date | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  return new Date(v + "T00:00:00.000Z");
}

// PATCH: διακοπή φοίτησης { endedAt: "YYYY-MM-DD", endReason? } ή αναίρεση { endedAt: null }.
// Τα δεδομένα (βαθμοί, απουσίες, παρουσίες) μένουν· ο μαθητής απλώς δεν υπολογίζεται μετά την ημερομηνία.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { id } = await params;
  const { endedAt, endReason } = await req.json();

  const sy = await prisma.studentYear.findUnique({
    where: { studentId_schoolYearId: { studentId: id, schoolYearId: w.year.id } },
  });
  if (!sy) return NextResponse.json({ error: "Ο μαθητής δεν συμμετέχει στο έτος" }, { status: 404 });

  if (endedAt === null) {
    await prisma.studentYear.update({ where: { id: sy.id }, data: { endedAt: null, endReason: null } });
    return NextResponse.json({ success: true });
  }
  const day = parseDay(endedAt);
  if (!day) return NextResponse.json({ error: "Μη έγκυρη ημερομηνία" }, { status: 400 });

  await prisma.studentYear.update({
    where: { id: sy.id },
    data: { endedAt: day, endReason: typeof endReason === "string" && endReason.trim() ? endReason.trim() : null },
  });
  return NextResponse.json({ success: true });
}

// DELETE: αφαίρεση από το έτος (π.χ. λάθος μεταφορά). Επιτρέπεται ΜΟΝΟ αν δεν έχει καταχωρηθεί
// τίποτα πάνω του στο έτος· αλλιώς προτείνεται διακοπή φοίτησης. Ο μαθητής δεν διαγράφεται.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { id } = await params;
  const yid = w.year.id;
  const [enr, grades, abs, groups, examGrades] = await Promise.all([
    prisma.subjectEnrollment.count({ where: { studentId: id, schoolYearId: yid } }),
    prisma.grade.count({ where: { studentId: id, schoolYearId: yid } }),
    prisma.absence.count({ where: { studentId: id, schoolYearId: yid } }),
    prisma.studentGroup.count({ where: { studentId: id, group: { schoolYearId: yid } } }),
    prisma.examGrade.count({ where: { studentId: id, exam: { schoolYearId: yid } } }),
  ]);
  if (enr + grades + abs + groups + examGrades > 0) {
    return NextResponse.json(
      { error: "Ο μαθητής έχει ήδη μαθήματα, τμήματα ή βαθμούς/απουσίες σε αυτό το έτος. Χρησιμοποίησε «Διακοπή φοίτησης» ώστε να μείνουν τα δεδομένα μέχρι τότε." },
      { status: 409 },
    );
  }
  await prisma.studentYear.deleteMany({ where: { studentId: id, schoolYearId: yid } });
  return NextResponse.json({ success: true });
}
