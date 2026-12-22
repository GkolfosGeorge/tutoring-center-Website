import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSelectedYear, getWritableYear } from "@/lib/schoolYear";
import { ClassYear } from "@prisma/client";
import { CLASS_YEAR_LABELS } from "@/lib/evaluationClassYear";

async function checkAdmin() {
  const session = await auth();
  if (!session) return false;
  return (session.user as any).role === "ADMIN";
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
}

function csvEscape(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const classYearParam = req.nextUrl.searchParams.get("classYear");
  if (!classYearParam || !Object.values(ClassYear).includes(classYearParam as ClassYear)) {
    return NextResponse.json({ error: "Λείπει έγκυρη τάξη" }, { status: 400 });
  }
  const classYear = classYearParam as ClassYear;

  const [teacherAnswers, institutionSet, portalSet, submissions] = await Promise.all([
    prisma.teacherAnswer.findMany({
      where: { submission: { classYear, schoolYearId: year.id } },
      include: {
        teacher: { include: { assignments: { select: { subject: true }, distinct: ["subject"] } } },
      },
    }),
    prisma.questionSet.findFirst({
      where: { category: "INSTITUTION", isActive: true },
      include: { questions: { orderBy: { order: "asc" } } },
    }),
    prisma.questionSet.findFirst({
      where: { category: "PORTAL", isActive: true },
      include: { questions: { orderBy: { order: "asc" } } },
    }),
    prisma.evaluationSubmission.findMany({
      where: { classYear, schoolYearId: year.id },
      select: {
        selfComment: true,
        institutionComment: true,
        institutionAnswers: { include: { question: true } },
        portalAnswers: { include: { question: true } },
      },
    }),
  ]);

  const rows: string[][] = [["Ενότητα", "Καθηγητής/Ερώτηση", "Μ.Ο.", "Απαντήσεις"]];

  const byTeacher = new Map<string, { name: string; subject: string; values: number[]; submissionIds: Set<string> }>();
  for (const ans of teacherAnswers) {
    const entry = byTeacher.get(ans.teacherId) ?? {
      name: ans.teacher.fullName,
      subject: ans.teacher.assignments.map((a) => a.subject).join(", ") || "—",
      values: [],
      submissionIds: new Set<string>(),
    };
    entry.values.push(ans.value);
    entry.submissionIds.add(ans.submissionId);
    byTeacher.set(ans.teacherId, entry);
  }
  for (const t of Array.from(byTeacher.values()).sort((a, b) => a.name.localeCompare(b.name, "el"))) {
    rows.push(["Καθηγητής", `${t.name} (${t.subject})`, String(average(t.values) ?? ""), String(t.submissionIds.size)]);
  }

  function pushQuestionSetAverages(
    label: string,
    set: typeof institutionSet,
    answerLists: { question: { id: string }; value: number }[][]
  ) {
    if (!set) return;
    for (const q of set.questions) {
      const values = answerLists.flatMap((list) =>
        list.filter((a) => a.question.id === q.id).map((a) => a.value)
      );
      rows.push([label, q.text, String(average(values) ?? ""), String(values.length)]);
    }
  }

  pushQuestionSetAverages("Φροντιστήριο", institutionSet, submissions.map((s) => s.institutionAnswers));
  pushQuestionSetAverages("Portal", portalSet, submissions.map((s) => s.portalAnswers));

  rows.push([]);
  rows.push(["Ελεύθερα σχόλια"]);
  for (const s of submissions) {
    if (s.selfComment) rows.push(["Σχόλιο", s.selfComment]);
    if (s.institutionComment) rows.push(["Σχόλιο", s.institutionComment]);
  }

  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const label = CLASS_YEAR_LABELS[classYear].replace(/[^\p{L}0-9]+/gu, "_");

  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="axiologisi_${label}.csv"`,
    },
  });
}
