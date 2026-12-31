import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSelectedYear } from "@/lib/schoolYear";
import PdfButton from "@/components/theory-test/PdfButton";
import TestForm from "@/components/theory-test/TestForm";
import { DIFFICULTY_NAMES } from "@/lib/theoryTest/config";
import { formatDate, formatUnits } from "@/lib/theoryTest/latex";

const SHOWN = 200;

// Χωρίς τόνους και πεζά, ώστε «Γκόλφος» να βρίσκει «ΓΚΟΛΦΟΣ».
const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleUpperCase("el-GR");

export default async function AdminTheoryTestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; day?: string }>;
}) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") redirect("/login");

  const { q = "", day = "" } = await searchParams;
  const year = await getSelectedYear();
  const [units, all] = await Promise.all([
    prisma.bankUnit.findMany({ orderBy: { number: "asc" } }),
    prisma.theoryTest.findMany({
      where: { schoolYearId: year.id, ...(day ? { day } : {}) },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const needle = normalize(q.trim());
  const found = needle ? all.filter((t) => normalize(`${t.code} ${t.studentName ?? ""}`).includes(needle)) : all;
  const allUnits = units.map((u) => u.number);

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Τεστ Θεωρίας</h1>
        <p className="text-sm text-gray-500 mt-1">Νέο τεστ από εδώ = τεστ τάξης, με κενή γραμμή για το ονοματεπώνυμο.</p>
      </div>

      {year.isCurrent && <TestForm units={units} />}

      <form className="flex flex-wrap gap-2 items-end">
        <label className="text-sm text-gray-700">
          Κωδικός ή μαθητής
          <input name="q" defaultValue={q} className="block border border-gray-300 rounded-md px-3 py-1.5 text-sm" />
        </label>
        <label className="text-sm text-gray-700">
          Ημερομηνία
          <input type="date" name="day" defaultValue={day} className="block border border-gray-300 rounded-md px-3 py-1.5 text-sm" />
        </label>
        <button className="bg-gray-900 text-white text-sm rounded-md px-4 py-2">Αναζήτηση</button>
        {(q || day) && (
          <a href="/admin/theory-tests" className="text-sm text-blue-700 hover:underline py-2">
            Καθαρισμός
          </a>
        )}
      </form>

      <section className="space-y-2">
        <p className="text-sm text-gray-500">
          {found.length} τεστ{found.length > SHOWN && ` (φαίνονται τα ${SHOWN} πιο πρόσφατα)`}
        </p>
        {found.slice(0, SHOWN).map((t) => (
          <div key={t.id} className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p>
                <span className="font-semibold text-gray-900">{t.code}</span>
                <span className="ml-3 text-gray-900">{t.studentName ?? "Τεστ τάξης"}</span>
              </p>
              <p className="text-gray-500">
                {formatDate(t.createdAt)} · Ενότητες {formatUnits(t.units, allUnits).replaceAll("--", "–")} ·{" "}
                {DIFFICULTY_NAMES[t.difficulty]}
              </p>
            </div>
            <div className="flex gap-4">
              <PdfButton testId={t.id} label="Τεστ" preparing="Ετοιμάζεται…" />
              <PdfButton testId={t.id} variant="lyseis" label="Λύσεις" preparing="Ετοιμάζεται…" />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
