import ScrollReveal from "@/components/ui/scroll-reveal";
import { Icons, STROKE_WIDTH } from "@/lib/icons";

const services = [
  {
    icon: Icons.quality,
    title: "Ποιότητα",
    // TODO: θα το γράψει ο χρήστης
    desc: "Δεσμευόμαστε σε υψηλά πρότυπα διδασκαλίας και συνεχή βελτίωση των μεθόδων μας.",
  },
  {
    icon: Icons.techInfra,
    title: "Τεχνολογικές Υποδομές",
    desc: "Δυνατότητα τόσο δια ζώσης όσο και διαδικτυακών μαθημάτων.",
  },
  {
    icon: Icons.books,
    title: "Συγγράμματα",
    desc: "Βιβλία και σημειώσεις για όλους τους μαθητές Γυμνασίου και Λυκείου.",
  },
  {
    icon: Icons.platform,
    title: "Πλατφόρμα",
    desc: "Πλήρης πλατφόρμα διδασκαλίας, συνεχής ενημέρωση υλικού, άμεση ενημέρωση γονέων-μαθητών.",
  },
  {
    icon: Icons.orientation,
    title: "Επαγγελματικός Προσανατολισμός",
    // TODO: θα το γράψει ο χρήστης
    desc: "Καθοδήγηση των μαθητών στην επιλογή σπουδών με βάση τις κλίσεις και τους στόχους τους.",
  },
  {
    icon: Icons.evaluation,
    title: "Αξιολόγηση",
    desc: "Τουλάχιστον 4 κύκλοι διαγωνισμάτων κατά τη διάρκεια της χρονιάς, τεστ, προσομοίωση πανελλαδικών εξετάσεων (ΟΕΦΕ).",
  },
];

export default function ServicesSection() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center mb-16">
          <h2 className="font-display text-4xl font-bold text-navy-900 mb-4">
            Οι υπηρεσίες μας
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, i) => (
            <ScrollReveal key={service.title} delay={(i % 3) * 0.1}>
              <div className="bg-white rounded-2xl p-6 border border-navy-900/10 h-full hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-navy-900/5 rounded-xl flex items-center justify-center mb-4">
                  <service.icon className="w-6 h-6 text-navy-900" strokeWidth={STROKE_WIDTH} />
                </div>
                <h3 className="font-semibold text-navy-900 mb-2">{service.title}</h3>
                <p className="text-navy-900/60 text-sm leading-relaxed">{service.desc}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
