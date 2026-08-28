// Fetches the "Εκπαιδευτική Επικαιρότητα" RSS feed for the homepage
// quick-access row. Server-only (never imported from a "use client" file) —
// the feed URL carries our account's "cid", same as the links in
// src/lib/constants/external-links.ts, but since this is only ever fetched
// server-side it does NOT need a NEXT_PUBLIC_ prefix (would otherwise ship
// the cid to the client bundle for no reason).
//
// No database/cron here on purpose: the feed itself already returns items in
// (roughly) chronological order and Next's fetch cache with `revalidate`
// gives us hourly-fresh data without any extra infrastructure. Revisit with
// a DB-backed approach only if the feed turns out to need heavier processing.

export type NewsItem = {
  title: string;
  date: Date;
  link: string;
};

const FEED_URL = process.env.STADIODROMIA_NEWS_RSS_URL;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function extractTag(block: string, tag: string): string | null {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  return match ? decodeXmlEntities(match[1]) : null;
}

function parseFeed(xml: string): NewsItem[] {
  const items: NewsItem[] = [];
  const itemBlocks = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];

  for (const block of itemBlocks) {
    const title = extractTag(block, "title");
    const pubDate = extractTag(block, "pubDate");
    const link = extractTag(block, "link");
    if (!title || !pubDate || !link) continue;

    const date = new Date(pubDate);
    if (Number.isNaN(date.getTime())) continue;

    items.push({ title, date, link });
  }

  return items;
}

export async function getLatestNews(limit = 4): Promise<NewsItem[]> {
  if (!FEED_URL) return [];

  try {
    const res = await fetch(FEED_URL, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];

    const xml = await res.text();
    const items = parseFeed(xml);
    items.sort((a, b) => b.date.getTime() - a.date.getTime());
    return items.slice(0, limit);
  } catch {
    // External feed being slow/down should never break the homepage.
    return [];
  }
}
