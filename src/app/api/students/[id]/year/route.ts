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
