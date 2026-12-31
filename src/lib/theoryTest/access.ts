// Ποιος μπορεί να πάρει ποιο PDF. Μαθητής: μόνο το τεστ του, ποτέ το άλλο PDF.
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Variant } from "./pdf";

const deny = (status: number) => NextResponse.json({ error: status === 404 ? "Δεν βρέθηκε" : "Unauthorized" }, { status });

export async function authorizePdf(testId: string, v: string | null) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session || (role !== "ADMIN" && role !== "STUDENT")) return { error: deny(401) };

  const variant: Variant = v === "lyseis" ? "lyseis" : "test";
  if (role === "STUDENT" && variant !== "test") return { error: deny(403) };

  const profileId = (session.user as any).studentProfileId as string | null;
  if (role === "STUDENT" && !profileId) return { error: deny(404) };
  const test = await prisma.theoryTest.findFirst({
    where: { id: testId, ...(role === "STUDENT" ? { studentId: profileId } : {}) },
    select: { id: true, code: true },
  });
  // Ξένο τεστ = «δεν υπάρχει».
  if (!test) return { error: deny(404) };
  return { test, variant };
}
