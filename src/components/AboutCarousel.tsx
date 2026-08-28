"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { Icons, STROKE_WIDTH } from "@/lib/icons";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const SLIDE_DURATION = 5000;

// Size (px) of the giant faint icon behind each slide's text.
const BG_ICON_SIZE = 340;

const SLIDES = [
  {
    icon: Icons.evaluation,
    title: "Διετές σύστημα προετοιμασίας",
    text: "Ολοκληρωμένο διετές πρόγραμμα προετοιμασίας για τις πανελλαδικές εξετάσεις, σχεδιασμένο βήμα-βήμα.",
  },
  {
    icon: Icons.smallGroups,
    title: "Ολιγομελή τμήματα",
    text: "Ομοιογενή τμήματα των 4-5 ατόμων, ώστε κάθε μαθητής να έχει πραγματικά την προσοχή που χρειάζεται.Μαθητές με παρόμοιες μαθησιακές και γνωστικές ανάγκες.",
  },
  {
    icon: Icons.onlineLearning,
    title: "Ασύγχρονη διαδικτυακή εκπαίδευση",
    text: "Πρόσβαση σε πλήρη ψηφιακή βιβλιοθήκη, όποτε τη χρειάζετονται οι μαθητές και οι γονείς, από όπου κι αν βρίσκονται.",
  },
  {
    icon: Icons.books,
    title: "Ολοκληρωμένα συγγράμματα",
    text: "Βιβλία και σημειώσεις προσαρμοσμένα στην ύλη κάθε τάξης, χωρίς να χρειάζεται τίποτα άλλο.",
  },
  {
    icon: Icons.frequentTests,
    title: "Τακτικά διαγωνίσματα",
    text: "Συχνά διαγωνίσματα καθ' όλη τη διάρκεια της χρονιάς, ώστε η πρόοδος να ελέγχεται συνεχώς.",
  },
  {
    icon: Icons.orientation,
    title: "Ενημέρωση γονέων",
    text: "Συνεχής, άμεση ενημέρωση των γονέων για την πρόοδο και την επίδοση κάθε μαθητή.",
  },
];

export default function AboutCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [restartKey, setRestartKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const goTo = (i: number) => {
    setActiveIndex(i);
    setRestartKey((k) => k + 1);
  };

  useEffect(() => {
    if (reducedMotion || isPaused) return;
    const id = setInterval(() => {
      setActiveIndex((i) => (i + 1) % SLIDES.length);
    }, SLIDE_DURATION);
    return () => clearInterval(id);
  }, [isPaused, reducedMotion, restartKey]);

  const slide = SLIDES[activeIndex];
  const autoAdvancing = !reducedMotion && !isPaused;

  return (
    <section className="py-24 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center mb-12">
          <h2 className="font-display text-4xl font-bold text-navy-900">Λίγα λόγια για εμάς</h2>
        </ScrollReveal>

        <div
          className="relative h-[400px] bg-white rounded-2xl border border-navy-900/10 overflow-hidden"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Progress bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-navy-900/5 z-10">
            {autoAdvancing && (
              <div
                key={activeIndex}
                className="h-full bg-gold-500"
                style={{
                  animation: `carousel-progress ${SLIDE_DURATION}ms linear forwards`,
                  animationPlayState: isPaused ? "paused" : "running",
                }}
              />
            )}
          </div>

          {/* Giant faint background icon — fades in gradually on each slide change */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`bg-${activeIndex}`}
              initial={{ opacity: 0, rotate: reducedMotion ? 0 : -5 }}
              animate={{ opacity: 0.06, rotate: 0 }}
              exit={{ opacity: 0, rotate: reducedMotion ? 0 : 5 }}
              transition={{ duration: reducedMotion ? 0 : 0.8, ease: "easeOut" }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <slide.icon size={BG_ICON_SIZE} className="text-navy-900" strokeWidth={1} />
            </motion.div>
          </AnimatePresence>

          {/* Slide content */}
          <div className="relative h-full flex items-center justify-center px-8 sm:px-16">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, y: reducedMotion ? 0 : 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reducedMotion ? 0 : -16 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="text-center max-w-lg"
              >
                <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-navy-900/5 flex items-center justify-center">
                  <slide.icon className="w-7 h-7 text-navy-900" strokeWidth={STROKE_WIDTH} />
                </div>
                <h3 className="font-display text-2xl font-bold text-navy-900 mb-2">{slide.title}</h3>
                <p className="text-navy-900/60 leading-relaxed">{slide.text}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Dots */}
          <div className="absolute bottom-5 left-0 right-0 flex items-center justify-center gap-2">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Διαφάνεια ${i + 1}`}
                aria-current={i === activeIndex}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === activeIndex ? "w-8 bg-gold-500" : "w-2 bg-navy-900/15 hover:bg-navy-900/30"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
