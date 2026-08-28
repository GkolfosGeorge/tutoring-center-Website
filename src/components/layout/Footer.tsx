import { Icons, STROKE_WIDTH } from "@/lib/icons";
import { CONTACT, SOCIAL_LINKS, SITE_NAME } from "@/lib/siteConfig";

const cards = [
  {
    icon: Icons.address,
    title: "Διεύθυνση",
    content: (
      <>
        <p>{CONTACT.address}</p>
        <p>τηλ. {CONTACT.phone}</p>
      </>
    ),
  },
  {
    icon: Icons.hours,
    title: "Ωράριο Λειτουργίας",
    // TODO: mock ωράριο — θα το επεξεργαστεί ο χρήστης
    content: (
      <>
        <p>Δευτέρα - Παρασκευή: 15:00 - 21:00</p>
        <p>Σάββατο: 09:00 - 13:00</p>
      </>
    ),
  },
  {
    icon: Icons.googleBusiness,
    title: "Βρείτε μας",
    content: (
      <div className="flex items-center gap-4 mt-1">
        <a href={SOCIAL_LINKS.facebook} aria-label="Facebook" className="text-white/70 hover:text-gold-400 transition-colors">
          <Icons.facebook className="w-5 h-5" strokeWidth={STROKE_WIDTH} />
        </a>
        <a href="#" aria-label="Email" className="text-white/70 hover:text-gold-400 transition-colors">
          <Icons.email className="w-5 h-5" strokeWidth={STROKE_WIDTH} />
        </a>
        <a href={SOCIAL_LINKS.googleBusiness} aria-label="Google Business" className="text-white/70 hover:text-gold-400 transition-colors">
          <Icons.googleBusiness className="w-5 h-5" strokeWidth={STROKE_WIDTH} />
        </a>
      </div>
    ),
  },
];

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {cards.map((card) => (
            <div key={card.title}>
              <div className="flex items-center gap-2 text-gold-400 mb-3">
                <card.icon className="w-5 h-5" strokeWidth={STROKE_WIDTH} />
                <h3 className="font-semibold text-sm uppercase tracking-wide">{card.title}</h3>
              </div>
              <div className="text-white/70 text-sm leading-relaxed space-y-0.5">{card.content}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} {SITE_NAME}. Σχεδιασμός &amp; ανάπτυξη από{" "}
        {/* TODO: πραγματικό GitHub profile link */}
        <a href={SOCIAL_LINKS.githubProfile} className="text-white/70 hover:text-gold-400 transition-colors underline underline-offset-2">
          GitHub
        </a>{" "}
        με τη βοήθεια του Claude.
      </div>
    </footer>
  );
}
