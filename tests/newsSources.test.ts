import assert from "node:assert/strict";
import test from "node:test";
import { NEWS_DIRECTORIES, NEWS_MARKETS, NEWS_SOURCES } from "../lib/newsSources";

test("international news AC1 offers the eight requested markets and verified feed sources", () => {
  for (const market of ["AR", "FR", "ENG", "IE", "ZA", "AU", "NZ", "IT"]) {
    assert.ok(NEWS_MARKETS.includes(market), market);
    assert.ok(NEWS_DIRECTORIES.some(source => source.market === market));
  }
  assert.ok(NEWS_SOURCES.length >= 6);
  assert.equal(new Set(NEWS_DIRECTORIES.map(source => source.id)).size, NEWS_DIRECTORIES.length);
});

test("international news AC2 directory-only sources never claim an imported feed", () => {
  for (const id of ["irfu", "rugby-au", "all-blacks"]) {
    assert.equal(NEWS_DIRECTORIES.find(source => source.id === id)?.kind, "directory");
    assert.equal(NEWS_SOURCES.some(source => source.id === id), false);
  }
  for (const source of NEWS_DIRECTORIES) assert.equal(new URL(source.url).protocol, "https:");
});

test("international news AC3 retains publisher language and exact article host allowlists", () => {
  assert.equal(NEWS_SOURCES.find(source => source.id === "rugbyrama")?.language, "fr");
  assert.equal(NEWS_SOURCES.find(source => source.id === "fir")?.language, "it");
  for (const source of NEWS_SOURCES) {
    assert.equal(new URL(source.feed).protocol, "https:");
    assert.ok(source.hosts.length > 0);
    assert.equal(NEWS_DIRECTORIES.find(item => item.id === source.id)?.kind, "feed");
  }
});
