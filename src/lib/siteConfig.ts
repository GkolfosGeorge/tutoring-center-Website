// Central place for homepage/navbar content that is likely to change soon
// (real name, founding year, external links) — keeps it out of component files.

export const SITE_NAME = "Φροντιστήριο Χριστάκογλου";

// Used to compute "χρόνια λειτουργίας" dynamically as (currentYear - FOUNDING_YEAR).
export const FOUNDING_YEAR = 2013;

export const CONTACT = {
  addressLines: ["Φιλίππου 88", "Κουφάλια Θεσσαλονίκης", "Τ.Κ. 57100"],
mapsUrl: "https://maps.app.goo.gl/CNfgKiCwWVtMFfxK8",
  // TODO: πραγματικό σταθερό τηλέφωνο — mock τιμή προς αντικατάσταση.
  // `phone` τροφοδοτεί το tel: link (χωρίς κενά), `phoneDisplay` το ορατό κείμενο.
  phone: "2391052332",
  phoneDisplay: "23910 52332",
  // TODO: πραγματικό κινητό τηλέφωνο — mock τιμή προς αντικατάσταση.
  mobile: "6936851518",
  mobileDisplay: "693 68 51 518",
  // TODO: πραγματικό email επικοινωνίας — mock τιμή προς αντικατάσταση.
  email: "frontistirio.me.christakoglou@gmail.com",
};
// Stadiodromia.gr links (Βάσεις-Σχολές κ.λπ., dropdown "Εκπαιδευτικές
// Υπηρεσίες") ζουν πλέον σε src/lib/constants/external-links.ts — διαβάζουν
// από env vars γιατί περιέχουν το προσωπικό "cid" του λογαριασμού μας.

// TODO: πραγματικά links — παραδοθέντα, hardcoded ok (δεν περιέχουν cid/μυστικό).
export const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/100078998815903",
  googleBusiness: "#",
  githubProfile: "https://github.com/GkolfosGeorge",
};

// Το RSS feed της "Εκπαιδευτικής Επικαιρότητας" (quick-access row στην αρχική)
// ζει πλέον σε src/lib/newsFeed.ts — server-only env var, βλ. εκεί.
