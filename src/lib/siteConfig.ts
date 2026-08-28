// Central place for homepage/navbar content that is likely to change soon
// (real name, founding year, external links) — keeps it out of component files.

export const SITE_NAME = "Φροντιστήριο Χριστακόγλου";

// Used to compute "χρόνια λειτουργίας" dynamically as (currentYear - FOUNDING_YEAR).
export const FOUNDING_YEAR = 2013;

export const CONTACT = {
  address: "Φιλίππου 88, Κουφάλια",
  phone: "23910 52332",
};

// Stadiodromia.gr links (Βάσεις-Σχολές κ.λπ., dropdown "Εκπαιδευτικές
// Υπηρεσίες") ζουν πλέον σε src/lib/constants/external-links.ts — διαβάζουν
// από env vars γιατί περιέχουν το προσωπικό "cid" του λογαριασμού μας.

// TODO: πραγματικά links — παραδοθέντα, hardcoded ok (δεν περιέχουν cid/μυστικό).
export const SOCIAL_LINKS = {
  facebook: "#",
  googleBusiness: "#",
  githubProfile: "#", // TODO: παραδοθέν GitHub profile username/URL για το footer credit
};

// Το RSS feed της "Εκπαιδευτικής Επικαιρότητας" (quick-access row στην αρχική)
// ζει πλέον σε src/lib/newsFeed.ts — server-only env var, βλ. εκεί.
