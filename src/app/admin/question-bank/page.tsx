import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { loadBankState, snapshotId } from "@/lib/questionBank/store";
import { needsRemovalConfirm, TYPE_NAMES, type BankContent } from "@/lib/questionBank/diff";
import PublishButton from "./PublishButton";

export const dynamic = "force-dynamic";

const difficulty = (d: number | null) => (d === null ? "χωρίς δυσκολία" : `δυσκολία ${d}`);

const info = (q: BankContent) =>
  [
    `ενότητα ${String(q.unit).padStart(2, "0")}`,
    TYPE_NAMES[q.type],
    difficulty(q.difficulty),
    q.inTests ? "σε τεστ" : "ΟΧΙ σε τεστ",
    q.family && `ομάδα ${q.family}`,
  ]
    .filter(Boolean)
    .join(" · ");

/** Κείμενο LaTeX· με `other` σημειώνονται οι γραμμές που δεν υπάρχουν στην άλλη πλευρά. */
function Tex({ text, other, mark }: { text: string; other?: string; mark?: string }) {
  const otherLines = other === undefined ? null : new Set(other.split("\n"));
  return (
    <pre className="whitespace-pre-wrap break-words text-xs bg-gray-50 border border-gray-200 rounded-md p-3 font-mono">
      {text.split("\n").map((line, i) => (
        <div key={i} className={otherLines && !otherLines.has(line) ? mark : undefined}>
          {line || " "}
        </div>
      ))}
    </pre>
  );
}

function Item({ code, note, children }: { code: string; note: string; children: React.ReactNode }) {
  return (
    <details className="bg-white border border-gray-200 rounded-lg">
      <summary className="cursor-pointer px-4 py-2 text-sm">
        <span className="font-semibold text-gray-900">{code}</span>
        <span className="text-gray-500 ml-3">{note}</span>
      </summary>
      <div className="px-4 pb-4 space-y-3">{children}</div>
    </details>
  );
}

function Full({ q }: { q: BankContent }) {
  return (
    <>
      <p className="text-xs text-gray-500">{info(q)}</p>
      <Tex text={q.question} />
      <p className="text-xs font-semibold text-gray-700">Λύση</p>
      <Tex text={q.solution} />
    </>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (!count) return null;
  return (
    <section className="space-y-2">
      <h2 className="font-semibold text-gray-900">
        {title} ({count})
      </h2>
      {children}
    </section>
  );
}

export default async function QuestionBankPage() {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") redirect("/login");

  const { meta, published, diff, unitsChanged, figures } = await loadBankState();
  const { added, changed, removed } = diff;
  const hasChanges = added.length + changed.length + removed.length > 0 || unitsChanged;

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Τράπεζα Ερωτήσεων</h1>
        <p className="text-sm text-gray-500 mt-1">
          {published.length} ενεργές ερωτήσεις δημοσιευμένες.
          {meta &&
            ` Τελευταία αποστολή: ${meta.uploadedAt.toLocaleString("el-GR", { timeZone: "Europe/Athens" })}, ${meta.questionCount} ερωτήσεις (${meta.commitSha.slice(0, 7)}).`}
        </p>
      </div>

      {!meta && <p className="text-gray-600">Δεν έχει σταλεί ακόμα τίποτα από το repo της τράπεζας.</p>}
      {meta && !hasChanges && <p className="text-gray-600">Δεν υπάρχουν αλλαγές προς δημοσίευση.</p>}

      {meta && hasChanges && (
        <div className="bg-white border border-gray-200 rounded-lg p-4 flex flex-wrap items-center gap-4">
          <p className="font-medium text-gray-900">
            {added.length} νέες, {changed.length} άλλαξαν, {removed.length} διαγράφηκαν
            {unitsChanged && " · άλλαξαν οι τίτλοι ενοτήτων"}
          </p>
          <PublishButton
            key={snapshotId(meta)}
            snapshot={snapshotId(meta)}
            removed={removed.length}
            active={published.length}
            confirmRemovals={needsRemovalConfirm(removed.length, published.length)}
          />
        </div>
      )}

      <Section title="Διαγράφηκαν" count={removed.length}>
        {removed.map((q) => (
          <Item key={q.code} code={q.code} note={info(q)}>
            <Full q={q} />
          </Item>
        ))}
      </Section>

      <Section title="Άλλαξαν" count={changed.length}>
        {changed.map(({ before, after, fields }) => (
          <Item key={after.code} code={after.code} note={fields.join(", ")}>
            <div className="grid md:grid-cols-2 gap-3">
              {[
                { title: "Πριν", q: before, other: after, mark: "bg-red-100" },
                { title: "Μετά", q: after, other: before, mark: "bg-green-100" },
              ].map(({ title, q, other, mark }) => (
                <div key={title} className="space-y-2 min-w-0">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500">{info(q)}</p>
                  <Tex text={q.question} other={other.question} mark={mark} />
                  <p className="text-xs font-semibold text-gray-700">Λύση</p>
                  <Tex text={q.solution} other={other.solution} mark={mark} />
                </div>
              ))}
            </div>
            {Object.keys(after.figures)
              .filter((name) => before.figures[name] !== after.figures[name])
              .map((name) => (
                <div key={name} className="space-y-1">
                  <p className="text-xs font-semibold text-gray-700">Νέο περιεχόμενο σχήματος {name}</p>
                  <Tex text={figures.get(name) ?? ""} />
                </div>
              ))}
          </Item>
        ))}
      </Section>

      <Section title="Νέες" count={added.length}>
        {added.map((q) => (
          <Item key={q.code} code={q.code} note={info(q)}>
            <Full q={q} />
          </Item>
        ))}
      </Section>
    </div>
  );
}
