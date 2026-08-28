import { prisma } from "@/lib/prisma";
import { Trophy } from "lucide-react";
import SuccessYearGroup from "@/components/success-stories/SuccessYearGroup";

export const dynamic = "force-dynamic";

export default async function SuccessStoriesPage() {
  const stories = await prisma.successStory.findMany({ orderBy: [{ academicYear: "desc" }, { order: "asc" }] });

  const byYear = stories.reduce((acc, s) => {
    if (!acc[s.academicYear]) acc[s.academicYear] = [];
    acc[s.academicYear].push(s);
    return acc;
  }, {} as Record<number, typeof stories>);

  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);

  for (const year of years) {
    byYear[year].sort((a, b) =>
      `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, "el")
    );
  }

  return (
    <div className="pt-24 pb-20 px-4 max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <Trophy className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
        <h1 className="text-4xl font-bold text-gray-900 mb-3">Επιτυχόντες</h1>
        <p className="text-gray-500">Περήφανοι για κάθε μαθητή που πέτυχε τους στόχους του</p>
      </div>

      {years.length === 0 ? (
        <p className="text-center text-gray-400">Σύντομα θα προστεθούν επιτυχόντες!</p>
      ) : (
        <div className="space-y-10">
          {years.map((year) => (
            <div key={year}>
              <h2 className="text-2xl font-bold text-gray-700 mb-4 border-b border-gray-200 pb-2">{year}</h2>
              <SuccessYearGroup stories={byYear[year]} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
