// Prompt: prompts/news-reconciliation.prompt.md

import { safeNewsImage, type NewsData, type NewsFeedState, type NewsItem } from "./news";

type Source = { id: string; hosts: string[] };
type Result = { ok: true; items: NewsItem[] } | { ok: false };
export type ReconciledFeed = NewsFeedState & {
  lastSuccessAt: string | null;
  status: "fresh" | "fallback" | "empty" | "unavailable";
  retainedCount: number;
};
type Input = { sources: Source[]; results: Result[]; previous: NewsData; now: string };

export function canonicalNewsUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_/i.test(key) || /^(fbclid|gclid)$/i.test(key)) url.searchParams.delete(key);
    }
    return url.toString();
  } catch { return null; }
}

function utcTimestamp(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return null;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return null;
  const expected = value.includes(".")
    ? value.replace(/\.(\d{1,3})Z$/, (_, fraction: string) => `.${fraction.padEnd(3, "0")}Z`)
    : value.replace(/Z$/, ".000Z");
  return new Date(timestamp).toISOString() === expected ? timestamp : null;
}

export function reconcileNews({ sources, results, previous, now }: Input): NewsData & { feeds: ReconciledFeed[] } {
  const clock = utcTimestamp(now);
  if (clock === null || sources.length !== results.length) {
    throw new Error("Invalid news reconciliation clock or result count");
  }
  const successDate = (value: string | null | undefined) => {
    const timestamp = utcTimestamp(value);
    return timestamp !== null && timestamp <= clock ? new Date(timestamp).toISOString() : null;
  };
  const validItems = (items: NewsItem[], source: Source) => items.flatMap(item => {
    if (!item || item.sourceId !== source.id || typeof item.href !== "string" || typeof item.title !== "string" || !item.title.trim()) return [];
    const href = canonicalNewsUrl(item.href);
    const published = utcTimestamp(item.publishedAt);
    if (!href || published === null || published < clock - 30 * 86400000 || published > clock + 300000) return [];
    const hostname = new URL(href).hostname;
    if (!source.hosts.some(host => hostname === host || hostname.endsWith(`.${host}`))) return [];
    const image = safeNewsImage(item.image);
    const clean = { ...item, href };
    if (image) clean.image = image;
    else delete clean.image;
    return [clean];
  }).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 12);

  const candidates: NewsItem[] = [];
  const feeds: ReconciledFeed[] = sources.map((source, index) => {
    const result = results[index];
    const old = previous.feeds.find(feed => feed.sourceId === source.id);
    const lastSuccessAt = result.ok ? now : successDate(old?.lastSuccessAt) || (old?.ok ? successDate(old.checkedAt) : null);
    const rows = validItems(result.ok ? result.items : previous.items, source);
    candidates.push(...rows);
    return { sourceId: source.id, ok: result.ok, checkedAt: now, count: result.ok ? rows.length : 0,
      lastSuccessAt, status: result.ok ? (rows.length ? "fresh" : "empty") : (rows.length ? "fallback" : "unavailable"),
      retainedCount: result.ok ? 0 : rows.length };
  });
  const unique = new Map<string, NewsItem>();
  for (const item of candidates) {
    const prior = unique.get(item.href);
    if (!prior || Date.parse(item.publishedAt) > Date.parse(prior.publishedAt)) unique.set(item.href, item);
  }
  return { generatedAt: now, items: [...unique.values()].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)), feeds };
}
