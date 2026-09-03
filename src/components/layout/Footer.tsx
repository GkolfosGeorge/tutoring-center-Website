import { Icons, STROKE_WIDTH } from "@/lib/icons";
import { CONTACT, SOCIAL_LINKS, SITE_NAME } from "@/lib/siteConfig";

const cards = [
  {
    icon: Icons.address,
    title: "Διεύθυνση",
    content: (
      <>
        {CONTACT.addressLines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
        <a
          href={CONTACT.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-2 text-sm underline text-gold-400 hover:text-gold-300"
        >
          Δείτε στον χάρτη
        </a>
      </>
    ),
  },
  {
    icon: Icons.hours,
    title: "Ωράριο Λειτουργίας",
    // TODO: mock ωράριο — θα το επεξεργαστεί ο χρήστης
    content: (
      <>
        <p>Δευτέρα - Παρασκευή: 14:30 - 22:00</p>
        <p>Σάββατο: 09:00 - 15:00</p>
      </>
    ),
  },
  {
    icon: Icons.googleBusiness,
    title: "Βρείτε μας",
    content: (
      <div className="space-y-1.5 mt-1">
        <a href={`tel:${CONTACT.phone}`} className="flex items-center gap-2 hover:text-gold-400 transition-colors">
          <Icons.phone className="w-4 h-4 shrink-0" strokeWidth={STROKE_WIDTH} />
          {CONTACT.phoneDisplay}
        </a>
        <a href={`tel:${CONTACT.mobile}`} className="flex items-center gap-2 hover:text-gold-400 transition-colors">
          <Icons.mobile className="w-4 h-4 shrink-0" strokeWidth={STROKE_WIDTH} />
          {CONTACT.mobileDisplay}
        </a>
        <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 hover:text-gold-400 transition-colors">
          <Icons.email className="w-4 h-4 shrink-0" strokeWidth={STROKE_WIDTH} />
          {CONTACT.email}
        </a>
        <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-gold-400 transition-colors">
          <Icons.facebook className="w-4 h-4 shrink-0" strokeWidth={STROKE_WIDTH} />
          Facebook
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
        <a
          href={SOCIAL_LINKS.githubProfile}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-white/70 hover:text-gold-400 transition-colors underline underline-offset-2"
        >
          GkolfosGeorge
          <Icons.github className="w-3.5 h-3.5" />
        </a>
      </div>
    </footer>
  );
}
