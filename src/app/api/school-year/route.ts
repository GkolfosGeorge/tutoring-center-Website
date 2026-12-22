import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listYears, getSelectedYear, upcomingYearOptions } from "@/lib/schoolYear";

export async function GET() {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [years, selected] = await Promise.all([listYears(), getSelectedYear()]);
  const latest = years.length > 0 ? Math.max(...years.map((y) => y.startYear)) : new Date().getFullYear() - 1;
  return NextResponse.json({ years, selectedId: selected.id, upcoming: upcomingYearOptions(latest) });
}
