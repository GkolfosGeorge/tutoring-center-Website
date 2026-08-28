// Links to public.stadiodromia.gr — every one of these URLs carries our
// account's personal "cid" identifier as a query param, so the real values
// live in env vars (NEXT_PUBLIC_* since they're read client-side in the
// navbar), never hardcoded here. Falls back to "#" when unset.
//
// NOT the RSS feed used by the "Εκπαιδευτική Επικαιρότητα" widget on the
// homepage (see NEWS_RSS_URL in src/lib/siteConfig.ts) — that's a different,
// separate stadiodromia.gr resource (XML feed, not a page link).
export const EXTERNAL_LINKS = {
  ekpaideftikiEpikairotita: process.env.NEXT_PUBLIC_EKPAIDEFTIKI_EPIKAIROTITA_URL || "#",
  vaseisScholes: process.env.NEXT_PUBLIC_VASEIS_SCHOLES_URL || "#",
  themataPanelladikon: process.env.NEXT_PUBLIC_THEMATA_PANELLADIKON_URL || "#",
  ypologismosMorion: process.env.NEXT_PUBLIC_YPOLOGISMOS_MORION_URL || "#",
};
