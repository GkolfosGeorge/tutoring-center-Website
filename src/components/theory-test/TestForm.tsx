"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DIFFICULTY_NAMES } from "@/lib/theoryTest/config";
import PdfButton from "./PdfButton";

export interface UnitOption {
  number: number;
  title: string;
}

// Οι τίτλοι της τράπεζας έχουν λίγο LaTeX (π.χ. $x_0$).
const plain = (title: string) => title.replace(/\$x_0\$/g, "x₀").replace(/\$/g, "");

export default function TestForm({ units, remaining }: { units: UnitOption[]; remaining?: number }) {
  const router = useRouter();
  const [selected, setSelected] = useState<number[]>([]);
  const [difficulty, setDifficulty] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ id: string; code: string } | null>(null);
  const exhausted = remaining !== undefined && remaining <= 0;

  const toggle = (n: number) =>
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));

  async function submit() {
    setBusy(true);
    setError("");
    setCreated(null);
    try {
      const res = await fetch("/api/theory-tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ units: selected, difficulty }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error ?? "Η δημιουργία απέτυχε.");
      else {
        setCreated(data);
        router.refresh();
      }
    } catch {
      setError("Δεν υπάρχει σύνδεση. Δοκιμάστε ξανά.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-semibold text-gray-900">Ενότητες ({selected.length})</h2>
        <div className="flex gap-3 text-sm">
          <button type="button" className="text-blue-700 hover:underline" onClick={() => setSelected(units.map((u) => u.number))}>
            Όλες
          </button>
          <button type="button" className="text-blue-700 hover:underline" onClick={() => setSelected([])}>
            Καμία
          </button>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
        {units.map((u) => (
          <label key={u.number} className="flex items-start gap-2 text-sm py-1 cursor-pointer">
            <input type="checkbox" className="mt-0.5 shrink-0" checked={selected.includes(u.number)} onChange={() => toggle(u.number)} />
            <span className="text-gray-700">
              <span className="font-semibold text-gray-900">{String(u.number).padStart(2, "0")}</span> {plain(u.title)}
            </span>
          </label>
        ))}
      </div>

      <fieldset className="flex flex-wrap items-center gap-4">
        <legend className="font-semibold text-gray-900 mb-1">Δυσκολία</legend>
        {Object.entries(DIFFICULTY_NAMES).map(([value, name]) => (
          <label key={value} className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="radio" name="difficulty" checked={difficulty === Number(value)} onChange={() => setDifficulty(Number(value))} />
            {name}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={submit}
          disabled={busy || exhausted || !selected.length}
          className="bg-blue-700 text-white text-sm font-medium rounded-md px-4 py-2 disabled:opacity-50"
        >
          {busy ? "Δημιουργία…" : "Δημιουργία τεστ θεωρίας"}
        </button>
        {remaining !== undefined && (
          <p className="text-sm text-gray-500">
            {exhausted ? "Έχετε φτάσει το όριο για σήμερα." : `Απομένουν ${remaining} για σήμερα.`}
          </p>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {created && (
        <p className="text-sm text-gray-700">
          Τεστ {created.code}:{" "}
          <PdfButton key={created.id} testId={created.id} autoStart label="Λήψη PDF" preparing="Το τεστ ετοιμάζεται…" />
        </p>
      )}
    </div>
  );
}
