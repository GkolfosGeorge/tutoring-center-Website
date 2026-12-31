// Δημιουργία τεστ και έλεγχος πρόσβασης. Τα τεστ ανήκουν σε εκπαιδευτικό έτος.
import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DAILY_LIMIT, isEligible, TIME_ZONE } from "./config";
import { selectQuestions } from "./select";

export class TheoryTestError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/** Ημέρα Ελλάδας «2026-12-31». */
export const athensDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d);

// Χωρίς 0/O και 1/I.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => `TH-${Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/** Ο μαθητής μπορεί να φτιάξει νέο τεστ: Γ΄ Λυκείου στο τρέχον έτος, χωρίς διακοπή φοίτησης. */
export async function canStudentCreate(studentId: string, schoolYearId: string): Promise<boolean> {
  const sy = await prisma.studentYear.findUnique({
    where: { studentId_schoolYearId: { studentId, schoolYearId } },
    select: { classYear: true, direction: true, endedAt: true },
  });
  return !!sy && isEligible(sy.classYear, sy.direction) && !(sy.endedAt && sy.endedAt < new Date());
}

export const testsToday = (studentId: string) => prisma.theoryTest.count({ where: { studentId, day: athensDay() } });

export function parseRequest(body: unknown): { units: number[]; difficulty: number } {
  const { units, difficulty } = (body ?? {}) as { units?: unknown; difficulty?: unknown };
  if (!Array.isArray(units) || !units.length || units.length > 100 || !units.every((u) => Number.isInteger(u))) {
    throw new TheoryTestError("Διαλέξτε τουλάχιστον μία ενότητα.");
  }
  if (difficulty !== 1 && difficulty !== 2 && difficulty !== 3) throw new TheoryTestError("Διαλέξτε δυσκολία.");
  return { units: [...new Set(units as number[])].sort((a, b) => a - b), difficulty };
}

export interface NewTest {
  units: number[];
  difficulty: number;
  schoolYearId: string;
  /** null = τεστ τάξης από τον admin, χωρίς όνομα και χωρίς όριο. */
  student: { id: string; name: string } | null;
}

export async function createTest({ units, difficulty, schoolYearId, student }: NewTest) {
  const [candidates, history] = await Promise.all([
    prisma.bankQuestion.findMany({
      where: { isCurrent: true, inTests: true, unit: { in: units } },
      select: { code: true, version: true, unit: true, type: true, difficulty: true, family: true },
    }),
    student
      ? prisma.theoryTestItem.groupBy({ by: ["code"], where: { test: { studentId: student.id } }, _count: true })
      : Promise.resolve([]),
  ]);
  const seen = new Map(history.map((h) => [h.code, h._count]));
  const picked = selectQuestions(candidates, difficulty, seen, () => randomInt(1_000_000) / 1_000_000);
  if (!picked.length) throw new TheoryTestError("Δεν υπάρχουν ερωτήσεις για αυτές τις επιλογές.");

  // Επανάληψη μόνο για σύγκρουση: ίδιος κωδικός τεστ ή δύο ταυτόχρονα αιτήματα του μαθητή.
  for (let attempt = 0; ; attempt++) {
    const day = athensDay();
    let daySeq: number | null = null;
    if (student) {
      const today = await prisma.theoryTest.count({ where: { studentId: student.id, day } });
      if (today >= DAILY_LIMIT) {
        throw new TheoryTestError(`Έχετε φτάσει τα ${DAILY_LIMIT} τεστ για σήμερα. Δοκιμάστε ξανά αύριο.`, 429);
      }
      daySeq = today + 1;
    }
    try {
      return await prisma.theoryTest.create({
        data: {
          code: newCode(),
          schoolYearId,
          studentId: student?.id,
          studentName: student?.name,
          units,
          difficulty,
          day,
          daySeq,
          items: {
            create: picked.map((q, position) => ({
              position,
              points: q.points,
              question: { connect: { code_version: { code: q.code, version: q.version } } },
            })),
          },
        },
        select: { id: true, code: true },
      });
    } catch (e) {
      const conflict = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!conflict || attempt >= 5) throw e;
    }
  }
}
