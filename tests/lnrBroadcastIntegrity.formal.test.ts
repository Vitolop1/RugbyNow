import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { createRequire } from "node:module";
const formalRequire = createRequire(`${process.cwd()}/tests/formal-runtime.cjs`);
formalRequire("tsx/cjs");
import type { LnrBroadcastRound } from "../lib/lnrBroadcastIntegrity";
const { getScheduledLnrKickoff, replaceLnrBroadcastRound } = formalRequire("../lib/lnrBroadcastIntegrity.ts") as typeof import("../lib/lnrBroadcastIntegrity");
const { parseLnrBroadcastRound } = formalRequire("../lib/lnrBroadcasts.ts") as typeof import("../lib/lnrBroadcasts");
import type { ConfirmedMatchBroadcast } from "../lib/matchBroadcasts";
const { getConfirmedMatchBroadcasts } = formalRequire("../lib/matchBroadcasts.ts") as typeof import("../lib/matchBroadcasts");

test("formal grid: published schedule preserves local date, clock and edition across Paris DST", () => {
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const lastSunday = (year: number, month: number) => { const end = new Date(Date.UTC(year, month, 0)); return end.getUTCDate() - end.getUTCDay(); };
  for (const firstYear of [2024, 2025, 2026, 2027]) for (let month = 1; month <= 12; month++) {
    for (const day of [1, 15, 28]) for (const hour of [0, 2, 12, 21, 23]) for (const minute of [0, 30]) {
      const date = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
      const instant = getScheduledLnrKickoff({ season: `${firstYear}-${firstYear + 1}`, date, time: `${hour}h${String(minute).padStart(2, "0")}` });
      const year = firstYear + (month < 7 ? 1 : 0);
      if ((month === 3 || month === 10) && day === lastSunday(year, month) && hour === 2) {
        assert.equal(instant, null);
        continue;
      }
      if (instant === null) throw Error("an ordinary published Paris time must resolve");
      const parts = Object.fromEntries(format.formatToParts(new Date(instant)).map(part => [part.type, part.value]));
      assert.deepEqual([Number(parts.year), Number(parts.month), Number(parts.day), Number(parts.hour), Number(parts.minute)], [firstYear + (month < 7 ? 1 : 0), month, day, hour, minute]);
      assert.equal(new Date(instant).getUTCSeconds(), 0);
      assert.equal(new Date(instant).getUTCMilliseconds(), 0);
    }
  }
  assert.equal(getScheduledLnrKickoff({ season: "2026-2027", date: "22/10", time: "21h00" }), "2026-10-22T19:00:00.000Z");
  assert.equal(getScheduledLnrKickoff({ season: "2026-2027", date: "03/12", time: "21h00" }), "2026-12-03T20:00:00.000Z");
  for (let minute = 0; minute < 60; minute++) {
    const time = `02h${String(minute).padStart(2, "0")}`;
    assert.equal(getScheduledLnrKickoff({ season: "2025-2026", date: "29/03", time }), null, "spring gap must not invent an instant");
    assert.equal(getScheduledLnrKickoff({ season: "2026-2027", date: "25/10", time }), null, "autumn overlap must not choose an offset");
  }
});

test("formal grid: malformed or missing source schedules cannot borrow an observed timer", () => {
  for (const date of [undefined, null, "", " "]) for (const time of [undefined, null, "", " ", "21h00"]) {
    assert.equal(getScheduledLnrKickoff({ season: "2026-2027", date, time }), null);
  }
  for (const date of ["00/10", "32/10", "31/04", "29/02", "22/13", "2/10", "22-10"]) {
    assert.throws(() => getScheduledLnrKickoff({ season: "2026-2027", date, time: "21h00" }));
  }
  for (const time of ["24h00", "21h60", "21:00", "21h0", "-1h00"]) {
    assert.throws(() => getScheduledLnrKickoff({ season: "2026-2027", date: "22/10", time }));
  }
  for (const season of ["2026/2027", "2026-2026", "2026-2028", "", "26-27"]) {
    assert.throws(() => getScheduledLnrKickoff({ season, date: null, time: null }));
  }
  assert.equal(getScheduledLnrKickoff({ season: "2023-2024", date: "29/02", time: "12h30" }), "2024-02-29T11:30:00.000Z");
});

const listing = (competitionSlug: "fr-pro-d2" | "fr-top14", season: string, round: number, id: string): ConfirmedMatchBroadcast => ({
  id, competitionSlug, season, home: "Montauban", away: "Oyonnax", startsAt: "2026-10-22T19:00:00.000Z", country: "FR", providerIds: ["canal-plus-sport"],
  sourceName: "LNR", sourceUrl: `https://${competitionSlug === "fr-top14" ? "top14" : "prod2"}.lnr.fr/feuille-de-match/${season}/j${round}/12068-match`, checkedAt: "2026-10-20T12:00:00Z",
});

