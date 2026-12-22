import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";

async function checkStaff() {
  const session = await auth();
  if (!session) return false;
  const role = (session.user as any).role;
  return role === "ADMIN";
}

// GET /api/students            → μαθητές που συμμετέχουν στο επιλεγμένο έτος (με την τάξη/κατεύθυνση ΤΟΥ έτους)
// GET /api/students?available=1 → μαθητές που ΔΕΝ συμμετέχουν στο έτος (για επαναπροσθήκη παλιών μαθητών)
export async function GET(req: NextRequest) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  if (req.nextUrl.searchParams.get("available")) {
    const available = await prisma.studentProfile.findMany({
      where: { years: { none: { schoolYearId: year.id } } },
      select: {
        id: true, classYear: true, direction: true,
        user: { select: { name: true } },
        years: { orderBy: { schoolYear: { startYear: "desc" } }, take: 1, select: { classYear: true, schoolYear: { select: { name: true } } } },
      },
      orderBy: { user: { name: "asc" } },
    });
    return NextResponse.json(available);
  }

  const students = await prisma.studentProfile.findMany({
    where: { years: { some: { schoolYearId: year.id } } },
    include: {
      user: true,
      groups: { where: { group: { schoolYearId: year.id } }, include: { group: true } },
      years: { where: { schoolYearId: year.id } },
    },
    orderBy: { user: { name: "asc" } },
  });

  // Η τάξη/κατεύθυνση είναι ιδιότητα του έτους, όχι του μαθητή.
  return NextResponse.json(
    students.map(({ years, ...s }) => ({
      ...s,
      classYear: years[0]?.classYear ?? s.classYear,
      direction: years[0] ? years[0].direction : s.direction,
      endedAt: years[0]?.endedAt ?? null,
      endReason: years[0]?.endReason ?? null,
    })),
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const w = await getWritableYear();
  if (w.error) return w.error;

  const {
    name, username, password, classYear, direction,
    groupIds, firstName, lastName, phone, email,
    fatherName, fatherPhone, motherName, motherPhone, primaryContact,
    parentEmail, address, comments, afm, afmOwner, doy,
  } = await req.json();

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) return NextResponse.json({ error: "Username exists" }, { status: 400 });

  const hashed = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      username,
      password: hashed,
      plainPassword: password,
      role: "STUDENT",
      studentProfile: {
        create: {
          classYear, direction: direction || null,
          schoolYear: w.year.name,
          years: { create: { schoolYearId: w.year.id, classYear, direction: direction || null } },
          firstName: firstName || null, lastName: lastName || null,
          phone: phone || null, email: email || null,
          fatherName: fatherName || null, fatherPhone: fatherPhone || null,
          motherName: motherName || null, motherPhone: motherPhone || null,
          primaryContact: primaryContact || null,
          parentEmail: parentEmail || null, address: address || null,
          comments: comments || null,
          afm: afm || null, afmOwner: afmOwner || null, doy: doy || null,
          ...(groupIds?.length > 0 ? {
            groups: {
              create: (groupIds as string[]).map((groupId: string) => ({ groupId })),
            },
          } : {}),
        },
      },
    },
    include: { studentProfile: { include: { groups: { include: { group: true } } } } },
  });

  return NextResponse.json(user, { status: 201 });
}
