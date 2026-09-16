import ScrollReveal from "@/components/ui/scroll-reveal";
import { Button } from "@/components/ui/button";
import { Icons, STROKE_WIDTH } from "@/lib/icons";

type ExternalResource = {
  label: string;
  href: string;
  description: string;
};

export default function ExternalResourcesPage({
  title,
  resources,
}: {
  title: string;
  resources: ExternalResource[];
}) {
  return (
    <div className="pt-32 pb-24 px-4 max-w-3xl mx-auto">
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-10 text-center">{title}</h1>
      <div className="space-y-6">
        {resources.map((resource, i) => (
          <ScrollReveal key={resource.href} delay={i * 0.1}>
            <div className="bg-white rounded-2xl border border-navy-900/10 p-6 sm:p-8">
              <h2 className="font-medium text-navy-900 text-lg mb-2">{resource.label}</h2>
              <p className="text-navy-900/60 text-sm mb-5">{resource.description}</p>
              <a href={resource.href} target="_blank" rel="noopener noreferrer">
                <Button variant="outline">
                  Μετάβαση
                  <Icons.arrowRight className="ml-2 w-4 h-4" strokeWidth={STROKE_WIDTH} />
                </Button>
              </a>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}
