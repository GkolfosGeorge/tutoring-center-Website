"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CLASS_YEARS } from "@/lib/subjects";

interface Student { id: string; name: string; classYear: string }

// Επόμενη τάξη. null = απόφοιτος (δεν περνά αυτόματα στο νέο έτος).
const NEXT_CLASS: Record<string, string | null> = {
  "Α' Γυμνασίου": "Β' Γυμνασίου",
  "Β' Γυμνασίου": "Γ' Γυμνασίου",
  "Γ' Γυμνασίου": "Α' Λυκείου",
  "Α' Λυκείου": "Β' Λυκείου",
  "Β' Λυκείου": "Γ' Λυκείου",
  "Γ' Λυκείου": null,
  "Α' ΕΠΑΛ": "Β' ΕΠΑΛ",
  "Β' ΕΠΑΛ": "Γ' ΕΠΑΛ",
  "Γ' ΕΠΑΛ": null,
};

export default function SchoolYearClient({
  current, years, upcoming, students,
}: {
  current: { id: string; name: string; startYear: number };
  years: { id: string; name: string; isCurrent: boolean }[];
  upcoming: { startYear: number; name: string }[];
  students: Student[];
}) {
  const [startYear, setStartYear] = useState(upcoming[0].startYear);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(() =>
    students.map((s) => {
      const next = NEXT_CLASS[s.classYear] ?? null;
      return { ...s, include: next !== null, newClass: next ?? s.classYear };
    }),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const included = useMemo(() => rows.filter((r) => r.include), [rows]);
  const newName = upcoming.find((u) => u.startYear === startYear)?.name ?? "";

  function update(id: string, patch: Partial<(typeof rows)[number]>) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function submit() {
    if (!confirm(
      `Δημιουργία εκπαιδευτικού έτους ${newName};\n\n` +
      `• Το ${current.name} θα γίνει αρχείο (μόνο για ανάγνωση).\n` +
      `• ${included.length} μαθητές περνούν στο νέο έτος με μηδενισμένα μαθήματα, τμήματα και πρόγραμμα.\n\n` +
      `Η ενέργεια δεν αναιρείται.`,
    )) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/school-year/rollover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startYear, students: included.map((r) => ({ id: r.id, classYear: r.newClass })) }),
    });
    if (!res.ok) {
      setSaving(false);
      setError((await res.json().catch(() => ({}))).error ?? "Σφάλμα");
      return;
    }
    window.location.href = "/admin/students";
  }

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Εκπαιδευτικά Έτη</h1>
      <p className="text-gray-500 mb-6">
        Τρέχον έτος: <strong>{current.name}</strong>. Τα προηγούμενα έτη μένουν αποθηκευμένα και ανοίγουν μόνο για ανάγνωση
        από το μενού πάνω δεξιά.
      </p>

      <Card className="mb-6">
        <CardHeader><CardTitle>Έτη</CardTitle></CardHeader>
        <CardContent>
          <ul className="divide-y divide-gray-100">
            {years.map((y) => (
              <li key={y.id} className="py-2 flex items-center justify-between text-sm">
                <span className="font-medium text-gray-800">{y.name}</span>
                <span className={y.isCurrent ? "text-green-600" : "text-gray-400"}>
                  {y.isCurrent ? "Τρέχον — επεξεργάσιμο" : "Αρχείο — μόνο ανάγνωση"}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {!open ? (
        <Button onClick={() => setOpen(true)}>Νέο εκπαιδευτικό έτος…</Button>
      ) : (
        <Card>
          <CardHeader><CardTitle>Νέο εκπαιδευτικό έτος</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Έτος</label>
              <select value={startYear} onChange={(e) => setStartYear(Number(e.target.value))}
                className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
                {upcoming.map((u) => <option key={u.startYear} value={u.startYear}>{u.name}</option>)}
              </select>
            </div>

            <div className="rounded-xl bg-gray-50 border border-gray-200 p-3 text-sm text-gray-600 space-y-1">
              <p><strong>Μεταφέρονται:</strong> όνομα, επικοινωνία, γονείς, ΑΦΜ/ΔΟΥ, λογαριασμός/κωδικός των επιλεγμένων μαθητών.</p>
              <p><strong>Μηδενίζονται για το νέο έτος:</strong> μαθήματα, κατευθύνσεις, τμήματα, ωρολόγιο πρόγραμμα, βαθμοί, απουσίες, διαγωνίσματα, αρχεία.</p>
              <p>Μαθητές που δεν επιλέγονται (π.χ. απόφοιτοι) μπορούν να προστεθούν αργότερα από την καρτέλα τους.</p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-gray-700">Μαθητές ({included.length}/{rows.length} επιλεγμένοι)</p>
                <div className="flex gap-3 text-xs">
                  <button className="text-blue-600 hover:underline" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, include: true })))}>Όλοι</button>
                  <button className="text-blue-600 hover:underline" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, include: NEXT_CLASS[r.classYear] !== null })))}>Εκτός αποφοίτων</button>
                  <button className="text-blue-600 hover:underline" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, include: false })))}>Κανένας</button>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100">
                {rows.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <input type="checkbox" checked={r.include} onChange={(e) => update(r.id, { include: e.target.checked })} />
                    <span className="flex-1 font-medium text-gray-800">{r.name}</span>
                    <span className="text-gray-400 text-xs w-28 text-right">{r.classYear}</span>
                    <span className="text-gray-300">→</span>
                    <select value={r.newClass} disabled={!r.include} onChange={(e) => update(r.id, { newClass: e.target.value })}
                      className="h-8 rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:opacity-40">
                      {CLASS_YEARS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-3">
              <Button onClick={submit} disabled={saving}>{saving ? "Δημιουργία..." : `Δημιουργία ${newName}`}</Button>
              <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Ακύρωση</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
