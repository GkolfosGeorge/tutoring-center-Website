import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";

async function checkStaff() {
  const session = await auth();
  if (!session) return false;
  const role = (session.user as any).role;
  return role === "ADMIN";
}

export async function GET(req: NextRequest) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("studentId");
  if (!studentId) return NextResponse.json({ error: "studentId required" }, { status: 400 });

  const enrollments = await prisma.subjectEnrollment.findMany({
    where: { studentId, schoolYearId: year.id },
    include: { slots: true },
    orderBy: { subject: "asc" },
  });

  return NextResponse.json(enrollments);
}

export async function POST(req: NextRequest) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { studentId, subject, costPerHour, durationMinutes } = await req.json();

  const existing = await prisma.subjectEnrollment.findFirst({
    where: { studentId, subject, schoolYearId: w.year.id },
  });
  if (existing) return NextResponse.json({ error: "Ήδη εγγεγραμμένος σε αυτό το μάθημα" }, { status: 400 });

  const enrollment = await prisma.subjectEnrollment.create({
    data: {
      schoolYearId: w.year.id,
      studentId,
      subject,
      costPerHour: parseFloat(costPerHour ?? 0),
      durationMinutes: parseInt(durationMinutes ?? 60),
    },
    include: { slots: true },
  });

  return NextResponse.json(enrollment, { status: 201 });
}
