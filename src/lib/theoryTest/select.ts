// Επιλογή ερωτήσεων ενός τεστ. Καθαρή λογική, χωρίς βάση.
import { TEST_PARTS, TYPES_WITH_DIFFICULTY } from "./config";

export interface Candidate {
  code: string;
  version: number;
  unit: number;
  type: number;
  difficulty: number | null;
  family: string | null;
}

export interface Picked extends Candidate {
  points: number;
}

/**
 * Οι ερωτήσεις του τεστ, στη σειρά που θα τυπωθούν.
 * `candidates`: ενεργές ερωτήσεις «σε τεστ» των επιλεγμένων ενοτήτων.
 * `seen`: πόσες φορές έχει ήδη δει ο μαθητής κάθε κωδικό.
 */
export function selectQuestions(
  candidates: Candidate[],
  difficulty: number,
  seen: Map<string, number> = new Map(),
  random: () => number = Math.random,
): Picked[] {
  const usedCodes = new Set<string>();
  const usedFamilies = new Set<string>();
  const perUnit = new Map<number, number>();
  const byType = new Map<number, Picked[]>();

  // Πρώτα τα μέρη με τις λιγότερες διαθέσιμες ενότητες, ώστε τα υπόλοιπα να ισοφαρίζουν.
  const unitsOf = (type: number) => new Set(candidates.filter((c) => c.type === type).map((c) => c.unit)).size;
  const order = [...TEST_PARTS].sort((a, b) => unitsOf(a.type) - unitsOf(b.type));

  for (const part of order) {
    const pool = candidates.filter((c) => c.type === part.type);
    // Πρώτα η ζητούμενη δυσκολία, μετά η διπλανή. Πιο μακρινή δεν μπαίνει.
    const tiers = TYPES_WITH_DIFFICULTY.includes(part.type)
      ? [
          pool.filter((c) => c.difficulty === difficulty),
          pool.filter((c) => c.difficulty !== null && Math.abs(c.difficulty - difficulty) === 1),
        ]
      : [pool];
    const picked: Picked[] = [];
    const inPart = new Map<number, number>();

    for (const tier of tiers) {
      while (picked.length < part.count) {
        const free = tier.filter((c) => !usedCodes.has(c.code) && !(c.family && usedFamilies.has(c.family)));
        if (!free.length) break;
        // Ισομοιρασμός στις ενότητες, μετά όσες έχει δει λιγότερο, μετά τύχη.
        const rank = (c: Candidate) => [perUnit.get(c.unit) ?? 0, inPart.get(c.unit) ?? 0, seen.get(c.code) ?? 0];
        let best: Candidate[] = [];
        let bestRank: number[] = [];
        for (const c of free) {
          const r = rank(c);
          const cmp = best.length ? r.map((v, i) => v - bestRank[i]).find((d) => d !== 0) ?? 0 : -1;
          if (cmp < 0) [best, bestRank] = [[c], r];
          else if (cmp === 0) best.push(c);
        }
        // Πρώτα ενότητα, μετά ερώτηση: ενότητα με πολλές ερωτήσεις δεν βγαίνει συχνότερα.
        const units = [...new Set(best.map((c) => c.unit))];
        const unit = units[Math.floor(random() * units.length)];
        const inUnit = best.filter((c) => c.unit === unit);
        const q = inUnit[Math.floor(random() * inUnit.length)];

        picked.push({ ...q, points: part.points });
        usedCodes.add(q.code);
        if (q.family) usedFamilies.add(q.family);
        perUnit.set(q.unit, (perUnit.get(q.unit) ?? 0) + 1);
        inPart.set(q.unit, (inPart.get(q.unit) ?? 0) + 1);
      }
    }
    byType.set(
      part.type,
      picked.sort((a, b) => a.unit - b.unit || a.code.localeCompare(b.code, "el")),
    );
  }

  return TEST_PARTS.flatMap((p) => byType.get(p.type) ?? []);
}
