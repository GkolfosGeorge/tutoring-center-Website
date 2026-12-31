"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Κατέβασμα ενός PDF. Αν δεν είναι έτοιμο δείχνει ότι ετοιμάζεται και ρωτά κάθε 2″.
 * `autoStart`: για το τεστ που μόλις φτιάχτηκε — κατεβαίνει μόλις ετοιμαστεί.
 */
export default function PdfButton({
  testId,
  variant = "test",
  label,
  preparing,
  autoStart = false,
}: {
  testId: string;
  variant?: string;
  label: string;
  preparing: string;
  autoStart?: boolean;
}) {
  const [state, setState] = useState<"idle" | "preparing" | "failed">(autoStart ? "preparing" : "idle");
  const current = useRef(0);
  const base = `/api/theory-tests/${testId}`;
  const query = `?v=${variant}`;

  const poll = useCallback(
    async (retry: boolean) => {
      // Κάθε νέα αναμονή ακυρώνει την προηγούμενη.
      const mine = ++current.current;
      try {
        let again = retry;
        while (mine === current.current) {
          const res = await fetch(`${base}/status${query}${again ? "&retry=1" : ""}`, { cache: "no-store" });
          const { status } = await res.json();
          again = false;
          if (mine !== current.current) return;
          if (status === "preparing") {
            setState("preparing");
            await new Promise((resolve) => setTimeout(resolve, 2000));
            continue;
          }
          if (status !== "ready") break;
          setState("idle");
          window.location.assign(`${base}/pdf${query}`);
          return;
        }
        if (mine === current.current) setState("failed");
      } catch {
        if (mine === current.current) setState("failed");
      }
    },
    [base, query],
  );

  useEffect(() => {
    const ref = current;
    const timer = autoStart ? setTimeout(() => poll(false), 1000) : undefined;
    return () => {
      ref.current++;
      clearTimeout(timer);
    };
  }, [autoStart, poll]);

  return (
    <button
      type="button"
      disabled={state === "preparing"}
      onClick={() => {
        setState("preparing");
        poll(true);
      }}
      className="text-sm font-medium text-blue-700 hover:underline disabled:text-gray-500 disabled:no-underline whitespace-nowrap"
    >
      {state === "preparing" ? preparing : state === "failed" ? "Απέτυχε — δοκιμάστε ξανά" : label}
    </button>
  );
}
