// Τα PDF των τεστ: ιδιωτικός φάκελος στον δίσκο, μία παραγωγή τη φορά (ο server έχει
// 1 vCPU) και διαγραφή μετά από PDF_RETENTION_DAYS. Ό,τι σβηστεί ξαναφτιάχνεται από τη βάση.
import { existsSync } from "node:fs";
import { readdir, readFile, stat, unlink } from "node:fs/promises";
import { join } from "node:path";
import { prisma } from "@/lib/prisma";
import { uploadRoot } from "@/lib/uploadStorage";
import { compilePdf, TEMPLATE_DIR } from "./compile";
import { PDF_RETENTION_DAYS } from "./config";
import { estimatePages, renderTest, type TexQuestion } from "./latex";

export type Variant = "test" | "lyseis";
export type PdfStatus = "ready" | "preparing" | "failed";

interface Job {
  testId: string;
  variant: Variant;
  /** Μικρότερο = νωρίτερα. Το τεστ που περιμένει κάποιος προηγείται των λύσεων. */
  priority: number;
}

interface Queue {
  waiting: Job[];
  running: Job | null;
  failed: Set<string>;
}

// Στο globalThis, ώστε να υπάρχει μία ουρά ακόμα κι αν το module φορτωθεί δύο φορές.
const g = globalThis as unknown as { theoryTestQueue?: Queue };
const queue: Queue = (g.theoryTestQueue ??= { waiting: [], running: null, failed: new Set() });

const keyOf = (testId: string, variant: Variant) => `${testId}-${variant}`;

export const pdfDir = () => process.env.THEORY_TEST_DIR || join(/* turbopackIgnore: true */ uploadRoot(), "theory-tests");
export const pdfPath = (testId: string, variant: Variant) => join(pdfDir(), `${keyOf(testId, variant)}.pdf`);

export function enqueuePdf(testId: string, variant: Variant, priority = variant === "test" ? 0 : 1) {
  const key = keyOf(testId, variant);
  queue.failed.delete(key);
  if (queue.running && keyOf(queue.running.testId, queue.running.variant) === key) return;
  const existing = queue.waiting.find((j) => keyOf(j.testId, j.variant) === key);
  if (existing) existing.priority = Math.min(existing.priority, priority);
  else queue.waiting.push({ testId, variant, priority });
  void work();
}

/** Κατάσταση ενός PDF. Αν λείπει (π.χ. σβήστηκε λόγω ηλικίας) μπαίνει στην ουρά. */
export function requestPdf(testId: string, variant: Variant, retry = false): PdfStatus {
  if (existsSync(pdfPath(testId, variant))) return "ready";
  if (queue.failed.has(keyOf(testId, variant)) && !retry) return "failed";
  // Ζητήθηκε τώρα από άνθρωπο: προηγείται.
  enqueuePdf(testId, variant, 0);
  return "preparing";
}

async function work() {
  if (queue.running) return;
  // sort σταθερό: ίδια προτεραιότητα → σειρά άφιξης.
  queue.waiting.sort((a, b) => a.priority - b.priority);
  const job = queue.waiting.shift();
  if (!job) return;
  queue.running = job;
  try {
    if (!existsSync(pdfPath(job.testId, job.variant))) await generate(job.testId, job.variant);
  } catch (e) {
    queue.failed.add(keyOf(job.testId, job.variant));
    console.error(`Αποτυχία PDF τεστ ${job.testId} (${job.variant})`, e);
  } finally {
    queue.running = null;
    void work();
  }
}

async function generate(testId: string, variant: Variant) {
  const test = await prisma.theoryTest.findUnique({
    where: { id: testId },
    include: { items: { orderBy: { position: "asc" }, include: { question: true } } },
  });
  if (!test) return;

  const refs = test.items.flatMap((i) => Object.entries(i.question.figures as Record<string, string>));
  const [figureRows, units, template] = await Promise.all([
    refs.length
      ? prisma.bankFigure.findMany({ where: { OR: refs.map(([name, hash]) => ({ name, hash })) } })
      : Promise.resolve([]),
    prisma.bankUnit.findMany({ select: { number: true }, orderBy: { number: "asc" } }),
    readFile(join(TEMPLATE_DIR, "protypo_test.tex"), "utf8"),
  ]);

  const questions: TexQuestion[] = test.items.map((i) => ({
    code: i.code,
    type: i.question.type,
    question: i.question.question,
    // Στο τεστ του μαθητή οι λύσεις δεν περνούν καθόλου.
    solution: variant === "lyseis" ? i.question.solution : undefined,
    points: i.points,
  }));
  const tex = renderTest(
    template,
    {
      code: test.code,
      studentName: test.studentName,
      createdAt: test.createdAt,
      units: test.units,
      allUnits: units.map((u) => u.number),
      difficulty: test.difficulty,
      questions,
    },
    variant === "lyseis",
  );
  // Σχήματα που καλούνται μόνο από λύσεις δεν πειράζουν αν υπάρχουν στον φάκελο εργασίας.
  await compilePdf(tex, new Map(figureRows.map((f) => [f.name, f.content])), pdfPath(testId, variant), {
    points: questions.reduce((sum, q) => sum + q.points, 0),
    pages: estimatePages(questions),
  });
}

/** Σβήνει όσα PDF είναι παλαιότερα από PDF_RETENTION_DAYS. */
export async function deleteOldPdfs(now = Date.now()) {
  const dir = pdfDir();
  const names = await readdir(dir).catch(() => [] as string[]);
  for (const name of names) {
    if (!/\.pdf(\.part)?$/.test(name)) continue;
    const file = join(dir, name);
    const info = await stat(file).catch(() => null);
    if (info && now - info.mtimeMs > PDF_RETENTION_DAYS * 86_400_000) await unlink(file).catch(() => {});
  }
}
