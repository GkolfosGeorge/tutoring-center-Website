import ScrollReveal from "@/components/ui/scroll-reveal";
import { Trophy } from "lucide-react";

type Story = {
  id: string;
  firstName: string;
  lastName: string;
  university: string;
  department: string | null;
};

export default function SuccessYearGroup({ stories }: { stories: Story[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stories.map((s, i) => (
        <ScrollReveal key={s.id} delay={(i % 8) * 0.05}>
          <div className="bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200 rounded-2xl p-4 text-center h-full">
            <Trophy className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
            <p className="font-bold text-gray-900">{s.firstName} {s.lastName}</p>
            <p className="text-blue-700 font-medium text-sm mt-1">{s.university}</p>
            {s.department && <p className="text-gray-500 text-xs mt-0.5">{s.department}</p>}
          </div>
        </ScrollReveal>
      ))}
    </div>
  );
}
