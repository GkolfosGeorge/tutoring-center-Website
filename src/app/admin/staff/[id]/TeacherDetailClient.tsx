"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type EventRow = {
  id: string;
  groupName: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  recurrenceId: string | null;
};
type Detail = {
  fullName: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  assignments: { groupId: string; groupName: string; classYear: string | null; subject: string }[];
  month: string;
  summary: { completedHours: number; upcomingHours: number; extraSessions: number; totalHours: number };
  events: EventRow[];
};

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default function TeacherDetailClient({ id }: { id: string }) {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/staff-teachers/${id}?month=${month}`)
      .then((r) => r.json())
      .then(setDetail)
      .finally(() => setLoading(false));
  }, [id, month]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !detail) return <p className="text-sm text-gray-400">Φόρτωση...</p>;

  return (
    <div className="max-w-3xl mx-auto">
      <Link href="/admin/staff" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={14} /> Πίσω στους διδάσκοντες
      </Link>

      <h1 className="text-xl font-semibold text-gray-900">{detail.fullName}</h1>
      <div className="flex flex-wrap gap-1 mb-5 mt-1">
        {detail.assignments.map((a) => (
          <span key={a.groupId} className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
            {a.groupName} · {a.subject}
          </span>
        ))}
        {detail.assignments.length === 0 && <span className="text-xs text-gray-400">Χωρίς τμήματα</span>}
      </div>

      <Card className="mb-4">
        <CardContent className="p-4 space-y-1 text-sm text-gray-600">
          {detail.email && <p>Email: {detail.email}</p>}
          {detail.phone && <p>Τηλέφωνο: {detail.phone}</p>}
          {detail.notes && <p className="text-gray-500">{detail.notes}</p>}
          {!detail.email && !detail.phone && !detail.notes && <p className="text-gray-400">Χωρίς επιπλέον στοιχεία.</p>}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setMonth((m) => shiftMonth(m, -1))} className="text-gray-400 hover:text-gray-700">
          <ChevronLeft size={18} />
        </button>
        <span className="text-sm font-medium text-gray-700">{month}</span>
        <button onClick={() => setMonth((m) => shiftMonth(m, 1))} className="text-gray-400 hover:text-gray-700">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        <Card><CardContent className="p-3 text-center">
          <p className="text-lg font-semibold text-gray-900">{detail.summary.completedHours}</p>
          <p className="text-[11px] text-gray-500">Πραγματοποιήθηκαν</p>
        </CardContent></Card>
        <Card><CardContent className="p-3 text-center">
          <p className="text-lg font-semibold text-gray-900">{detail.summary.upcomingHours}</p>
          <p className="text-[11px] text-gray-500">Προγραμματισμένες</p>
        </CardContent></Card>
        <Card><CardContent className="p-3 text-center">
          <p className="text-lg font-semibold text-gray-900">{detail.summary.extraSessions}</p>
          <p className="text-[11px] text-gray-500">Έκτακτα</p>
        </CardContent></Card>
        <Card><CardContent className="p-3 text-center">
          <p className="text-lg font-semibold text-gray-900">{detail.summary.totalHours}</p>
          <p className="text-[11px] text-gray-500">Σύνολο ωρών</p>
        </CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-4">
          {detail.events.length === 0 ? (
            <p className="text-sm text-gray-400">Καμία συνεδρία αυτόν τον μήνα.</p>
          ) : (
            <div className="space-y-1">
              {detail.events.map((e) => (
                <div key={e.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0 text-sm">
                  <div>
                    <p className="text-gray-800">{e.groupName} · {e.subject}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(e.date).toLocaleDateString("el-GR", { timeZone: "UTC" })} · {e.startTime}–{e.endTime}
                      {!e.recurrenceId && " · έκτακτο"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
