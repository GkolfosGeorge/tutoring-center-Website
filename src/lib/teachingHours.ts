import { prisma } from "@/lib/prisma";

// "Ποιος καθηγητής το δίδαξε" ΔΕΝ αποθηκεύεται πάνω στο ClassEvent — υπολογίζεται
// εδώ, live, μέσω (groupName, subject) της κάθε ανάθεσης. Έτσι δεν μπαγιατεύει
// ποτέ, ανεξάρτητα από τη σειρά καταχώρησης μαθήματος/ανάθεσης (βλ. schema.prisma).
export async function getEventsForAssignments(
  assignments: { groupName: string; subject: string }[],
  range: { gte: Date; lt: Date },
  schoolYearId: string
) {
  if (assignments.length === 0) return [];
  return prisma.classEvent.findMany({
    where: {
      schoolYearId,
      date: range,
      OR: assignments.map((a) => ({ groupName: a.groupName, subject: a.subject })),
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });
}

function minutesBetween(start: string, end: string): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

export function hoursForEvents(events: { startTime: string; endTime: string }[]): number {
  const totalMinutes = events.reduce((sum, e) => sum + Math.max(0, minutesBetween(e.startTime, e.endTime)), 0);
  return Math.round((totalMinutes / 60) * 100) / 100;
}

export function monthRange(monthStr: string): { gte: Date; lt: Date } {
  const [y, m] = monthStr.split("-").map(Number);
  return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
}

export function currentMonthStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
