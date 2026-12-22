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

export async function GET(req: NextRequest) {
  if (!(await checkAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const year = await getSelectedYear();

  const classYearParam = req.nextUrl.searchParams.get("classYear");
  if (!classYearParam || !Object.values(ClassYear).includes(classYearParam as ClassYear)) {
    return NextResponse.json({ error: "Λείπει έγκυρη τάξη" }, { status: 400 });
  }
  const classYear = classYearParam as ClassYear;

  const [gradeCountsRaw, teacherAnswers, institutionSet, portalSet, submissions] = await Promise.all([
    prisma.evaluationSubmission.groupBy({ by: ["classYear"], where: { schoolYearId: year.id }, _count: { _all: true } }),
    prisma.teacherAnswer.findMany({
      where: { submission: { classYear, schoolYearId: year.id } },
      include: {
        teacher: { include: { assignments: { select: { subject: true }, distinct: ["subject"] } } },
        question: true,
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

  const gradeCounts = Object.entries(CLASS_YEAR_LABELS).map(([key, label]) => ({
    classYear: key,
    label,
    count: gradeCountsRaw.find((g) => g.classYear === key)?._count._all ?? 0,
  }));

  const byTeacher = new Map<
    string,
    {
      name: string;
      subject: string;
      submissionIds: Set<string>;
      allValues: number[];
      byQuestion: Map<string, { text: string; order: number; values: number[] }>;
    }
  >();
  for (const ans of teacherAnswers) {
    const entry = byTeacher.get(ans.teacherId) ?? {
      name: ans.teacher.fullName,
      subject: ans.teacher.assignments.map((a) => a.subject).join(", ") || "—",
      submissionIds: new Set<string>(),
      allValues: [] as number[],
      byQuestion: new Map<string, { text: string; order: number; values: number[] }>(),
    };
    entry.submissionIds.add(ans.submissionId);
    entry.allValues.push(ans.value);
    const q = entry.byQuestion.get(ans.questionId) ?? {
      text: ans.question.text,
      order: ans.question.order,
      values: [],
    };
    q.values.push(ans.value);
    entry.byQuestion.set(ans.questionId, q);
    byTeacher.set(ans.teacherId, entry);
  }

  const teacherStats = Array.from(byTeacher.entries())
    .map(([id, t]) => ({
      id,
      name: t.name,
      subject: t.subject,
      avg: average(t.allValues),
      n: t.submissionIds.size,
      questions: Array.from(t.byQuestion.values())
        .sort((a, b) => a.order - b.order)
        .map((q) => ({ text: q.text, avg: average(q.values) })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "el"));

  function questionSetAverages(
    set: typeof institutionSet,
    answers: { question: { id: string; text: string; order: number }; value: number }[][]
  ) {
    if (!set) return [];
    const byQuestion = new Map<string, { text: string; order: number; values: number[] }>();
    for (const q of set.questions) byQuestion.set(q.id, { text: q.text, order: q.order, values: [] });
    for (const list of answers) {
      for (const a of list) {
        byQuestion.get(a.question.id)?.values.push(a.value);
      }
    }
    return Array.from(byQuestion.values())
      .sort((a, b) => a.order - b.order)
      .map((q) => ({ q: q.text, avg: average(q.values) ?? 0 }));
  }

  const institutionQuestions = questionSetAverages(
    institutionSet,
    submissions.map((s) => s.institutionAnswers)
  );
  const portalQuestions = questionSetAverages(
    portalSet,
    submissions.map((s) => s.portalAnswers)
  );

  const comments = submissions.flatMap((s) => {
    const out: string[] = [];
    if (s.selfComment) out.push(s.selfComment);
    if (s.institutionComment) out.push(s.institutionComment);
    return out;
  });

  return NextResponse.json({
    classYear,
    submissionCount: submissions.length,
    gradeCounts,
    teacherStats,
    institutionQuestions,
    portalQuestions,
    comments,
  });
}
