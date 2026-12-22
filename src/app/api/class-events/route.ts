import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";
import { linkStudents, unlinkStudents } from "@/lib/sessionLinks";

async function checkStaff() {
  const session = await auth();
  if (!session) return false;
  const role = (session.user as any).role;
  return role === "ADMIN";
}

function utcDay(dateStr: string): Date {
  const d = new Date(dateStr);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

export async function GET(req: NextRequest) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const groups = searchParams.get("groups");

  const where: any = { schoolYearId: year.id };
  if (from && to) {
    where.date = {
      gte: new Date(from + "T00:00:00.000Z"),
      lt: new Date(to + "T00:00:00.000Z"),
    };
  } else if (month) {
    const [y, m] = month.split("-").map(Number);
    where.date = {
      gte: new Date(Date.UTC(y, m - 1, 1)),
      lt: new Date(Date.UTC(y, m, 1)),
    };
  }
  if (groups) {
    const names = groups.split(",").map(g => g.trim()).filter(Boolean);
    if (names.length > 0) where.groupName = { in: names };
  }

  const events = await prisma.classEvent.findMany({
    where,
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  return NextResponse.json(events);
}

export async function POST(req: NextRequest) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { groupName, groupId, subject, date, startTime, endTime, classroom, repeatWeeks, repeatUntil, notes, isWeekly } = await req.json();

  let weeks = 1;
  if (repeatUntil) {
    // Calculate weeks from start date to until date (inclusive)
    const start = new Date(date);
    const until = new Date(repeatUntil);
    const diffMs = until.getTime() - start.getTime();
    weeks = Math.max(1, Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1);
  } else if (repeatWeeks) {
    weeks = Math.max(1, parseInt(repeatWeeks) || 1);
  }

  const recurrenceId = weeks > 1 ? crypto.randomUUID() : null;

  const eventDates: Date[] = [];
  for (let w = 0; w < weeks; w++) {
    const base = new Date(date);
    base.setDate(base.getDate() + w * 7);
    eventDates.push(
      utcDay(`${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`)
    );
  }

  const created = await prisma.classEvent.createManyAndReturn({
    data: eventDates.map(eventDate => ({
      schoolYearId: w.year.id, groupName, subject, date: eventDate, startTime, endTime, classroom: classroom || null, recurrenceId, notes: notes || null,
    })),
  });
  await linkStudents(prisma, w.year.id, groupName, subject, eventDates);

  if (isWeekly && groupId) {
    const firstDate = new Date(date);
    const jsDay = firstDate.getUTCDay();
    const storedDay = jsDay === 0 ? 6 : jsDay - 1;

    const studentGroups = await prisma.studentGroup.findMany({
      where: { groupId },
      include: { student: { include: { enrollments: { where: { schoolYearId: w.year.id } } } } },
    });

    const enrollmentIds: string[] = [];
    for (const sg of studentGroups) {
      let studiesSubject = false;
      if (!sg.subjects) {
        studiesSubject = true;
      } else {
        try {
          const subs: string[] = JSON.parse(sg.subjects);
          studiesSubject = subs.length === 0 || subs.includes(subject);
        } catch { studiesSubject = true; }
      }
      if (!studiesSubject) continue;

      const enrollment = sg.student.enrollments.find(e => e.subject === subject);
      if (enrollment) enrollmentIds.push(enrollment.id);
    }

    if (enrollmentIds.length > 0) {
      await prisma.weeklySlot.deleteMany({ where: { enrollmentId: { in: enrollmentIds }, groupId } });
      await prisma.weeklySlot.createMany({
        data: enrollmentIds.map(enrollmentId => ({ enrollmentId, dayOfWeek: storedDay, startTime, endTime, groupId })),
      });
    }
  }

  return NextResponse.json(created, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const recurrenceId = searchParams.get("recurrenceId");

  if (recurrenceId) {
    // Delete all occurrences in the series
    const events = await prisma.classEvent.findMany({ where: { recurrenceId } });
    // Μια σειρά έχει συνήθως ένα (τμήμα, μάθημα) — ομαδοποίηση για ένα query ανά ζεύγος.
    const byClass = new Map<string, { groupName: string; subject: string; dates: Date[] }>();
    for (const ev of events) {
      const key = JSON.stringify([ev.groupName, ev.subject]);
      const entry = byClass.get(key) ?? { groupName: ev.groupName, subject: ev.subject, dates: [] };
      entry.dates.push(ev.date);
      byClass.set(key, entry);
    }
    for (const { groupName, subject, dates } of byClass.values()) {
      await unlinkStudents(prisma, w.year.id, groupName, subject, dates);
    }
    await prisma.classEvent.deleteMany({ where: { recurrenceId } });
    return NextResponse.json({ success: true });
  }

  if (!id) return NextResponse.json({ error: "id or recurrenceId required" }, { status: 400 });

  const event = await prisma.classEvent.findUnique({ where: { id } });
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await unlinkStudents(prisma, w.year.id, event.groupName, event.subject, [event.date]);
  await prisma.classEvent.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
