import Image from "next/image";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { Icons, STROKE_WIDTH } from "@/lib/icons";
import { EXTERNAL_LINKS } from "@/lib/constants/external-links";
import { formatDate } from "@/lib/utils";
import type { NewsItem } from "@/lib/newsFeed";

const quickLinks = [
  { icon: Icons.vaseisScholes, label: "Βάσεις-Σχολές", href: EXTERNAL_LINKS.vaseisScholes },
  { icon: Icons.thematapPanelladikon, label: "Θέματα Πανελλαδικών", href: EXTERNAL_LINKS.themataPanelladikon },
  { icon: Icons.ypologismosMorion, label: "Υπολογισμός Μορίων", href: EXTERNAL_LINKS.ypologismosMorion },
];

export default function QuickAccessRow({ news }: { news: NewsItem[] }) {
  return (
    <section className="py-16 bg-navy-950/[0.03]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {quickLinks.map((link, i) => (
          <ScrollReveal key={link.label} delay={i * 0.1}>
            <a
              href={link.href}
              className="relative flex flex-col items-center justify-center text-center gap-3 bg-white rounded-2xl border border-navy-900/10 h-full min-h-[11rem] p-6 hover:shadow-md hover:border-gold-400/40 transition-all overflow-hidden"
            >
              <Image
                src="/logo-os.png"
                alt=""
                fill
                className="object-contain p-8 opacity-10 pointer-events-none"
              />
              <div className="relative w-14 h-14 rounded-full bg-navy-900/5 flex items-center justify-center">
                <link.icon className="w-9 h-9 text-navy-900" strokeWidth={STROKE_WIDTH} />
              </div>
              <span className="relative font-medium text-navy-900 text-base">{link.label}</span>
            </a>
          </ScrollReveal>
        ))}

        <ScrollReveal delay={0.3}>
          <div className="bg-white rounded-2xl border border-navy-900/10 h-full min-h-[11rem] p-5 flex flex-col">
            <div className="flex items-center gap-2 mb-3 text-navy-900">
              <Icons.news className="w-7 h-7" strokeWidth={STROKE_WIDTH} />
              <h3 className="font-medium text-base">Εκπαιδευτική Επικαιρότητα</h3>
            </div>
            {news.length === 0 ? (
              <p className="text-xs text-navy-900/40">Δεν υπάρχουν διαθέσιμα νέα αυτή τη στιγμή.</p>
            ) : (
              <ul className="space-y-2 overflow-hidden">
                {news.map((item) => (
                  <li key={item.link}>
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="block group">
                      <p className="text-[13px] text-navy-900/40">{formatDate(item.date)}</p>
                      <p className="text-sm text-navy-900/80 group-hover:text-gold-600 leading-snug line-clamp-2 transition-colors">
                        {item.title}
                      </p>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
