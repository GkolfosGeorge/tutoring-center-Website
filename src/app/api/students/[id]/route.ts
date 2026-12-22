import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";

async function checkAdmin() {
  const session = await auth();
  if (!session) return false;
  return (session.user as any).role === "ADMIN";
}

async function checkStaff() {
  const session = await auth();
  if (!session) return false;
  const role = (session.user as any).role;
  return role === "ADMIN";
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();
  const { id } = await params;
  const profile = await prisma.studentProfile.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, username: true, plainPassword: true } },
      enrollments: { where: { schoolYearId: year.id }, select: { id: true, subject: true }, orderBy: { subject: "asc" } },
      groups: { where: { group: { schoolYearId: year.id } }, select: { groupId: true, subjects: true } },
      years: { where: { schoolYearId: year.id } },
    },
  });
  if (!profile) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { years, ...rest } = profile;
  return NextResponse.json({
    ...rest,
    classYear: years[0]?.classYear ?? rest.classYear,
    direction: years[0] ? years[0].direction : rest.direction,
    inYear: years.length > 0,
    endedAt: years[0]?.endedAt ?? null,
    endReason: years[0]?.endReason ?? null,
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkStaff())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { id } = await params;
  const {
    name, username, password, classYear, direction,
    firstName, lastName, phone, email,
    fatherName, fatherPhone, motherName, motherPhone, primaryContact,
    parentEmail, address, comments, afm, afmOwner, doy,
    panhellenicSchool, panhellenicInstitution, panhellenicCity,
    panhellenicGeneralScore, panhellenicPoints, panhellenicGrades,
  } = await req.json();

  const profile = await prisma.studentProfile.findUnique({ where: { id }, include: { user: true } });
  if (!profile) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const userUpdate: any = {};
  if (name) userUpdate.name = name;
  if (password) {
    userUpdate.password = await bcrypt.hash(password, 10);
    userUpdate.plainPassword = password;
  }
  if (username && username !== profile.user.username) {
    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) return NextResponse.json({ error: "Username exists" }, { status: 400 });
    userUpdate.username = username;
  }

  if (Object.keys(userUpdate).length > 0) {
    await prisma.user.update({ where: { id: profile.userId }, data: userUpdate });
  }

  // Η τάξη/κατεύθυνση ανήκουν στο έτος (StudentYear)· το StudentProfile κρατά τις τρέχουσες τιμές.
  if (classYear !== undefined || direction !== undefined) {
    const existingYear = await prisma.studentYear.findUnique({
      where: { studentId_schoolYearId: { studentId: id, schoolYearId: w.year.id } },
    });
    if (existingYear) {
      await prisma.studentYear.update({
        where: { id: existingYear.id },
        data: {
          ...(classYear !== undefined ? { classYear } : {}),
          ...(direction !== undefined ? { direction: direction || null } : {}),
        },
      });
    }
  }

  await prisma.studentProfile.update({
    where: { id },
    data: {
      classYear,
      direction: direction !== undefined ? (direction || null) : undefined,
      firstName: firstName !== undefined ? (firstName || null) : undefined,
      lastName: lastName !== undefined ? (lastName || null) : undefined,
      phone: phone !== undefined ? (phone || null) : undefined,
      email: email !== undefined ? (email || null) : undefined,
      fatherName: fatherName !== undefined ? (fatherName || null) : undefined,
      fatherPhone: fatherPhone !== undefined ? (fatherPhone || null) : undefined,
      motherName: motherName !== undefined ? (motherName || null) : undefined,
      motherPhone: motherPhone !== undefined ? (motherPhone || null) : undefined,
      primaryContact: primaryContact !== undefined ? (primaryContact || null) : undefined,
      parentEmail: parentEmail !== undefined ? (parentEmail || null) : undefined,
      address: address !== undefined ? (address || null) : undefined,
      comments: comments !== undefined ? (comments || null) : undefined,
      afm: afm !== undefined ? (afm || null) : undefined,
      afmOwner: afmOwner !== undefined ? (afmOwner || null) : undefined,
      doy: doy !== undefined ? (doy || null) : undefined,
      panhellenicSchool: panhellenicSchool !== undefined ? (panhellenicSchool || null) : undefined,
      panhellenicInstitution: panhellenicInstitution !== undefined ? (panhellenicInstitution || null) : undefined,
      panhellenicCity: panhellenicCity !== undefined ? (panhellenicCity || null) : undefined,
      panhellenicGeneralScore: panhellenicGeneralScore !== undefined
        ? (panhellenicGeneralScore === "" || panhellenicGeneralScore === null ? null : parseFloat(panhellenicGeneralScore))
        : undefined,
      panhellenicPoints: panhellenicPoints !== undefined
        ? (panhellenicPoints === "" || panhellenicPoints === null ? null : parseFloat(panhellenicPoints))
        : undefined,
      panhellenicGrades: panhellenicGrades !== undefined
        ? (Array.isArray(panhellenicGrades) && panhellenicGrades.length > 0 ? JSON.stringify(panhellenicGrades) : null)
        : undefined,
    },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const w = await getWritableYear();
  if (w.error) return w.error;

  const { id } = await params;
  const profile = await prisma.studentProfile.findUnique({ where: { id } });
  if (!profile) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Η διαγραφή σβήνει τον μαθητή από ΟΛΑ τα έτη (cascade). Αν έχει ιστορικό σε άλλα έτη, ζητάμε ρητή επιβεβαίωση.
  const otherYears = await prisma.studentYear.count({ where: { studentId: id, schoolYearId: { not: w.year.id } } });
  if (otherYears > 0 && req.nextUrl.searchParams.get("force") !== "1") {
    return NextResponse.json(
      { error: `Ο μαθητής έχει δεδομένα σε ${otherYears} ακόμα εκπαιδευτικά έτη. Η διαγραφή θα τα σβήσει κι αυτά.` },
      { status: 409 },
    );
  }

  await prisma.user.delete({ where: { id: profile.userId } });
  return NextResponse.json({ success: true });
}
