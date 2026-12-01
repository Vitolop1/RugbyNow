import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
const formalRequire = createRequire(`${process.cwd()}/tests/formal-runtime.cjs`);
formalRequire("tsx/cjs");
const { canonicalNewsUrl, reconcileNews } = formalRequire("../lib/newsReconciliation.ts") as typeof import("../lib/newsReconciliation");
import type { NewsData, NewsItem } from "../lib/news";
const { NEWS_SOURCES, parseNewsFeed } = formalRequire("../lib/news.ts") as typeof import("../lib/news");

test("finite grid binds source trust, time bounds, deduplication and input immutability to production", () => {
  const now = "2026-11-30T18:00:00.000Z", clock = Date.parse(now);
  for (const age of [-300001, -300000, 0, 30 * 86400000, 30 * 86400000 + 1]) {
    for (const host of ["publisher.test", "news.publisher.test", "publisher.test.evil", "elsewhere.test"]) {
      for (const ok of [false, true]) {
        const item: NewsItem = { id: "p:one", title: "Rugby", href: `https://${host}/one?utm_source=rss&fbclid=x`,
          sourceId: "p", sourceName: "Publisher", language: "en", publishedAt: new Date(clock - age).toISOString() };
        const previous: NewsData = { generatedAt: now, items: [item], feeds: [] };
        const input = { now, sources: [{ id: "p", hosts: ["publisher.test"] }], previous,
          results: [ok ? { ok: true as const, items: [item, { ...item, href: `https://${host}/one#g` }] } : { ok: false as const }] };
        const before = JSON.stringify(input), result = reconcileNews(input);
        const admitted = age >= -300000 && age <= 30 * 86400000 && ["publisher.test", "news.publisher.test"].includes(host);
        assert.equal(result.items.length, admitted ? 1 : 0);
        assert.equal(result.feeds[0].ok, ok);
        assert.equal(result.feeds[0].lastSuccessAt, ok ? now : null);
        assert.equal(JSON.stringify(input), before);
      }
    }
  }
  assert.equal(canonicalNewsUrl("https://user:pass@publisher.test/one"), null);
  assert.equal(canonicalNewsUrl("http://publisher.test/one"), null);
  assert.equal(canonicalNewsUrl("https://publisher.test/a?edition=2&UTM_source=x&GCLID=y"), "https://publisher.test/a?edition=2");
});

test("calendar grid rejects impossible publication and success dates without changing source evidence", () => {
  const source = { id: "p", hosts: ["publisher.test"] };
  for (const [day, now, valid] of [
    ["2026-11-30", "2026-12-01", true], ["2026-11-31", "2026-12-01", false],
    ["2026-04-30", "2026-05-01", true], ["2026-04-31", "2026-05-01", false],
    ["2024-02-29", "2024-03-01", true], ["2026-02-29", "2026-03-01", false],
    ["2000-02-29", "2000-03-01", true], ["1900-02-29", "1900-03-01", false],
  ] as const) {
    const stamp = `${day}T10:00:00.000Z`, clock = `${now}T12:00:00.000Z`;
    const item: NewsItem = { id: "p:one", title: "Rugby", href: "https://publisher.test/one", sourceId: "p", sourceName: "Publisher", language: "en", publishedAt: stamp };
    const previous: NewsData = { generatedAt: clock, items: [item], feeds: [{ sourceId: "p", ok: true, checkedAt: stamp, lastSuccessAt: stamp, count: 1 }] };
    const before = structuredClone(previous);
    for (const ok of [false, true]) {
      const result = reconcileNews({ sources: [source], results: [ok ? { ok: true, items: [item] } : { ok: false }], previous, now: clock });
      assert.equal(result.items.length, valid ? 1 : 0, stamp);
      assert.equal(result.feeds[0].lastSuccessAt, ok ? clock : valid ? stamp : null);
      assert.deepEqual(previous, before);
    }
    if (!valid) assert.throws(() => reconcileNews({ sources: [], results: [], previous, now: stamp }), /clock/);
  }
});

test("timestamp shape grid rejects partial or non-UTC clocks and preserves valid UTC precision", () => {
  const previous: NewsData = { generatedAt: "", items: [], feeds: [] };
  for (const now of ["2026-12-01", "2026-12-01T12:00:00", "2026-12-01T12:00:00+00:00", "2026-12-01T24:00:00Z", "2026-12-01T12:60:00Z", "2026-12-01T12:00:60Z", " 2026-12-01T12:00:00Z", "2026-12-01T12:00:00Z ", "2026-12-01T12:00:00.1234Z"]) {
    assert.throws(() => reconcileNews({ sources: [], results: [], previous, now }), /clock/);
  }
  for (const fraction of ["", ".1", ".12", ".123"]) {
    const now = `2026-12-01T12:00:00${fraction}Z`;
    assert.deepEqual(reconcileNews({ sources: [], results: [], previous, now }), { generatedAt: now, items: [], feeds: [] });
  }
});

test("source calendar grid binds raw RSS dates through parsing and reconciliation to the publication rule", () => {
  const source=NEWS_SOURCES[0];
  for(const year of [2024,2026]) for(let month=1;month<=12;month++) for(let day=28;day<=32;day++) {
    const now=new Date(Date.UTC(year,month,10,12)).toISOString();
    const stamp=`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}T10:00:00.000Z`;
    const valid=day<=new Date(Date.UTC(year,month,0)).getUTCDate();
    const items=parseNewsFeed(`<rss><channel><item><title>Rugby</title><link>https://uar.com.ar/one</link><pubDate>${stamp}</pubDate></item></channel></rss>`,source,new Date(now));
    const result=reconcileNews({sources:[source],results:[{ok:true,items}],previous:{generatedAt:now,items:[],feeds:[]},now});
    assert.equal(result.items.length,valid?1:0,stamp);
    if(valid)assert.equal(result.items[0].publishedAt,stamp);
  }
});