test("formal grid: round replacement preserves unrelated editions, competitions and rounds without mutation", () => {
  for (const competitionSlug of ["fr-pro-d2", "fr-top14"] as const) for (const season of ["2025-2026", "2026-2027"]) for (const round of [1, 8, 26, 30]) {
    const original: ConfirmedMatchBroadcast[] = [];
    for (const otherCompetition of ["fr-pro-d2", "fr-top14"] as const) for (const otherSeason of ["2025-2026", "2026-2027"]) for (const otherRound of [1, 8, 26, 30]) {
      original.push(listing(otherCompetition, otherSeason, otherRound, `${otherCompetition}-${otherSeason}-${otherRound}`));
    }
    const before = structuredClone(original);
    const incoming: LnrBroadcastRound = { competitionSlug, season, round, listings: [] };
    const cleared = replaceLnrBroadcastRound(original, incoming);
    assert.equal(cleared.length, original.length - 1);
    for (const retained of cleared) assert.ok(retained.competitionSlug !== competitionSlug || retained.season !== season || !retained.sourceUrl.includes(`/j${round}/`));
    incoming.listings = [listing(competitionSlug, season, round, "new-confirmation")];
    const replaced = replaceLnrBroadcastRound(original, incoming);
    assert.equal(replaced.length, original.length);
    assert.equal(replaced.filter(item => item.id === "new-confirmation").length, 1);
    assert.deepEqual(original, before);
    assert.deepEqual(incoming.listings, [listing(competitionSlug, season, round, "new-confirmation")]);
    assert.deepEqual(replaced.map(item => item.id), replaced.map(item => item.id).sort());
  }
});

test("formal grid: invalid incoming listings reject the whole replacement without mutation", () => {
  const previous = [listing("fr-pro-d2", "2026-2027", 8, "original")];
  const original = structuredClone(previous);
  for (const change of [{ country: "AR" }, { season: "2025-2026" }, { competitionSlug: "fr-top14" }, { startsAt: "invalid" }, { sourceUrl: "https://evil.test/fixture" }, { providerIds: [] }, { id: "" }]) {
    const invalid = { ...previous[0], ...change } as ConfirmedMatchBroadcast;
    const incoming: LnrBroadcastRound = { competitionSlug: "fr-pro-d2", season: "2026-2027", round: 8, listings: [invalid] };
    const before = structuredClone(incoming);
    assert.throws(() => replaceLnrBroadcastRound(previous, incoming));
    assert.deepEqual(previous, original);
    assert.deepEqual(incoming, before);
  }
  assert.throws(() => replaceLnrBroadcastRound(previous, { competitionSlug: "fr-pro-d2", season: "2026-2027", round: 8, listings: [previous[0], previous[0]] }));
});

test("formal grid: no nearby kickoff, other viewing country or opponent acquires broadcast rights", () => {
  const confirmation = listing("fr-pro-d2", "2026-2027", 8, "confirmed");
  const query = { competitionSlug: "fr-pro-d2", home: "Montauban", away: "Oyonnax", startsAt: confirmation.startsAt, country: "FR" };
  assert.ok(getConfirmedMatchBroadcasts(query, [confirmation]));
  for (const seconds of [-86400, -600, -258, -1, 1, 258, 600, 86400]) {
    assert.equal(getConfirmedMatchBroadcasts({ ...query, startsAt: new Date(Date.parse(query.startsAt) + seconds * 1000).toISOString() }, [confirmation]), null);
  }
  for (const country of ["AR", "GB", "IT", "US", "other"]) assert.equal(getConfirmedMatchBroadcasts({ ...query, country }, [confirmation]), null);
  for (const home of ["Montauban reserves", "Brive", "", "Oyonnax"]) assert.equal(getConfirmedMatchBroadcasts({ ...query, home }, [confirmation]), null);
});

test("formal source grid: explicit malformed null evidence never becomes an empty withdrawal", () => {
  const html = fs.readFileSync("tests/fixtures/top14-j7.html", "utf8");
  const encoded = html.match(/:matches='([^']+)'/)![1];
  const matches = JSON.parse(encoded.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&"));
  for (const broadcasters of [undefined, [], null, {}, ""]) for (const is_postponed of [undefined, false, true, null, "false"]) {
    const payload = `<score-slider :matches='${JSON.stringify(matches.map((match: object) => ({ ...match, broadcasters, is_postponed })))}'></score-slider>`;
    const allowed = (broadcasters === undefined || Array.isArray(broadcasters)) && (is_postponed === undefined || typeof is_postponed === "boolean");
    if (allowed) assert.deepEqual(parseLnrBroadcastRound(payload, "2026-10-21T00:00:00Z", "fr-top14").listings, []);
    else assert.throws(() => parseLnrBroadcastRound(payload, "2026-10-21T00:00:00Z", "fr-top14"), /Malformed/);
  }
});
