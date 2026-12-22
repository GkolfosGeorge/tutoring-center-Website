import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";
import { getSubjectsByGroup } from "@/lib/groupSubjects";

async function checkStaff() {
  const session = await auth();
  if (!session) return false;
  const role = (session.user as any).role;
  return role === "ADMIN";
}

// GET /api/groups/subjects?name=GroupName → string[] (μαθήματα του τμήματος)
// GET /api/groups/subjects                → { [groupId]: string[] } για όλα τα τμήματα
export async function GET(req: NextRequest) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name")?.trim();

  if (!name) {
    return NextResponse.json(Object.fromEntries(await getSubjectsByGroup(undefined, year.id)));
  }

  const group = await prisma.group.findUnique({ where: { schoolYearId_name: { schoolYearId: year.id, name } } });
  if (!group) return NextResponse.json([]);

  return NextResponse.json((await getSubjectsByGroup([group.id], year.id)).get(group.id) ?? []);
}
