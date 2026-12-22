import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentYear } from "@/lib/schoolYear";
import { getTeachersForStudent } from "@/lib/evaluationTeachers";
import EvaluationFormClient from "./EvaluationFormClient";

export const dynamic = "force-dynamic";

export default async function EvaluationPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const profileId = (session.user as any).studentProfileId as string | null;
  if (!profileId) {
    return (
      <div className="text-center py-20 text-gray-400">
        Δεν βρέθηκε προφίλ μαθητή.
      </div>
    );
  }

  const currentYear = await getCurrentYear();
  const [teachers, questionSets] = await Promise.all([
    getTeachersForStudent(profileId, currentYear.id),
    prisma.questionSet.findMany({
      where: { isActive: true, category: { in: ["TEACHER", "SELF", "INSTITUTION", "PORTAL"] } },
      include: { questions: { orderBy: { order: "asc" }, select: { id: true, text: true } } },
    }),
  ]);

  const byCategory = Object.fromEntries(questionSets.map((qs) => [qs.category, qs.questions]));

  return (
    <EvaluationFormClient
      teachers={teachers}
      teacherQuestions={byCategory.TEACHER ?? []}
      selfQuestions={byCategory.SELF ?? []}
      institutionQuestions={byCategory.INSTITUTION ?? []}
      portalQuestions={byCategory.PORTAL ?? []}
    />
  );
}
