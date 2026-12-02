import assert from "node:assert/strict";
import test from "node:test";
import { headlineText, relativeAge } from "../app/news/articleText";

test("headline references convert Unicode scalar values in one pass and preserve literal invalid input", () => {
  for (const value of [0x27, 0xa0, 0x2019, 0xd7ff, 0xe000, 0x1f3c9, 0x10ffff]) {
    for (const reference of [`&#00${value};`, `&#x${value.toString(16)};`, `&#X${value.toString(16).toUpperCase()};`]) {
      assert.equal(headlineText(`Rugby${reference}XV`), `Rugby${String.fromCodePoint(value)}XV`);
    }
  }
  for (const literal of ["&#0;", "&#xD800;", "&#57343;", "&#x110000;", "&#1114112;", "&#xZW;", "&#39", "&amp;#39;"]) {
    assert.equal(headlineText(literal), literal);
  }
  assert.equal(headlineText("&#38;#39;"), "&#39;");
});

test("publication age changes only at elapsed minute, hour and day boundaries", () => {
  const viewedAt = "2026-12-01T23:48:25.105Z";
  const format = new Intl.RelativeTimeFormat("en");
  for (const [seconds, expected] of [
    [-1, null], [0, "just now"], [59, "just now"], [60, "1 minute ago"],
    [3599, "59 minutes ago"], [3600, "1 hour ago"], [86399, "23 hours ago"],
    [86400, "1 day ago"], [172800, "2 days ago"],
  ] as const) {
    const publishedAt = new Date(Date.parse(viewedAt) - seconds * 1000).toISOString();
    assert.equal(relativeAge(format, publishedAt, viewedAt, "just now"), expected);
  }
  assert.equal(relativeAge(format, "unknown", viewedAt, "just now"), null);
});
