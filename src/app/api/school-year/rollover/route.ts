import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { YEAR_COOKIE, yearName, getCurrentYear } from "@/lib/schoolYear";
import { CLASS_YEARS } from "@/lib/subjects";

// POST { startYear, students: [{ id, classYear }] }
// Δημιουργεί το νέο έτος και το κάνει τρέχον (το προηγούμενο γίνεται read-only).
// Μεταφέρονται ΜΟΝΟ τα προσωπικά στοιχεία των επιλεγμένων μαθητών· μαθήματα, κατευθύνσεις,
// τμήματα, ωρολόγιο, βαθμοί, αρχεία ξεκινούν από το μηδέν. Τα δεδομένα του παλιού έτους μένουν ανέγγιχτα.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { startYear, students } = await req.json();
  if (!Number.isInteger(startYear) || startYear < 2000 || startYear > 2100) {
    return NextResponse.json({ error: "Μη έγκυρο έτος" }, { status: 400 });
  }
  if (!Array.isArray(students)) {
    return NextResponse.json({ error: "Λείπει η λίστα μαθητών" }, { status: 400 });
  }

  const current = await getCurrentYear();
  if (startYear <= current.startYear) {
    return NextResponse.json({ error: "Το νέο έτος πρέπει να είναι μεταγενέστερο του τρέχοντος" }, { status: 400 });
  }
  if (await prisma.schoolYear.findUnique({ where: { startYear } })) {
    return NextResponse.json({ error: "Το έτος υπάρχει ήδη" }, { status: 400 });
  }

  const rows: { id: string; classYear: string }[] = students.filter(
    (s: any) => s?.id && CLASS_YEARS.includes(s.classYear),
  );

  const created = await prisma.$transaction(async (tx) => {
    await tx.schoolYear.updateMany({ data: { isCurrent: false } });
    const year = await tx.schoolYear.create({
      data: { name: yearName(startYear), startYear, isCurrent: true },
    });
    if (rows.length > 0) {
      await tx.studentYear.createMany({
        data: rows.map((r) => ({ studentId: r.id, schoolYearId: year.id, classYear: r.classYear, direction: null })),
        skipDuplicates: true,
      });
      // Το StudentProfile κρατά τις τρέχουσες τιμές (τάξη νέου έτους, χωρίς κατεύθυνση).
      for (const r of rows) {
        await tx.studentProfile.update({
          where: { id: r.id },
          data: { classYear: r.classYear, direction: null, schoolYear: year.name },
        });
      }
    }
    return year;
  }, { timeout: 60000 });

  const res = NextResponse.json({ id: created.id, name: created.name, students: rows.length }, { status: 201 });
  res.cookies.set(YEAR_COOKIE, created.id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
