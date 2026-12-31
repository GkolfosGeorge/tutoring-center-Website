// Μεταγλώττιση ενός τεστ με XeLaTeX σε προσωρινό φάκελο. Χωρίς βάση.
import { spawn } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const TEMPLATE_DIR = join(/* turbopackIgnore: true */ process.cwd(), "latex", "theory-test");

/** Χρονικό όριο για κάθε ένα από τα δύο περάσματα. */
const PASS_TIMEOUT_MS = 90_000;

const FIGURE_NAME = /^sxhmata\/[A-Za-z0-9_-]+$/;

// Στο LaTeX δεν περνούν τα μυστικά της εφαρμογής, μόνο όσα χρειάζεται το TeX.
const ENV_KEYS = [
  "PATH", "Path", "HOME", "LANG", "TEMP", "TMP", "TMPDIR", "SystemRoot", "windir", "ComSpec",
  "USERPROFILE", "APPDATA", "LOCALAPPDATA", "ProgramData", "TEXMFHOME", "TEXMFVAR", "TEXMFCNF",
];

function texEnv(): NodeJS.ProcessEnv {
  const env: Record<string, string> = { openin_any: "p", openout_any: "p" };
  for (const key of ENV_KEYS) if (process.env[key]) env[key] = process.env[key]!;
  return env as NodeJS.ProcessEnv;
}

function runXelatex(cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.env.XELATEX_PATH || "xelatex",
      ["-interaction=nonstopmode", "-halt-on-error", "-no-shell-escape", "test.tex"],
      { cwd, env: texEnv(), stdio: "ignore", windowsHide: true },
    );
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Η μεταγλώττιση ξεπέρασε το χρονικό όριο"));
    }, PASS_TIMEOUT_MS);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`xelatex: κωδικός εξόδου ${code}`));
    });
  });
}

/** Το πρώτο λάθος του log, χωρίς το υπόλοιπο περιεχόμενο. */
async function firstError(dir: string): Promise<string> {
  const log = await readFile(join(dir, "test.log"), "utf8").catch(() => "");
  const lines = log.split("\n");
  const i = lines.findIndex((l) => l.startsWith("!"));
  return i < 0 ? "" : lines.slice(i, i + 4).join(" ").slice(0, 400);
}

/** Όσα χρειάζεται το πρώτο πέρασμα από ένα «προηγούμενο»: σύνολο μονάδων και σελίδες. */
export interface Layout {
  points: number;
  pages: number;
}

const seedAux = ({ points, pages }: Layout) =>
  [
    "\\relax",
    `\\gdef\\tesaki@synolo{${points}}`,
    `\\newlabel{LastPage}{{}{${pages}}{}{page.${pages}}{}}`,
    `\\gdef\\lastpage@lastpage{${pages}}`,
    "\\gdef\\lastpage@lastpageHy{}",
    "",
  ].join("\n");

/** Βγήκε το PDF με σωστά νούμερα ήδη από το πρώτο πέρασμα; */
async function guessedRight(dir: string, { points, pages }: Layout): Promise<boolean> {
  const aux = await readFile(join(dir, "test.aux"), "utf8").catch(() => "");
  const total = aux.match(/\\gdef\s*\\tesaki@synolo\{(\d+)\}/)?.[1];
  const last = aux.match(/\\newlabel\{LastPage\}\{\{[^{}]*\}\{(\d+)\}/)?.[1];
  return Number(total) === points && Number(last) === pages;
}

/**
 * Γράφει το PDF στο `outFile`. `figures`: όνομα σχήματος → περιεχόμενο.
 * `guess`: αν το σύνολο και οι σελίδες βγουν όπως προβλέφθηκαν, φτάνει ένα πέρασμα.
 */
export async function compilePdf(tex: string, figures: Map<string, string>, outFile: string, guess?: Layout): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "theory-test-"));
  try {
    for (const [name, content] of figures) {
      if (!FIGURE_NAME.test(name)) throw new Error(`Μη αποδεκτό όνομα σχήματος: ${name}`);
      await mkdir(join(dir, "sxhmata"), { recursive: true });
      await writeFile(join(dir, `${name}.tex`), content, "utf8");
    }
    await copyFile(join(TEMPLATE_DIR, "tesaki.sty"), join(dir, "tesaki.sty"));
    await copyFile(join(TEMPLATE_DIR, "logo.png"), join(dir, "logo.png"));
    await writeFile(join(dir, "test.tex"), tex, "utf8");
    try {
      // Σύνολο μονάδων και πλήθος σελίδων θέλουν δεύτερο πέρασμα, εκτός αν μαντεύτηκαν.
      if (guess) await writeFile(join(dir, "test.aux"), seedAux(guess), "utf8");
      await runXelatex(dir);
      if (!guess || !(await guessedRight(dir, guess))) await runXelatex(dir);
    } catch (e) {
      throw new Error(`${(e as Error).message}. ${await firstError(dir)}`);
    }
    await mkdir(dirname(outFile), { recursive: true });
    // Πρώτα .part, ώστε να μη σερβιριστεί ποτέ μισογραμμένο αρχείο.
    await copyFile(join(dir, "test.pdf"), `${outFile}.part`);
    await rename(`${outFile}.part`, outFile);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
