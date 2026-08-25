import { PrismaClient, QuestionCategory } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

type QuestionSetJson = {
  category: string;
  questions: { order: number; text: string }[];
};

async function main() {
  const jsonPath = path.join(__dirname, "seed-data", "evaluation-questions.json");
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const version: number = raw.version;
  const questionSets: QuestionSetJson[] = raw.questionSets;

  for (const qs of questionSets) {
    const category = qs.category as QuestionCategory;

    const existing = await prisma.questionSet.findUnique({
      where: { category_version: { category, version } },
    });
    if (existing) {
      console.log(`⏭  ${category} v${version} υπάρχει ήδη, παραλείπεται.`);
      continue;
    }

    await prisma.questionSet.create({
      data: {
        category,
        version,
        isActive: true,
        questions: {
          create: qs.questions.map((q) => ({ text: q.text, order: q.order })),
        },
      },
    });
    console.log(`✓ ${category} v${version}: ${qs.questions.length} ερωτήσεις`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
