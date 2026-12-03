import { readFileSync } from "node:fs";

const useSnapshot = process.env.RN_NEWS_FIXTURE_MODE === "fallback";
const dataPath = useSnapshot ? "../../data/news-snapshot.json" : "./news-editorial.json";
const edition = JSON.parse(readFileSync(new URL(dataPath, import.meta.url)));
const editionTime = Date.parse(edition.generatedAt) + 8 * 60 * 60 * 1000;
const fetchOriginal = globalThis.fetch;
const sourceByHost = new Map([
  ["uar.com.ar", "uar"],
  ["feeds.bbci.co.uk", "bbc"],
  ["www.rugbyrama.fr", "rugbyrama"],
  ["www.sarugbymag.co.za", "sa-rugby-mag"],
  ["www.federugby.it", "fir"],
]);

if (!process.env.RN_PRESERVE_DATE) globalThis.Date = new Proxy(Date, {
  apply: target => new target(editionTime).toString(),
  construct: (target, args, newTarget) => Reflect.construct(target, args.length ? args : [editionTime], newTarget),
});

globalThis.fetch = (input, options) => {
  const headers = new Headers(options?.headers);
  if (!headers.get("accept")?.includes("application/rss+xml")) return fetchOriginal(input, options);

  const source = sourceByHost.get(new URL(input).hostname);
  if (useSnapshot || !source) return Promise.resolve(new Response(null, { status: 503 }));

  const items = edition.items.filter(item => item.sourceId === source).map(item => `<item>
    <title><![CDATA[${item.title}]]></title>
    <link><![CDATA[${item.href}]]></link>
    <pubDate>${item.publishedAt}</pubDate>
    <media:thumbnail url="${item.image.replaceAll("&", "&amp;")}"/>
  </item>`);
  const feed = `<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>${items.join("")}</channel></rss>`;
  return Promise.resolve(new Response(feed, { headers: { "content-type": "application/rss+xml" } }));
};
