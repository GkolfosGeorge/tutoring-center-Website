// Collapses raw ClassEvent rows into a weekly recurring pattern per
// (recurrenceId, subject, time) — e.g. "Κάθε Πέμπτη 16:00–18:00". Used
// anywhere a group's schedule needs to be shown read-only (the source of
// truth for editing is always the Ημερολόγιο, see CLAUDE.md).

export type ScheduleClassEvent = {
  id: string;
  groupName: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  classroom?: string | null;
  recurrenceId?: string | null;
};

export type ScheduleSummary = {
  key: string;
  recurrenceId: string | null;
  groupName: string;
  subject: string;
  startTime: string;
  endTime: string;
  dayOfWeek: number; // 0=Κυριακή .. 6=Σάββατο (JS getUTCDay())
  lastDate: string;
  count: number;
  classroom: string | null;
  firstEventId: string;
};

export const DAYS_FULL = ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"];

export function buildScheduleSummaries(events: ScheduleClassEvent[]): ScheduleSummary[] {
  const map = new Map<string, ScheduleSummary>();
  for (const ev of events) {
    const key = `${ev.groupName}::${ev.recurrenceId ?? ev.id}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        recurrenceId: ev.recurrenceId ?? null,
        groupName: ev.groupName,
        subject: ev.subject,
        startTime: ev.startTime,
        endTime: ev.endTime,
        dayOfWeek: new Date(ev.date).getUTCDay(),
        lastDate: ev.date,
        count: 0,
        classroom: ev.classroom ?? null,
        firstEventId: ev.id,
      });
    }
    const s = map.get(key)!;
    s.count++;
    if (ev.date > s.lastDate) s.lastDate = ev.date;
  }
  return [...map.values()].sort((a, b) => a.subject.localeCompare(b.subject, "el"));
}

export function formatScheduleDate(iso: string) {
  const d = new Date(iso);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
}
