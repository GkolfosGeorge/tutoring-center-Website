"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CLASS_YEARS, DIRECTIONS_BY_CLASS } from "@/lib/subjects";

// Ο μαθητής υπάρχει στη βάση αλλά δεν συμμετέχει στο επιλεγμένο (τρέχον) έτος.
// Η προσθήκη κρατά όλα τα προσωπικά στοιχεία· μαθήματα/τμήματα ξεκινούν από το μηδέν.
export default function AddToYearPanel({
  studentId, yearName, defaultClassYear, defaultDirection,
}: { studentId: string; yearName: string; defaultClassYear: string; defaultDirection: string | null }) {
  const router = useRouter();
  const [classYear, setClassYear] = useState(defaultClassYear);
  const [direction, setDirection] = useState(defaultDirection ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const directions = DIRECTIONS_BY_CLASS[classYear] ?? [];

  async function add() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/students/${studentId}/year`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ classYear, direction: directions.length > 0 ? direction || null : null }),
    });
    setSaving(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Σφάλμα");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
      <p className="text-sm text-blue-900 font-medium mb-2">
        Ο μαθητής δεν συμμετέχει στο έτος {yearName}. Τα προσωπικά του στοιχεία έχουν διατηρηθεί.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Τάξη</label>
          <select value={classYear} onChange={e => { setClassYear(e.target.value); setDirection(""); }}
            className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm">
            {CLASS_YEARS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {directions.length > 0 && (
          <div>
            <label className="block text-xs text-gray-500 mb-1">Κατεύθυνση</label>
            <select value={direction} onChange={e => setDirection(e.target.value)}
              className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm">
              <option value="">—</option>
              {directions.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        )}
        <Button size="sm" onClick={add} disabled={saving}>{saving ? "Προσθήκη..." : `Προσθήκη στο ${yearName}`}</Button>
      </div>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
