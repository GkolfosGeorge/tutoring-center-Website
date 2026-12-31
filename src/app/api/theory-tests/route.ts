import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentYear, getWritableYear } from "@/lib/schoolYear";
import { enqueuePdf } from "@/lib/theoryTest/pdf";
import { canStudentCreate, createTest, parseRequest, TheoryTestError, type NewTest } from "@/lib/theoryTest/store";

// POST { units, difficulty } — νέο τεστ. Μαθητής: για τον εαυτό του (όνομα από το session,
// ποτέ από τη φόρμα). Admin: τεστ τάξης χωρίς όνομα.
export async function POST(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session || (role !== "ADMIN" && role !== "STUDENT")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const request = parseRequest(await req.json().catch(() => null));
    let schoolYearId: string;
    let student: NewTest["student"] = null;

    if (role === "ADMIN") {
      const { year, error } = await getWritableYear();
      if (error) return error;
      schoolYearId = year.id;
    } else {
      schoolYearId = (await getCurrentYear()).id;
      const profileId = (session.user as any).studentProfileId as string | null;
      const user = await prisma.user.findUnique({ where: { id: session.user!.id! }, select: { name: true } });
      if (!profileId || !user || !(await canStudentCreate(profileId, schoolYearId))) {
        throw new TheoryTestError("Η λειτουργία δεν είναι διαθέσιμη για τον λογαριασμό σας.", 403);
      }
      student = { id: profileId, name: user.name };
    }

    const test = await createTest({ ...request, schoolYearId, student });
    // Πρώτα το τεστ, αμέσως μετά στο παρασκήνιο το δεύτερο PDF.
    enqueuePdf(test.id, "test");
    enqueuePdf(test.id, "lyseis");
    return NextResponse.json(test, { status: 201 });
  } catch (e) {
    if (e instanceof TheoryTestError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("Αποτυχία δημιουργίας τεστ", e);
    return NextResponse.json({ error: "Η δημιουργία απέτυχε. Δοκιμάστε ξανά." }, { status: 500 });
  }
}
