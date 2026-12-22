"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface YearOption { id: string; name: string; isCurrent: boolean }

// Επιλογέας εκπαιδευτικού έτους (πάνω στο sidebar). Τα παλιά έτη ανοίγουν μόνο για ανάγνωση.
export default function YearSwitcher({ years, selectedId }: { years: YearOption[]; selectedId: string }) {
  const router = useRouter();

  async function change(id: string) {
    await fetch("/api/school-year/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
    // Οι σελίδες φορτώνουν δεδομένα client-side· πλήρης επαναφόρτωση ώστε να ανανεωθούν όλα.
    window.location.reload();
  }

  return (
    <div className="flex items-center gap-2 ml-auto">
      <label className="text-xs text-gray-500 hidden sm:block">Εκπαιδευτικό έτος</label>
      <select
        value={selectedId}
        onChange={(e) => change(e.target.value)}
        className="h-9 rounded-lg bg-white border border-gray-300 text-gray-800 text-sm px-2 focus:outline-none focus:border-blue-500"
      >
        {years.map((y) => (
          <option key={y.id} value={y.id}>
            {y.name}{y.isCurrent ? " (τρέχον)" : " — αρχείο"}
          </option>
        ))}
      </select>
      <Link href="/admin/school-year" className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50">
        Διαχείριση ετών
      </Link>
    </div>
  );
}

// Σε αρχειοθετημένο έτος κάθε αίτημα εγγραφής απορρίπτεται από τον server (403)·
// εδώ το εμφανίζουμε καθαρά αντί να φαίνεται ότι "δεν έγινε τίποτα".
export function ArchivedYearGuard({ yearName }: { yearName: string }) {
  useEffect(() => {
    const original = window.fetch;
    window.fetch = async (...args) => {
      const res = await original(...args);
      if (res.status === 403) {
        const body = await res.clone().json().catch(() => null);
        if (body?.error?.includes("αρχειοθετημένο")) {
          alert(`Το εκπαιδευτικό έτος ${yearName} είναι αρχειοθετημένο (μόνο για ανάγνωση). Επίλεξε το τρέχον έτος για αλλαγές.`);
        }
      }
      return res;
    };
    return () => { window.fetch = original; };
  }, [yearName]);

  return (
    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
      Βλέπεις το αρχειοθετημένο έτος <strong>{yearName}</strong> — μόνο για ανάγνωση.
    </div>
  );
}
