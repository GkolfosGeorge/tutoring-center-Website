import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";

async function checkStaff() {
  const session = await auth();
  if (!session) return false;
  const role = (session.user as any).role;
  return role === "ADMIN";
}

// Returns all distinct subjects that at least one student is enrolled in
export async function GET() {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const rows = await prisma.subjectEnrollment.findMany({
    where: { schoolYearId: year.id },
    distinct: ["subject"],
    select: { subject: true },
    orderBy: { subject: "asc" },
  });

  return NextResponse.json(rows.map(r => r.subject));
}
