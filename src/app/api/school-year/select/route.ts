import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { YEAR_COOKIE } from "@/lib/schoolYear";

// Ο admin διαλέγει ποιο εκπαιδευτικό έτος βλέπει (cookie). Δεν αλλάζει τίποτα στη βάση.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await req.json();
  const year = await prisma.schoolYear.findUnique({ where: { id } });
  if (!year) return NextResponse.json({ error: "Άγνωστο έτος" }, { status: 400 });

  const res = NextResponse.json({ success: true });
  res.cookies.set(YEAR_COOKIE, year.id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
