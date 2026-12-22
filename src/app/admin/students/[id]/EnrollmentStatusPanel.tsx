"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

function fmt(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

// Διακοπή φοίτησης / αφαίρεση από το έτος. Τα δεδομένα μέχρι τη διακοπή διατηρούνται.
export default function EnrollmentStatusPanel({
  studentId, endedAt, endReason, readOnly,
}: { studentId: string; endedAt: string | null; endReason: string | null; readOnly: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function call(method: "PATCH" | "DELETE", body?: object) {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/students/${studentId}/year`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Σφάλμα");
      return false;
    }
    return true;
  }

  async function end() {
    if (await call("PATCH", { endedAt: date, endReason: reason })) { setOpen(false); router.refresh(); }
  }
  async function undo() {
    if (await call("PATCH", { endedAt: null })) router.refresh();
  }
  async function remove() {
    if (!confirm("Αφαίρεση του μαθητή από αυτό το έτος; Ο μαθητής δεν διαγράφεται και παραμένει στα άλλα έτη.")) return;
    if (await call("DELETE")) window.location.href = "/admin/students";
  }

  if (endedAt) {
    return (
      <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800 flex items-center gap-3 flex-wrap">
        <span>
          Διέκοψε τη φοίτηση στις <strong>{fmt(endedAt)}</strong>{endReason ? ` — ${endReason}` : ""}. Τα δεδομένα μέχρι τότε διατηρούνται.
        </span>
        {!readOnly && <Button size="sm" variant="outline" onClick={undo} disabled={busy}>Αναίρεση διακοπής</Button>}
        {error && <span className="text-xs">{error}</span>}
      </div>
    );
  }
  if (readOnly) return null;

  return (
    <div className="mb-4">
      {!open ? (
        <div className="flex gap-2 flex-wrap items-center">
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>Διακοπή φοίτησης</Button>
          <Button size="sm" variant="ghost" onClick={remove} disabled={busy} className="text-gray-500">Αφαίρεση από το έτος</Button>
          {error && <span className="text-xs text-red-600">{error}</span>}
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-3 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Τελευταία ημέρα φοίτησης</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-gray-200 px-2 text-sm" />
          </div>
          <div className="flex-1 min-w-48">
            <label className="block text-xs text-gray-500 mb-1">Αιτιολογία (προαιρετικά)</label>
            <input value={reason} onChange={(e) => setReason(e.target.value)} className="h-9 w-full rounded-lg border border-gray-200 px-2 text-sm" />
          </div>
          <Button size="sm" onClick={end} disabled={busy || !date}>Καταχώρηση</Button>
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Ακύρωση</Button>
          {error && <span className="text-xs text-red-600 w-full">{error}</span>}
        </div>
      )}
    </div>
  );
}
