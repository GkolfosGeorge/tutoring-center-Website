import ScrollReveal from "@/components/ui/scroll-reveal";
import AnimatedCounter from "./AnimatedCounter";
import AnimatedLogo from "@/components/AnimatedLogo";
import { FOUNDING_YEAR } from "@/lib/siteConfig";

export default function HeroSection() {
  const yearsRunning = new Date().getFullYear() - FOUNDING_YEAR;

  return (
    <section className="relative bg-gradient-to-br from-galazio-300 via-galazio-400 to-galazio-500 pt-32 pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <ScrollReveal>
         

          <h1 className="font-display text-5xl md:text-7xl font-bold text-navy-900 mb-6 leading-tight">
            Φροντιστήριο Χριστάκoγλου
          </h1>

          <p className="text-lg text-navy-900/70 max-w-xl mb-10 leading-relaxed">
            Από το {FOUNDING_YEAR}, στα Κουφάλια, δίπλα στους μαθητές μας με στόχο την
            ουσιαστική κατανόηση της ύλης και όχι την αποστήθιση. Πιστεύουμε πως η
            σταθερή δουλειά και η προσωπική καθοδήγηση φέρνουν το αποτέλεσμα που
            αξίζει σε κάθε μαθητή.
          </p>

          <div className="flex flex-wrap gap-10">
            <div className="flex items-center gap-4">
              <span className="font-display text-7xl font-bold text-gold-600 leading-none">
                <AnimatedCounter target={yearsRunning} suffix="+" />
              </span>
              <span className="text-navy-900/60 text-sm font-semibold uppercase leading-snug">
                Χρόνια
                <br />
                λειτουργίας
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-display text-7xl font-bold text-gold-600 leading-none">
                {/* TODO: σύνδεση με πραγματικό αριθμό από τον πίνακα επιτυχόντων */}
                <AnimatedCounter target={400} suffix="+" />
              </span>
              <span className="text-navy-900/60 text-sm font-semibold uppercase leading-snug">
                παιδιά μας
                <br />
                στα πανεπιστήμια
              </span>
            </div>
          </div>
        </ScrollReveal>

        <div className="flex items-center justify-center">
          <AnimatedLogo size={330} animateIn priority className="opacity-40" />
        </div>
      </div>
    </section>
  );
}
