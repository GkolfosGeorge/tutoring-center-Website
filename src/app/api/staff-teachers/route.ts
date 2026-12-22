import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";
import { hoursForEvents, monthRange, currentMonthStr, getEventsForAssignments } from "@/lib/teachingHours";

async function checkAdmin() {
  const session = await auth();
  if (!session) return false;
  return (session.user as any).role === "ADMIN";
}

export async function GET() {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const month = currentMonthStr();
  const range = monthRange(month);

  const teachers = await prisma.staffTeacher.findMany({
    orderBy: { fullName: "asc" },
    include: { assignments: { where: { group: { schoolYearId: year.id } }, include: { group: true } } },
  });

  const result = await Promise.all(
    teachers.map(async (t) => {
      const assignments = t.assignments.map((a) => ({
        groupId: a.group.id,
        groupName: a.group.name,
        classYear: a.group.classYear,
        subject: a.subject,
      }));
      const events = await getEventsForAssignments(assignments, range, year.id);
      return {
        id: t.id,
        fullName: t.fullName,
        email: t.email,
        phone: t.phone,
        notes: t.notes,
        assignments,
        hoursThisMonth: hoursForEvents(events),
      };
    })
  );

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { fullName, email, phone, notes, assignments } = await req.json();
  if (!fullName?.trim()) {
    return NextResponse.json({ error: "Λείπει το ονοματεπώνυμο" }, { status: 400 });
  }
  const cleanAssignments: { groupId: string; subject: string }[] = Array.isArray(assignments)
    ? assignments.filter((a) => a?.groupId && a?.subject?.trim()).map((a) => ({ groupId: a.groupId, subject: a.subject.trim() }))
    : [];

  const teacher = await prisma.staffTeacher.create({
    data: {
      fullName: fullName.trim(),
      email: email?.trim() || null,
      phone: phone?.trim() || null,
      notes: notes?.trim() || null,
      assignments: cleanAssignments.length > 0 ? { create: cleanAssignments } : undefined,
    },
  });

  return NextResponse.json(teacher, { status: 201 });
}
