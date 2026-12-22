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

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const { id } = await params;
  const month = req.nextUrl.searchParams.get("month") || currentMonthStr();
  const range = monthRange(month);

  const teacher = await prisma.staffTeacher.findUnique({
    where: { id },
    include: { assignments: { where: { group: { schoolYearId: year.id } }, include: { group: true } } },
  });
  if (!teacher) return NextResponse.json({ error: "Δεν βρέθηκε" }, { status: 404 });

  const assignments = teacher.assignments.map((a) => ({
    groupId: a.group.id,
    groupName: a.group.name,
    classYear: a.group.classYear,
    subject: a.subject,
  }));

  const events = await getEventsForAssignments(assignments, range, year.id);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const completed = events.filter((e) => e.date <= today);
  const upcoming = events.filter((e) => e.date > today);
  const extra = events.filter((e) => !e.recurrenceId);

  return NextResponse.json({
    id: teacher.id,
    fullName: teacher.fullName,
    email: teacher.email,
    phone: teacher.phone,
    notes: teacher.notes,
    assignments,
    month,
    summary: {
      completedHours: hoursForEvents(completed),
      upcomingHours: hoursForEvents(upcoming),
      extraSessions: extra.length,
      totalHours: hoursForEvents(events),
    },
    events,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { id } = await params;
  const body = await req.json();
  const data: { fullName?: string; email?: string | null; phone?: string | null; notes?: string | null } = {};

  if (typeof body.fullName === "string" && body.fullName.trim()) data.fullName = body.fullName.trim();
  if (typeof body.email === "string") data.email = body.email.trim() || null;
  if (typeof body.phone === "string") data.phone = body.phone.trim() || null;
  if (typeof body.notes === "string") data.notes = body.notes.trim() || null;

  await prisma.$transaction(async (tx) => {
    if (Object.keys(data).length > 0) {
      await tx.staffTeacher.update({ where: { id }, data });
    }
    if (Array.isArray(body.assignments)) {
      const cleanAssignments: { groupId: string; subject: string }[] = body.assignments
        .filter((a: any) => a?.groupId && a?.subject?.trim())
        .map((a: any) => ({ groupId: a.groupId, subject: a.subject.trim() }));
      await tx.teacherAssignment.deleteMany({ where: { teacherId: id, group: { schoolYearId: w.year.id } } });
      if (cleanAssignments.length > 0) {
        await tx.teacherAssignment.createMany({
          data: cleanAssignments.map((a) => ({ teacherId: id, groupId: a.groupId, subject: a.subject })),
        });
      }
    }
  });

  const teacher = await prisma.staffTeacher.findUnique({
    where: { id },
    include: { assignments: { where: { group: { schoolYearId: w.year.id } }, include: { group: true } } },
  });
  return NextResponse.json(teacher);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { id } = await params;
  await prisma.staffTeacher.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
