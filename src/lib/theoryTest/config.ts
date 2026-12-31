// Ρυθμίσεις του «Τεστ θεωρίας»: μέρη, πλήθη, μονάδες, όρια.
// Τα γράμματα και οι τίτλοι είναι σταθερά: μέρος χωρίς ερωτήσεις παραλείπεται
// και τα υπόλοιπα κρατούν το γράμμα τους.

export interface TestPart {
  /** Είδος ερώτησης στην τράπεζα (1-6). */
  type: number;
  letter: string;
  title: string;
  /** Μέγιστο πλήθος· μπαίνουν λιγότερες μόνο όταν δεν φτάνουν οι ερωτήσεις. */
  count: number;
  /** Μονάδες η καθεμία. */
  points: number;
  /** Πώς στήνονται στο PDF: αρίθμηση 1,2,3 / α,β,γ με κοινή εκφώνηση / χωρίς λίστα. */
  layout: "erotiseis" | "protaseis" | "single";
  intro?: string;
}

export const TEST_PARTS: TestPart[] = [
  { type: 2, letter: "Α", title: "ΟΡΙΣΜΟΙ - ΔΙΑΤΥΠΩΣΕΙΣ", count: 3, points: 5, layout: "erotiseis" },
  { type: 1, letter: "Β", title: "ΑΠΟΔΕΙΞΕΙΣ ΘΕΩΡΗΜΑΤΩΝ", count: 2, points: 15, layout: "erotiseis" },
  {
    type: 3,
    letter: "Γ",
    title: "ΣΩΣΤΟ - ΛΑΘΟΣ ΜΕ ΑΙΤΙΟΛΟΓΗΣΗ",
    count: 3,
    points: 6,
    layout: "protaseis",
    intro:
      "Να χαρακτηρίσετε καθεμία από τις παρακάτω προτάσεις ως Σωστή ή Λάθος και να αιτιολογήσετε την απάντησή σας.",
  },
  {
    type: 4,
    letter: "Δ",
    title: "ΣΩΣΤΟ - ΛΑΘΟΣ",
    count: 10,
    points: 2,
    layout: "protaseis",
    intro: "Να χαρακτηρίσετε καθεμία από τις παρακάτω προτάσεις ως Σωστή ή Λάθος.",
  },
  { type: 5, letter: "Ε", title: "ΕΡΩΤΗΣΕΙΣ ΛΟΓΙΚΗΣ ΔΟΜΗΣ", count: 2, points: 5, layout: "erotiseis" },
  { type: 6, letter: "Ζ", title: "ΠΕΣ ΤΟ ΜΕ ΜΙΑ ΓΡΑΦΙΚΗ ΠΑΡΑΣΤΑΣΗ", count: 1, points: 7, layout: "single" },
];

/** Είδη στα οποία μετράει η δυσκολία (ορισμοί και αποδείξεις δεν έχουν). */
export const TYPES_WITH_DIFFICULTY = [3, 4, 5, 6];

export const DIFFICULTY_NAMES: Record<number, string> = { 1: "Εύκολο", 2: "Μέτριο", 3: "Δύσκολο" };

/** Τεστ την ημέρα (ώρα Ελλάδας) ανά μαθητή. Ο admin δεν έχει όριο. */
export const DAILY_LIMIT = 3;

/** Πόσες ημέρες μένουν τα PDF στον δίσκο· μετά ξαναφτιάχνονται από τον κωδικό. */
export const PDF_RETENTION_DAYS = 30;

/** Ποιοι μαθητές έχουν τη λειτουργία: η τράπεζα είναι Μαθηματικά Γ΄ Λυκείου. */
export const isEligible = (classYear: string, direction: string | null) =>
  classYear === "Γ' Λυκείου" && direction !== "Θεωρητική";

export const TIME_ZONE = "Europe/Athens";
