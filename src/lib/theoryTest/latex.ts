// Γεμίζει το πρότυπο (latex/theory-test/protypo_test.tex). Καθαρή λογική, χωρίς βάση.
import { DIFFICULTY_NAMES, TEST_PARTS, TIME_ZONE, type TestPart } from "./config";

export interface TexQuestion {
  code: string;
  type: number;
  question: string;
  /** Λείπει στο PDF του μαθητή: οι λύσεις δεν περνούν καθόλου στο .tex. */
  solution?: string;
  points: number;
}

export interface TexTest {
  code: string;
  studentName: string | null;
  createdAt: Date;
  units: number[];
  /** Όλες οι ενότητες της τράπεζας, για να γράφονται οι συνεχόμενες ως διάστημα. */
  allUnits: number[];
  difficulty: number;
  questions: TexQuestion[];
}

const ESCAPES: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};

/** Απλό κείμενο (π.χ. ονοματεπώνυμο) μέσα σε LaTeX. */
export const escapeTex = (text: string) =>
  text
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/[\\~^{}$&#%_]/g, (c) => ESCAPES[c] ?? `\\${c}`);

export const formatDate = (d: Date) =>
  new Intl.DateTimeFormat("el-GR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);

/** «01–04, 07»: τρεις ή περισσότερες διαδοχικές ενότητες γράφονται ως διάστημα. */
export function formatUnits(units: number[], allUnits: number[]): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const sorted = [...units].sort((a, b) => a - b);
  const next = (n: number) => allUnits[allUnits.indexOf(n) + 1];
  const out: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && next(sorted[j]) === sorted[j + 1]) j++;
    if (j - i >= 2) out.push(`${pad(sorted[i])}--${pad(sorted[j])}`);
    else for (let k = i; k <= j; k++) out.push(pad(sorted[k]));
    i = j + 1;
  }
  return out.join(", ");
}

/**
 * Στα Γ και Δ η εκφώνηση «Να χαρακτηρίσετε…» μπαίνει μία φορά στην αρχή του μέρους,
 * άρα βγαίνει από την ερώτηση που την έχει και δική της.
 */
export function stripBoilerplate(question: string): string {
  const text = question
    .replace(/^\s*Θεωρούμε τον παρακάτω ισχυρισμό\s*:?\s*(\\par\b)?/, "")
    .replace(/(\\par\b)?\s*1\)\s*Να χαρακτηρίσετε[\s\S]*?Να αιτιολογήσετε την απάντησή σας\.?/, "")
    .trim();
  return /^«[^«»]*(«[^«»]*»[^«»]*)*»$/.test(text) ? text.slice(1, -1).trim() : text;
}

const TRUE_FALSE = /^(Σωστό|Λάθος)\.?$/;

/** Σχήμα ή πίνακας: η εκφώνηση κρατιέται ολόκληρη στην ίδια σελίδα. */
const hasFigure = (text: string) => /\\input\s*\{\s*sxhmata\/|\\begin\s*\{(tikzpicture|tabularx?|epilogespinakas)\}/.test(text);

function questionBody(q: TexQuestion, part: TestPart): string {
  const text = (part.layout === "protaseis" ? stripBoilerplate(q.question) : q.question.trim()) || q.question.trim();
  const body = `\\kod{${q.code}}${text}`;
  const block = hasFigure(text)
    ? `\\begin{minipage}[t]{\\linewidth}\\setlength{\\parskip}{4pt}\\leavevmode\n${body}\n\\end{minipage}`
    : body;

  const solution = q.solution?.trim();
  if (solution === undefined) return block;
  // Στο Δ το σκέτο Σωστό/Λάθος πάει στο τέλος της γραμμής.
  if (q.type === 4 && TRUE_FALSE.test(solution) && !hasFigure(text)) {
    return `${block}\\slapant{${solution.replace(".", "")}}`;
  }
  return `${block}\n\\begin{lysi}\n${solution}\n\\end{lysi}`;
}

function partBlock(part: TestPart, questions: TexQuestion[]): string {
  if (!questions.length) return "";
  const out: string[] = [];
  // Η μπάρα του μέρους να μη μένει μόνη στο τέλος σελίδας όταν ακολουθεί σχήμα.
  if (hasFigure(questions[0].question)) out.push("\\needspace{8cm}");
  out.push(`\\begin{meros}{${part.letter}}{${part.title}}{${questions.length}}{${questions[0].points}}`);
  if (part.intro) out.push(part.intro, "");
  if (part.layout === "single") {
    out.push(...questions.map((q) => questionBody(q, part)));
  } else {
    out.push(`\\begin{${part.layout}}`);
    out.push(...questions.map((q) => `\\item ${questionBody(q, part)}`));
    out.push(`\\end{${part.layout}}`);
  }
  out.push("\\end{meros}");
  return out.join("\n");
}

/** Πόσες γραμμές πιάνει περίπου ένα κείμενο (σχήμα ≈ 14 γραμμές). */
function roughLines(text: string): number {
  const figures = text.match(/\\begin\{tikzpicture\}|\\input\{sxhmata/g)?.length ?? 0;
  const prose = text.replace(/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g, "");
  const breaks = prose.match(/\\item\b|\\\\|\\par\b|\n\s*\n|\\newline/g)?.length ?? 0;
  const plain = prose.replace(/\\[A-Za-z]+|[{}$_^]/g, "");
  return Math.max(1, Math.ceil(plain.length / 75)) + breaks * 0.8 + figures * 14;
}

/**
 * Πρόβλεψη σελίδων, ώστε να φτάνει ένα πέρασμα του XeLaTeX. Αν πέσει έξω, το PDF
 * βγαίνει πάλι σωστό, απλώς με δεύτερο πέρασμα. Οι σταθερές ρυθμίστηκαν σε δοκιμαστικά τεστ.
 */
export function estimatePages(questions: TexQuestion[]): number {
  let lines = 10 + 3 * new Set(questions.map((q) => q.type)).size;
  for (const q of questions) {
    lines += roughLines(q.question) + 0.3;
    const solution = q.solution?.trim();
    if (solution !== undefined && !(q.type === 4 && TRUE_FALSE.test(solution))) lines += roughLines(solution) + 0.5;
  }
  return Math.max(1, Math.ceil(lines / 50));
}

const SLOTS: Record<number, string> = {
  2: "ORISMOI",
  1: "APODEIXEIS",
  3: "SL_AITIOLOGISI",
  4: "SL",
  5: "LOGIKIS_DOMIS",
  6: "GRAFIMA",
};

export function renderTest(template: string, test: TexTest, withSolutions: boolean): string {
  const values: Record<string, string> = {
    ONOMA: escapeTex(test.studentName ?? ""),
    IMEROMINIA_ORA: formatDate(test.createdAt),
    KODIKOS: test.code,
    ENOTITES: formatUnits(test.units, test.allUnits),
    DYSKOLIA: DIFFICULTY_NAMES[test.difficulty] ?? "",
    LYSEIS: withSolutions ? "\\Lyseis" : "",
  };
  const questions = withSolutions ? test.questions : test.questions.map((q) => ({ ...q, solution: undefined }));
  for (const part of TEST_PARTS) {
    values[SLOTS[part.type]] = partBlock(part, questions.filter((q) => q.type === part.type));
  }
  return template.replace(/<<([A-Z_]+)>>/g, (_, key: string) => {
    if (!(key in values)) throw new Error(`Άγνωστο πεδίο στο πρότυπο: ${key}`);
    return values[key];
  });
}
