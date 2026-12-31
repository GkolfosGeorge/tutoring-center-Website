// Σύγκριση πινάκων αναμονής με τη δημοσιευμένη τράπεζα. Καθαρή λογική, χωρίς βάση.
import { createHash } from "node:crypto";

export interface BankContent {
  code: string;
  grade: string;
  unit: number;
  type: number;
  difficulty: number | null;
  question: string;
  solution: string;
  inTests: boolean;
  family: string | null;
}

/** Ενεργή (δημοσιευμένη) έκδοση: figures = όνομα σχήματος → hash. */
export interface PublishedQuestion extends BankContent {
  version: number;
  figures: Record<string, string>;
}

export interface StagedQuestion extends BankContent {
  figures: Record<string, string>;
}

export interface Change {
  before: PublishedQuestion;
  after: StagedQuestion;
  /** Ποια πεδία άλλαξαν, με ελληνικά ονόματα για εμφάνιση. */
  fields: string[];
}

export interface BankDiff {
  added: StagedQuestion[];
  changed: Change[];
  removed: PublishedQuestion[];
}

export const TYPE_NAMES: Record<number, string> = {
  1: "Απόδειξη",
  2: "Ορισμός - Διατύπωση",
  3: "Σ/Λ με αιτιολόγηση",
  4: "Σ/Λ χωρίς αιτιολόγηση",
  5: "Λογικής δομής",
  6: "Πες το με ένα γράφημα",
};

export const figureHash = (content: string) => createHash("sha256").update(content).digest("hex");

const FIGURE_REF = /\\input\s*\{\s*(sxhmata\/[^}]+?)(?:\.tex)?\s*\}/g;

/** Τα σχήματα που καλεί ένα κείμενο LaTeX (και όσα καλούν αυτά με τη σειρά τους). */
export function figureRefs(texts: string[], figures: Map<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  const queue = [...texts];
  while (queue.length) {
    // Οι γραμμές-σχόλια των σχημάτων περιέχουν παραδείγματα κλήσης — δεν μετράνε.
    const text = queue.pop()!.replace(/^\s*%.*$/gm, "");
    for (const m of text.matchAll(FIGURE_REF)) {
      const name = m[1];
      if (name in out) continue;
      const content = figures.get(name);
      if (content === undefined) throw new Error(`Λείπει το σχήμα ${name}`);
      out[name] = figureHash(content);
      queue.push(content);
    }
  }
  return out;
}

const sameFigures = (a: Record<string, string>, b: Record<string, string>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

const LABELS: [keyof BankContent, string][] = [
  ["question", "εκφώνηση"],
  ["solution", "λύση"],
  ["difficulty", "δυσκολία"],
  ["inTests", "σε τεστ"],
  ["family", "συγγενικές"],
  ["unit", "ενότητα"],
  ["type", "είδος"],
  ["grade", "τάξη"],
];

export function diffBank(published: PublishedQuestion[], staged: StagedQuestion[]): BankDiff {
  const old = new Map(published.map((q) => [q.code, q]));
  const diff: BankDiff = { added: [], changed: [], removed: [] };

  for (const after of staged) {
    const before = old.get(after.code);
    old.delete(after.code);
    if (!before) {
      diff.added.push(after);
      continue;
    }
    const fields = LABELS.filter(([k]) => before[k] !== after[k]).map(([, label]) => label);
    if (!sameFigures(before.figures, after.figures)) fields.push("σχήμα");
    if (fields.length) diff.changed.push({ before, after, fields });
  }
  diff.removed = [...old.values()];

  const byCode = (a: string, b: string) => a.localeCompare(b, "el");
  diff.added.sort((a, b) => byCode(a.code, b.code));
  diff.changed.sort((a, b) => byCode(a.after.code, b.after.code));
  diff.removed.sort((a, b) => byCode(a.code, b.code));
  return diff;
}

/** Πάνω από 10% των ενεργών ερωτήσεων λείπει → ζητείται δεύτερη επιβεβαίωση. */
export const needsRemovalConfirm = (removed: number, activeCount: number) => removed > activeCount * 0.1;
