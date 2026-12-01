import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getOfficialWatchDirectory } from "../lib/officialWatchDirectory";
import { WATCH_PLACEHOLDER_OPTIONS } from "../lib/watchPlaceholderOptions";
import { OfficialWatchDirectoryContent } from "../app/components/OfficialWatchDirectory";
import type { Lang } from "../lib/usePrefs";

const international = ["rugbypass-tv", "rugby-europe-tv", "six-nations-watch"];
const regional = { AR: "disney-plus-ar", FR: "canal-plus-fr", GB: "tnt-sports-gb", US: "peacock-us", IT: "now-it" };

test("official viewing directory selects the exact country audience without granting match availability", () => {
  for (const [country, id] of Object.entries(regional)) {
    const entries = getOfficialWatchDirectory(country);
    assert.deepEqual(entries.map(entry => entry.id), [id, ...international]);
    assert.ok(entries.every(entry => entry.matchAvailability === "unverified"));
    assert.ok(entries.every(entry => entry.countries.length === 0 || entry.countries.includes(country)));
  }
});

test("unknown or absent countries receive international sources rather than an invented regional recommendation", () => {
  for (const country of [undefined, null, "", " ", "other", "XX", "<script>"]) {
    assert.deepEqual(getOfficialWatchDirectory(country).map(entry => entry.id), international);
  }
  assert.deepEqual(getOfficialWatchDirectory(" fr ").map(entry => entry.id), [regional.FR, ...international]);
});

test("directory entries have dated primary sources and only reviewed official destinations", () => {
  const hosts = new Set(["www.disneyplus.com", "www.canalplus.com", "www.tntsports.co.uk", "www.peacocktv.com", "www.nowtv.it", "rugbypass.tv", "info.rugbypass.tv", "www.rugbyeurope.eu", "www.sixnationsrugby.com"]);
  const all = [...new Map(Object.keys(regional).flatMap(country => getOfficialWatchDirectory(country)).map(entry => [entry.id, entry])).values()];
  assert.equal(all.length, 8);
  for (const entry of all) {
    for (const value of [entry.href, entry.sourceUrl]) {
      const url = new URL(value);
      assert.equal(url.protocol, "https:");
      assert.equal(url.username + url.password, "");
      assert.equal(url.search, "");
      assert.ok(hosts.has(url.hostname));
    }
    assert.ok(["platform", "official-directory"].includes(entry.kind));
    assert.ok(/^2026-12-01T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(entry.checkedAt));
    assert.ok(Number.isFinite(Date.parse(entry.checkedAt)));
  }
});

test("returned objects and country lists cannot mutate the catalogue or the owner's existing alternatives", () => {
  const previous = structuredClone(WATCH_PLACEHOLDER_OPTIONS);
  const first = getOfficialWatchDirectory("FR");
  first[0].name = "changed";
  first[0].countries.push("US");
  first.pop();
  const second = getOfficialWatchDirectory("FR");
  assert.equal(second[0].name, "CANAL+");
  assert.deepEqual(second[0].countries, ["FR"]);
  assert.deepEqual(second.map(entry => entry.id), [regional.FR, ...international]);
  assert.deepEqual(WATCH_PLACEHOLDER_OPTIONS, previous);
});

test("real directory HTML shows source review and match disclaimers in all four languages", () => {
  const labels: Record<Lang, [string, string]> = {
    es: ["Este directorio no confirma", "Partido sin verificar"],
    en: ["This directory does not confirm", "Match unverified"],
    fr: ["Cet annuaire ne confirme", "Match non vérifié"],
    it: ["Questo elenco non conferma", "Partita non verificata"],
  };
  for (const lang of Object.keys(labels) as Lang[]) {
    const html = renderToStaticMarkup(createElement(OfficialWatchDirectoryContent, { lang, country: "FR", onCountryChange: () => {} }));
    assert.ok(html.includes(labels[lang][0]));
    assert.ok(html.includes(labels[lang][1]));
    assert.ok(html.includes('href="https://www.canalplus.com/sport/rugby"'));
    assert.ok(/datetime="2026-12-01T05:16:53\.000Z"/i.test(html));
    assert.ok(html.includes('rel="noopener noreferrer"'));
    assert.equal(html.includes("Disney+"), false);
    assert.equal(html.includes("Peacock"), false);
  }
});
