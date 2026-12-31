// Ανάγνωση αναμονής/δημοσιευμένων και δημοσίευση. Βλ. diff.ts για τη λογική σύγκρισης.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { diffBank, figureRefs, needsRemovalConfirm, type PublishedQuestion, type StagedQuestion } from "./diff";

type Db = Prisma.TransactionClient;

export class PublishError extends Error {
  constructor(message: string, public status = 409) {
    super(message);
  }
}

/** Ταυτότητα του περιεχομένου της αναμονής — ό,τι είδε ο admin πριν πατήσει «Δημοσίευση». */
export const snapshotId = (m: { commitSha: string; uploadedAt: Date }) => `${m.commitSha}:${m.uploadedAt.getTime()}`;

export async function loadBankState(db: Db = prisma) {
  const meta = await db.bankStagingMeta.findUnique({ where: { id: 1 } });
  const [stagedRows, figureRows, stagedUnits, current, units] = await Promise.all([
    db.bankStagingQuestion.findMany(),
    db.bankStagingFigure.findMany(),
    db.bankStagingUnit.findMany({ orderBy: { number: "asc" } }),
    db.bankQuestion.findMany({ where: { isCurrent: true } }),
    db.bankUnit.findMany({ orderBy: { number: "asc" } }),
  ]);

  const figures = new Map(figureRows.map((f) => [f.name, f.content]));
  const staged: StagedQuestion[] = stagedRows.map((q) => ({
    ...q,
    figures: figureRefs([q.question, q.solution], figures),
  }));
  const published: PublishedQuestion[] = current.map(
    ({ id: _id, isCurrent: _c, publicationId: _p, createdAt: _d, figures: f, ...q }) => ({
      ...q,
      figures: f as Record<string, string>,
    }),
  );

  const unitKey = (u: { number: number; title: string }[]) => JSON.stringify(u.map((x) => [x.number, x.title]));
  return {
    meta,
    staged,
    published,
    figures,
    stagedUnits,
    // Χωρίς αναμονή δεν υπάρχει τίποτα να συγκριθεί (όχι «όλα διαγράφηκαν»).
    diff: meta ? diffBank(published, staged) : { added: [], changed: [], removed: [] },
    unitsChanged: !!meta && unitKey(stagedUnits) !== unitKey(units),
  };
}

export async function publishBank(snapshot: string, confirmRemovals: boolean) {
  return prisma.$transaction(
    async (tx) => {
      const { meta, staged, published, figures, stagedUnits, diff, unitsChanged } = await loadBankState(tx);
      if (!meta) throw new PublishError("Δεν υπάρχει τίποτα σε αναμονή.");
      if (snapshotId(meta) !== snapshot) {
        throw new PublishError("Η αναμονή άλλαξε στο μεταξύ. Ανανεώστε τη σελίδα και ελέγξτε ξανά.");
      }
      if (!staged.length || staged.length !== meta.questionCount) {
        throw new PublishError("Η αναμονή είναι άδεια ή ελλιπής. Ξανατρέξτε το Action της τράπεζας.");
      }
      const { added, changed, removed } = diff;
      if (!added.length && !changed.length && !removed.length && !unitsChanged) {
        throw new PublishError("Δεν υπάρχουν αλλαγές.");
      }
      if (needsRemovalConfirm(removed.length, published.length) && !confirmRemovals) {
        throw new PublishError(`Λείπουν ${removed.length} από ${published.length} ερωτήσεις. Χρειάζεται επιβεβαίωση.`);
      }

      const publication = await tx.bankPublication.create({
        data: { commitSha: meta.commitSha, added: added.length, changed: changed.length, removed: removed.length },
      });

      // Νέος αριθμός έκδοσης: η μεγαλύτερη που υπήρξε ποτέ + 1 (και για κωδικό που επανέρχεται).
      const writes = [...added, ...changed.map((c) => c.after)];
      const last = await tx.bankQuestion.groupBy({
        by: ["code"],
        where: { code: { in: writes.map((q) => q.code) } },
        _max: { version: true },
      });
      const lastVersion = new Map(last.map((r) => [r.code, r._max.version ?? 0]));

      await tx.bankQuestion.updateMany({
        where: {
          isCurrent: true,
          code: { in: [...changed.map((c) => c.after.code), ...removed.map((q) => q.code)] },
        },
        data: { isCurrent: false },
      });
      await tx.bankFigure.createMany({
        data: writes.flatMap((q) =>
          Object.entries(q.figures).map(([name, hash]) => ({ name, hash, content: figures.get(name)! })),
        ),
        skipDuplicates: true,
      });
      await tx.bankQuestion.createMany({
        data: writes.map((q) => ({
          ...q,
          version: (lastVersion.get(q.code) ?? 0) + 1,
          publicationId: publication.id,
        })),
      });
      await tx.bankUnit.deleteMany();
      await tx.bankUnit.createMany({ data: stagedUnits });

      return { added: added.length, changed: changed.length, removed: removed.length };
    },
    { isolationLevel: "Serializable", timeout: 60_000, maxWait: 20_000 },
  );
}
