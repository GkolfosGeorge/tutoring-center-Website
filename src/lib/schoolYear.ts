import { cache } from "react";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Εκπαιδευτικά έτη. Μόνο το τρέχον έτος (isCurrent) είναι επεξεργάσιμο — τα παλιά
// είναι read-only, ακόμα και για τον admin. Ο admin διαλέγει ποιο έτος βλέπει
// μέσω cookie· οι μαθητές (/dashboard) βλέπουν πάντα το τρέχον.

export const YEAR_COOKIE = "adminYear";

export interface YearCtx {
  id: string;
  name: string;
  startYear: number;
  isCurrent: boolean;
  /** true = παλιό έτος, απαγορεύεται κάθε εγγραφή */
  locked: boolean;
}

function toCtx(y: { id: string; name: string; startYear: number; isCurrent: boolean }): YearCtx {
  return { ...y, locked: !y.isCurrent };
}

export function yearName(startYear: number): string {
  return `${startYear}-${startYear + 1}`;
}

/** Το τρέχον έτος. Αν για κάποιο λόγο δεν υπάρχει, δημιουργείται το έτος του ημερολογίου. */
export const getCurrentYear = cache(async (): Promise<YearCtx> => {
  const cur = await prisma.schoolYear.findFirst({ where: { isCurrent: true } });
  if (cur) return toCtx(cur);
  // Σχολική χρονιά ξεκινά Σεπτέμβριο
  const now = new Date();
  const start = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const created = await prisma.schoolYear.upsert({
    where: { startYear: start },
    update: { isCurrent: true },
    create: { name: yearName(start), startYear: start, isCurrent: true },
  });
  return toCtx(created);
});

/** Το έτος που βλέπει ο admin (cookie), αλλιώς το τρέχον. */
export const getSelectedYear = cache(async (): Promise<YearCtx> => {
  const c = (await cookies()).get(YEAR_COOKIE)?.value;
  if (c) {
    const y = await prisma.schoolYear.findUnique({ where: { id: c } });
    if (y) return toCtx(y);
  }
  return getCurrentYear();
});

export async function listYears(): Promise<YearCtx[]> {
  const ys = await prisma.schoolYear.findMany({ orderBy: { startYear: "desc" } });
  return ys.map(toCtx);
}

/**
 * Για κάθε API route που ΓΡΑΦΕΙ δεδομένα έτους: επιστρέφει το επιλεγμένο έτος αν
 * είναι το τρέχον, αλλιώς απάντηση 403.
 */
export async function getWritableYear(): Promise<{ year: YearCtx; error?: undefined } | { year?: undefined; error: NextResponse }> {
  const year = await getSelectedYear();
  if (year.locked) {
    return {
      error: NextResponse.json(
        { error: `Το εκπαιδευτικό έτος ${year.name} είναι αρχειοθετημένο (μόνο για ανάγνωση).` },
        { status: 403 },
      ),
    };
  }
  return { year };
}

/** Επιλογές για το dropdown «νέο έτος»: από το επόμενο του τελευταίου και για `count` έτη. */
export function upcomingYearOptions(lastStartYear: number, count = 8): { startYear: number; name: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const s = lastStartYear + 1 + i;
    return { startYear: s, name: yearName(s) };
  });
}
