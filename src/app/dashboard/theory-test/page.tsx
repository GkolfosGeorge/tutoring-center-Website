import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentYear } from "@/lib/schoolYear";
import PdfButton from "@/components/theory-test/PdfButton";
import TestForm from "@/components/theory-test/TestForm";
import { DAILY_LIMIT, DIFFICULTY_NAMES } from "@/lib/theoryTest/config";
import { formatDate, formatUnits } from "@/lib/theoryTest/latex";
import { canStudentCreate, testsToday } from "@/lib/theoryTest/store";

export default async function TheoryTestPage() {
  const session = await auth();
  const profileId = (session?.user as any)?.studentProfileId as string | null;
  if (!session) redirect("/login");
  if (!profileId) redirect("/dashboard");

  const year = await getCurrentYear();
  const [allowed, today, units, tests] = await Promise.all([
    canStudentCreate(profileId, year.id),
    testsToday(profileId),
    prisma.bankUnit.findMany({ orderBy: { number: "asc" } }),
    prisma.theoryTest.findMany({ where: { studentId: profileId }, orderBy: { createdAt: "desc" }, take: 200 }),
  ]);
  const allUnits = units.map((u) => u.number);

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900">Τεστ θεωρίας — Μαθηματικά</h1>

      {allowed ? (
        <TestForm units={units} remaining={DAILY_LIMIT - today} />
      ) : (
        <p className="text-gray-600">Η δημιουργία τεστ είναι διαθέσιμη στους μαθητές της Γ΄ Λυκείου.</p>
      )}

      <section className="space-y-2">
        <h2 className="font-semibold text-gray-900">Τα τεστ μου</h2>
        {!tests.length && <p className="text-sm text-gray-500">Δεν έχετε φτιάξει ακόμα τεστ.</p>}
        {tests.map((t) => (
          <div key={t.id} className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm">
              <p className="font-semibold text-gray-900">{t.code}</p>
              <p className="text-gray-500">
                {formatDate(t.createdAt)} · Ενότητες {formatUnits(t.units, allUnits).replaceAll("--", "–")} ·{" "}
                {DIFFICULTY_NAMES[t.difficulty]}
              </p>
            </div>
            <PdfButton testId={t.id} label="Λήψη PDF" preparing="Το τεστ ετοιμάζεται…" />
          </div>
        ))}
      </section>
    </div>
  );
}
