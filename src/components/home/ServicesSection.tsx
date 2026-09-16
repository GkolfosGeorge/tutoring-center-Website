import ScrollReveal from "@/components/ui/scroll-reveal";
import { Icons, STROKE_WIDTH } from "@/lib/icons";

const services = [
  {
    icon: Icons.quality,
    title: "Ποιότητα",
    desc: "Σύγχρονα και υψηλά πρότυπα διδασκαλίας, προσαρμοσμένα στις ανάγκες του μαθητή.",
  },
  {
    icon: Icons.techInfra,
    title: "Τεχνολογικές Υποδομές",
    desc: "Δια ζώσης και διαδικτυακά μαθήματα. Πλήρης ψηφιακή πλατφόρμα διδασκαλίας. ",
  },
  {
    icon: Icons.books,
    title: "Συγγράμματα",
    desc: "Έντυπα και ηλεκτρονικά βιβλία και σημειώσεις για όλους τους μαθητές.",
  },
  {
    icon: Icons.evaluation,
    title: "Αξιολόγηση",
    desc: "Οργανωμένοι κύκλοι διαγωνισμάτων, τέστ, προσομοίωση πανελλαδικών εξετάσεων. ",
  },
  {
    icon: Icons.orientation,
    title: "Επαγγελματικός Προσανατολισμός",
    desc: "Καθοδήγηση των μαθητών στην επιλογή σπουδών, συμπλήρωση μηχανογραφικού, οδηγός σταδιοδρομίας",
  },
  {
    icon: Icons.rating,
    title: "Ανατροφοδότηση",
    desc: "Αξιολόγηση εκπαιδευτικού έργου μέσω της πλατφόρμας απο μαθητές και γονείς, συνεχής βελτίωση των εκπαιδευτικών μας υπηρεσιών. ",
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
