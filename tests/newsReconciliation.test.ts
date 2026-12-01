import assert from "node:assert/strict";
import test from "node:test";
import { reconcileNews } from "../lib/newsReconciliation";
import type { NewsData, NewsItem } from "../lib/news";

const now = "2026-11-30T18:00:00.000Z";
const espn = { id: "espn", hosts: ["espn.com"] };
const article = (changes: Partial<NewsItem> = {}): NewsItem => ({
  id: "espn:one", title: "Rugby original", href: "https://www.espn.com/rugby/story/one",
  sourceId: "espn", sourceName: "ESPN Scrum", publishedAt: "2026-11-27T10:47:00.000Z",
  language: "en", ...changes,
});
const previous: NewsData = { generatedAt: "2026-11-29T10:00:00.000Z", items: [article()],
  feeds: [{ sourceId: "espn", ok: true, checkedAt: "2026-11-29T10:00:00.000Z", count: 1 }] };

test("AC1 a failed ESPN attempt retains dated headlines and identifies its last success", () => {
  const result = reconcileNews({ sources: [espn], results: [{ ok: false }], previous, now });
  assert.deepEqual(result.items, previous.items);
  assert.equal(result.feeds[0].status, "fallback");
  assert.equal(result.feeds[0].lastSuccessAt, previous.feeds[0].checkedAt);
  assert.equal(result.feeds[0].checkedAt, now);
  assert.equal(result.feeds[0].ok, false);
  assert.equal(previous.feeds[0].ok, true);
});

test("AC2 a valid empty source is successful without resurrecting old headlines", () => {
  const result = reconcileNews({ sources: [espn], results: [{ ok: true, items: [] }], previous, now });
  assert.deepEqual(result.items, []);
  assert.equal(result.feeds[0].status, "empty");
  assert.equal(result.feeds[0].ok, true);
  assert.equal(result.feeds[0].lastSuccessAt, now);
});

test("AC3 unknown previous success stays unknown, including invalid and future timestamps", () => {
  for (const checkedAt of ["invalid", "2026-12-02T00:00:00Z"]) {
    const result = reconcileNews({ sources: [espn], results: [{ ok: false }],
      previous: { ...previous, feeds: [{ sourceId: "espn", ok: false, checkedAt, count: 0 }] }, now });
    assert.equal(result.feeds[0].lastSuccessAt, null);
    assert.equal(result.items[0].publishedAt, previous.items[0].publishedAt);
  }
});

test("AC4 tracking-only variants deduplicate globally with stable newest attribution", () => {
  const first = article({ href: "https://www.espn.com/rugby/story/one?utm_source=rss&fbclid=abc#top" });
  const newer = article({ id: "other:one", sourceId: "other", sourceName: "Other source",
    href: "https://www.espn.com/rugby/story/one?gclid=def", publishedAt: "2026-11-28T10:00:00.000Z" });
  const result = reconcileNews({ sources: [espn, { id: "other", hosts: ["espn.com"] }],
    results: [{ ok: true, items: [first] }, { ok: true, items: [newer] }], previous, now });
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].sourceName, "Other source");
  assert.equal(result.items[0].href, "https://www.espn.com/rugby/story/one");
  assert.equal(first.href.includes("fbclid"), true);
});

test("AC5 stale, invalid and future headlines are excluded from fallback", () => {
  const items = [article({ publishedAt: "2026-10-01T00:00:00Z" }), article({ publishedAt: "invalid" }),
    article({ publishedAt: "2026-12-01T00:00:00Z" })];
  const result = reconcileNews({ sources: [espn], results: [{ ok: false }],
    previous: { ...previous, items }, now });
  assert.deepEqual(result.items, []);
  assert.equal(result.feeds[0].status, "unavailable");
});

test("rejects mismatched result counts and invalid clocks without mutating input", () => {
  const before = JSON.stringify(previous);
  assert.throws(() => reconcileNews({ sources: [espn], results: [], previous, now }));
  assert.throws(() => reconcileNews({ sources: [], results: [], previous, now: "invalid" }));
  assert.equal(JSON.stringify(previous), before);
});

test("fallback cannot impersonate an allowlisted publisher or retain a future success", () => {
  const result = reconcileNews({ sources: [espn], results: [{ ok: false }], now,
    previous: { ...previous, items: [article({ href: "https://espn.com.evil.test/one" })],
      feeds: [{ ...previous.feeds[0], lastSuccessAt: "2026-12-02T00:00:00Z", checkedAt: "2026-12-02T00:00:00Z" }] } });
  assert.deepEqual(result.items, []);
  assert.equal(result.feeds[0].lastSuccessAt, null);
});

test("AC3/AC5 impossible calendar dates never become a headline, source success or current clock", () => {
  const clock = "2026-12-01T12:00:00.000Z";
  const impossible = "2026-11-31T10:00:00.000Z";
  const backup: NewsData = { ...previous, items: [article({ publishedAt: impossible })],
    feeds: [{ ...previous.feeds[0], lastSuccessAt: impossible, checkedAt: impossible }] };
  const before = structuredClone(backup);
  for (const ok of [false, true]) {
    const result = reconcileNews({ sources: [espn], results: [ok ? { ok: true, items: backup.items } : { ok: false }], previous: backup, now: clock });
    assert.deepEqual(result.items, [], "rollover calendar dates must be rejected in fresh and fallback items");
    assert.equal(result.feeds[0].lastSuccessAt, ok ? clock : null, "an impossible prior success must remain unknown");
  }
  assert.throws(() => reconcileNews({ sources: [espn], results: [{ ok: false }], previous: backup, now: impossible }), /clock/);
  assert.deepEqual(backup, before, "rejected timestamps never change the backup");
});
