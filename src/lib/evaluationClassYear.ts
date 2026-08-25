import { ClassYear } from "@prisma/client";

// Αντιστοίχιση του StudentProfile.classYear (string, βλ. src/lib/subjects.ts
// CLASS_YEARS) με το enum ClassYear του ερωτηματολογίου αξιολόγησης.
export const CLASS_YEAR_TO_ENUM: Record<string, ClassYear> = {
  "Α' Γυμνασίου": ClassYear.A_GYMNASIOU,
  "Β' Γυμνασίου": ClassYear.B_GYMNASIOU,
  "Γ' Γυμνασίου": ClassYear.G_GYMNASIOU,
  "Α' Λυκείου": ClassYear.A_LYKEIOU,
  "Β' Λυκείου": ClassYear.B_LYKEIOU,
  "Γ' Λυκείου": ClassYear.G_LYKEIOU,
  "Α' ΕΠΑΛ": ClassYear.A_EPAL,
  "Β' ΕΠΑΛ": ClassYear.B_EPAL,
  "Γ' ΕΠΑΛ": ClassYear.G_EPAL,
};

export const CLASS_YEAR_LABELS: Record<ClassYear, string> = {
  A_GYMNASIOU: "Α' Γυμνασίου",
  B_GYMNASIOU: "Β' Γυμνασίου",
  G_GYMNASIOU: "Γ' Γυμνασίου",
  A_LYKEIOU: "Α' Λυκείου",
  B_LYKEIOU: "Β' Λυκείου",
  G_LYKEIOU: "Γ' Λυκείου",
  A_EPAL: "Α' ΕΠΑΛ",
  B_EPAL: "Β' ΕΠΑΛ",
  G_EPAL: "Γ' ΕΠΑΛ",
};

export function classYearStringToEnum(classYear: string): ClassYear | null {
  return CLASS_YEAR_TO_ENUM[classYear] ?? null;
}
