"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PublishButton({
  snapshot,
  removed,
  active,
  confirmRemovals,
}: {
  snapshot: string;
  removed: number;
  active: number;
  confirmRemovals: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function publish() {
    if (!confirm("Να δημοσιευτούν όλες οι αλλαγές;")) return;
    if (
      confirmRemovals &&
      !confirm(`ΠΡΟΣΟΧΗ: λείπουν ${removed} από τις ${active} ενεργές ερωτήσεις (πάνω από 10%). Θα απενεργοποιηθούν. Συνέχεια;`)
    )
      return;
    setBusy(true);
    setError("");
    const res = await fetch("/api/question-bank/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot, confirmRemovals }),
    }).catch(() => null);
    if (!res?.ok) {
      const data = await res?.json().catch(() => null);
      setError(data?.error ?? "Η δημοσίευση απέτυχε.");
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="ml-auto flex items-center gap-3">
      {error && <span className="text-sm text-red-600">{error}</span>}
      <button
        onClick={publish}
        disabled={busy}
        className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        {busy ? "Δημοσίευση…" : "Δημοσίευση"}
      </button>
    </div>
  );
}
