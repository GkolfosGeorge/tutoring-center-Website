import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { classYearStringToEnum } from "@/lib/evaluationClassYear";
import { getTeachersForStudent } from "@/lib/evaluationTeachers";
import { getCurrentYear } from "@/lib/schoolYear";

type TeacherAnswerInput = {
  teacherId: string;
  values: Record<string, number>;
  comment?: string;
};

function isValidValue(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profileId = (session.user as any).studentProfileId as string | null;
  if (!profileId) {
    return NextResponse.json({ error: "Δεν βρέθηκε προφίλ μαθητή" }, { status: 400 });
  }

  const profile = await prisma.studentProfile.findUnique({
    where: { id: profileId },
    select: { classYear: true },
  });
  const classYear = profile ? classYearStringToEnum(profile.classYear) : null;
  if (!classYear) {
    return NextResponse.json({ error: "Μη αναγνωρίσιμη τάξη" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Μη έγκυρο αίτημα" }, { status: 400 });

  const {
    studentName,
    teacherAnswers,
    selfAnswers,
    selfComment,
    institutionAnswers,
    portalAnswers,
    institutionComment,
  } = body as {
    studentName?: string;
    teacherAnswers: TeacherAnswerInput[];
    selfAnswers: Record<string, number>;
    selfComment?: string;
    institutionAnswers: Record<string, number>;
    portalAnswers: Record<string, number>;
    institutionComment?: string;
  };

  const currentYear = await getCurrentYear();
  const [studentTeachers, questionSets] = await Promise.all([
    getTeachersForStudent(profileId, currentYear.id),
    prisma.questionSet.findMany({
      where: { isActive: true, category: { in: ["TEACHER", "SELF", "INSTITUTION", "PORTAL"] } },
      include: { questions: true },
    }),
  ]);

  const questionsByCategory = Object.fromEntries(
    questionSets.map((qs) => [qs.category, qs.questions])
  ) as unknown as Record<"TEACHER" | "SELF" | "INSTITUTION" | "PORTAL", { id: string }[]>;

  const teacherQuestionIds = new Set((questionsByCategory.TEACHER ?? []).map((q) => q.id));
  const selfQuestionIds = new Set((questionsByCategory.SELF ?? []).map((q) => q.id));
  const institutionQuestionIds = new Set((questionsByCategory.INSTITUTION ?? []).map((q) => q.id));
  const portalQuestionIds = new Set((questionsByCategory.PORTAL ?? []).map((q) => q.id));
  const studentTeacherIds = new Set(studentTeachers.map((t) => t.id));

  function answersValid(answers: Record<string, number>, expectedIds: Set<string>): boolean {
    if (!answers || typeof answers !== "object") return false;
    if (expectedIds.size === 0) return true;
    for (const id of expectedIds) {
      if (!isValidValue(answers[id])) return false;
    }
    return true;
  }

  if (!Array.isArray(teacherAnswers) || teacherAnswers.length !== studentTeachers.length) {
    return NextResponse.json({ error: "Λείπουν απαντήσεις για κάθε καθηγητή" }, { status: 400 });
  }
  for (const ta of teacherAnswers) {
    if (!studentTeacherIds.has(ta.teacherId)) {
      return NextResponse.json({ error: "Άγνωστος καθηγητής" }, { status: 400 });
    }
    if (!answersValid(ta.values, teacherQuestionIds)) {
      return NextResponse.json({ error: "Λείπουν απαντήσεις καθηγητή" }, { status: 400 });
    }
  }
  if (!answersValid(selfAnswers, selfQuestionIds)) {
    return NextResponse.json({ error: "Λείπουν απαντήσεις αυτοαξιολόγησης" }, { status: 400 });
  }
  if (!answersValid(institutionAnswers, institutionQuestionIds)) {
    return NextResponse.json({ error: "Λείπουν απαντήσεις για το φροντιστήριο" }, { status: 400 });
  }
  if (!answersValid(portalAnswers, portalQuestionIds)) {
    return NextResponse.json({ error: "Λείπουν απαντήσεις για το portal" }, { status: 400 });
  }

  const submission = await prisma.evaluationSubmission.create({
    data: {
      schoolYearId: currentYear.id,
      classYear,
      studentName: typeof studentName === "string" && studentName.trim() ? studentName.trim() : null,
      selfComment: typeof selfComment === "string" && selfComment.trim() ? selfComment.trim() : null,
      institutionComment:
        typeof institutionComment === "string" && institutionComment.trim()
          ? institutionComment.trim()
          : null,
      teacherAnswers: {
        create: teacherAnswers.flatMap((ta) =>
          Object.entries(ta.values).map(([questionId, value]) => ({
            teacherId: ta.teacherId,
            questionId,
            value,
            comment: ta.comment?.trim() || null,
          }))
        ),
      },
      selfAnswers: {
        create: Object.entries(selfAnswers).map(([questionId, value]) => ({ questionId, value })),
      },
      institutionAnswers: {
        create: Object.entries(institutionAnswers).map(([questionId, value]) => ({ questionId, value })),
      },
      portalAnswers: {
        create: Object.entries(portalAnswers).map(([questionId, value]) => ({ questionId, value })),
      },
    },
  });

  return NextResponse.json({ id: submission.id }, { status: 201 });
}
