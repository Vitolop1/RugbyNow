import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getConfirmedMatchBroadcasts, getMatchTelevision, type ConfirmedMatchBroadcast } from "../lib/matchBroadcasts";
import { parseLnrBroadcastRound, parseLnrProD2Broadcasts } from "../lib/lnrBroadcasts";
import { replaceLnrBroadcastRound } from "../lib/lnrBroadcastIntegrity";
import { getBroadcastLogo } from "../lib/broadcasts";
import { getMatchCenterBroadcasts } from "../lib/internationalBroadcasts";

const first: ConfirmedMatchBroadcast = { id: "lnr-12068-fr", competitionSlug: "fr-pro-d2", season: "2026-2027",
  home: "Montauban", away: "Oyonnax", startsAt: "2026-10-22T19:00:00.000Z", country: "FR",
  providerIds: ["canal-plus-sport"], sourceName: "Ligue Nationale de Rugby",
  sourceUrl: "https://prod2.lnr.fr/feuille-de-match/2026-2027/j8/12068-montauban-oyonnax", checkedAt: "2026-10-20T12:00:00.000Z" };

test("TV confirmation requires the exact fixture, kickoff and viewing country", () => {
  const query = { competitionSlug: "fr-pro-d2", home: "US Montauban", away: "Oyonnax Rugby", startsAt: "2026-10-22T21:00:00+02:00", country: "FR" };
  assert.equal(getConfirmedMatchBroadcasts(query, [first])?.providers[0].name, "CANAL+ SPORT");
  assert.equal(getConfirmedMatchBroadcasts({ ...query, country: "AR" }, [first]), null);
  assert.equal(getConfirmedMatchBroadcasts({ ...query, startsAt: "2026-10-23T19:00:00Z" }, [first]), null);
  assert.equal(getConfirmedMatchBroadcasts({ ...query, home: "Oyonnax", away: "Montauban" }, [first]), null);
  assert.equal(getConfirmedMatchBroadcasts({ ...query, competitionSlug: "fr-top14" }, [first]), null);
  assert.equal(getConfirmedMatchBroadcasts({ ...query, home: "Montauban reserves" }, [first]), null);
  assert.equal(getConfirmedMatchBroadcasts({ ...query, startsAt: undefined }, [first]), null);
});

const teams = [["US Montauban", "Oyonnax Rugby"], ["RC Narbonnais", "CA Brive"], ["SU Agen", "Nissa Rugby"],
  ["Soyaux-Angoulême XV", "US Dax"], ["Stade Aurillacois", "USON Nevers"], ["Valence Romans", "Colomiers Rugby"],
  ["Provence Rugby", "AS Béziers Hérault"], ["FC Grenoble Rugby", "Biarritz Olympique PB"]];
const round = teams.map(([home, away], i) => ({ id: 12068 + i, hosting_club: { name: home }, visiting_club: { name: away },
  date: "22/10", time: "21h00",
  broadcasters: [{ name: "Canal + Sport" }], link: `https://prod2.lnr.fr/feuille-de-match/2026-2027/j8/${12068 + i}-match`,
  timer: { firstPeriodStartDate: "2026-10-22T21:00:00+02:00" }, is_postponed: false }));
const html = (data: unknown) => `<score-slider :matches='${JSON.stringify(data)}'></score-slider>`;

test("LNR TV parser keeps source edition and timezone and rejects incomplete or mixed rounds", () => {
  const parsed = parseLnrProD2Broadcasts(html(round), first.checkedAt);
  assert.equal(parsed.length, 8);
  assert.equal(parsed[0].startsAt, first.startsAt);
  assert.equal(parsed[0].season, "2026-2027");
  assert.equal(parsed[0].country, "FR");
  assert.throws(() => parseLnrProD2Broadcasts(html(round.slice(0, 7)), first.checkedAt));
  assert.throws(() => parseLnrProD2Broadcasts(html([{ ...round[0], link: round[0].link.replace("2026-2027", "2025-2026") }, ...round.slice(1)]), first.checkedAt));
  assert.throws(() => parseLnrProD2Broadcasts(html([{ ...round[0], link: round[0].link.replace("j8", "j9") }, ...round.slice(1)]), first.checkedAt));
  assert.throws(() => parseLnrProD2Broadcasts(html([{ ...round[0], broadcasters: [{ name: "Rugbyrama" }] }, ...round.slice(1)]), first.checkedAt));
  assert.equal(parseLnrProD2Broadcasts(html([{ ...round[0], timer: { firstPeriodStartDate: "2026-10-22T21:00:00" } }, ...round.slice(1)]), first.checkedAt)[0].startsAt, first.startsAt);
  assert.throws(() => parseLnrProD2Broadcasts(html([{ ...round[0], time: "25h00" }, ...round.slice(1)]), first.checkedAt));
  assert.equal(parseLnrProD2Broadcasts(html([{ ...round[0], is_postponed: true }, ...round.slice(1)]), first.checkedAt).length, 7);
});

test("only known broadcaster IDs resolve to local logos", () => {
  assert.equal(getBroadcastLogo("canal-plus-sport"), "/broadcast-logos/canal-plus-sport.png");
  assert.equal(getBroadcastLogo("disney-plus"), "/broadcast-logos/disney-plus.png");
  assert.equal(getBroadcastLogo("rugbyrama"), undefined);
});

test("the Argentina image guide is tied to exact teams and kickoff and never rolls into another week", () => {
  const query = { competitionSlug: "ar-urba-top14", home: "SIC", away: "Buenos Aires", startsAt: "2026-10-17T18:30:00Z", country: "AR" };
  const guide = getMatchTelevision(query);
  assert.equal(guide?.providers[0].id, "disney-plus");
  assert.equal(guide?.pending, false);
  assert.equal(guide?.sourceName, "Norte Rugby · Horacio Cortez");
  assert.equal(guide?.checkedAt, "2026-10-15");
  assert.equal(getMatchTelevision({ ...query, startsAt: "2026-10-24T18:30:00Z" }), null);
  assert.equal(getMatchTelevision({ ...query, country: "FR" }), null);
  assert.equal(getMatchTelevision({ ...query, startsAt: "2026-10-17T19:30:00Z" }), null);
});

test("official TV uses the published schedule rather than the actual first-period start", () => {
  // LNR's slider publishes date/time separately from a timer which can move
  // after kickoff. Keep the scheduled fixture identity exact, not approximate.
  const sourceRound = round.map(match => ({ ...match, date: "22/10", time: "21h00",
    timer: { firstPeriodStartDate: "2026-10-22T21:04:18+02:00" } }));
  const parsed = parseLnrProD2Broadcasts(html(sourceRound), first.checkedAt);
  assert.equal(parsed[0].startsAt, "2026-10-22T19:00:00.000Z", "TV must retain the published scheduled kickoff");
  const query = { competitionSlug: "fr-pro-d2", home: "Montauban", away: "Oyonnax",
    startsAt: "2026-10-22T19:00:00Z", country: "FR" };
  assert.equal(getConfirmedMatchBroadcasts(query, parsed)?.providers[0].name, "CANAL+ SPORT");
});

test("a complete official round with all channels withdrawn is valid empty evidence", () => {
  const sourceRound = round.map(match => ({ ...match, date: "22/10", time: "21h00", broadcasters: [] }));
  assert.deepEqual(parseLnrProD2Broadcasts(html(sourceRound), first.checkedAt), []);
});

test("a full match count with a repeated club cannot replace a complete official round", () => {
  const repeated = round.map((match, index) => index === 1
    ? { ...match, hosting_club: round[0].hosting_club } : match);
  assert.throws(() => parseLnrProD2Broadcasts(html(repeated), first.checkedAt), /club|team/i);
});

test("a valid empty round removes only its own confirmations and never mutates inputs", () => {
  const otherRound = { ...first, id: "other-round", sourceUrl: first.sourceUrl.replace("/j8/", "/j9/") };
  const otherEdition = { ...first, id: "other-edition", season: "2025-2026", sourceUrl: first.sourceUrl.replace("2026-2027", "2025-2026") };
  const otherCompetition = { ...first, id: "other-competition", competitionSlug: "fr-top14", sourceUrl: first.sourceUrl.replace("prod2.lnr.fr", "top14.lnr.fr") };
  const otherCountry = { ...first, id: "other-country", country: "AR" };
  const previous = [first, otherRound, otherEdition, otherCompetition, otherCountry];
  const before = structuredClone(previous);
  const parsed = parseLnrBroadcastRound(html(round.map(match => ({ ...match, broadcasters: [] }))), first.checkedAt);
  assert.equal(parsed.round, 8);
  assert.equal(parsed.season, "2026-2027");
  assert.deepEqual(replaceLnrBroadcastRound(previous, parsed).map(item => item.id), ["other-competition", "other-country", "other-edition", "other-round"]);
  assert.deepEqual(previous, before);
  assert.deepEqual(parsed.listings, []);
});

test("an unpublished schedule stays unconfirmed even when its timer contains an instant", () => {
  const unpublished = round.map(match => ({ ...match, time: "" }));
  assert.deepEqual(parseLnrProD2Broadcasts(html(unpublished), first.checkedAt), []);
});

test("malformed withdrawal evidence is rejected rather than clearing confirmed channels", () => {
  for (const change of [{ broadcasters: {} }, { broadcasters: "" }, { broadcasters: null }, { is_postponed: "false" }, { is_postponed: null }]) {
    assert.throws(() => parseLnrBroadcastRound(html(round.map(match => ({ ...match, ...change }))), first.checkedAt));
  }
});

test("real broadcast refresh CLI preserves invalid rounds and applies a valid withdrawal in an isolated directory", () => {
  const directory = fs.mkdtempSync(join(tmpdir(), "rugbynow-tv-"));
  const target = join(directory, "data", "match-broadcasts.json");
  const fixture = join(directory, "round.html");
  const script = resolve("scripts/update-match-broadcasts.ts");
  const loader = pathToFileURL(resolve("node_modules/tsx/dist/loader.mjs")).href;
  fs.mkdirSync(dirname(target));
  const otherRound = { ...first, id: "other-round", sourceUrl: first.sourceUrl.replace("/j8/", "/j9/") };
  const original = JSON.stringify({ updatedAt: first.checkedAt, listings: [first, otherRound] });
  fs.writeFileSync(target, original);
  const run = (payload: unknown) => {
    fs.writeFileSync(fixture, html(payload));
    return spawnSync(process.execPath, ["--import", loader, script, `--file=${fixture}`], { cwd: directory, encoding: "utf8" });
  };
  try {
    const unavailable = spawnSync(process.execPath, ["--import", loader, script, `--file=${join(directory, "missing.html")}`], { cwd: directory, encoding: "utf8" });
    assert.equal(unavailable.status, 1, unavailable.stderr);
    assert.equal(fs.readFileSync(target, "utf8"), original);
    const invalid = [round.slice(0, 7), round.map((match, index) => index === 1 ? { ...match, hosting_club: round[0].hosting_club } : match),
      ...[{ broadcasters: {} }, { broadcasters: null }, { broadcasters: [], is_postponed: null }].map(change => round.map(match => ({ ...match, ...change })))];
    for (const payload of invalid) {
      const result = run(payload);
      assert.equal(result.status, 1, result.stderr);
      assert.equal(fs.readFileSync(target, "utf8"), original, "rejected source must preserve the exact file bytes");
      assert.equal(fs.existsSync(`${target}.tmp`), false);
    }
    const withdrawn = run(round.map(match => ({ ...match, broadcasters: [] })));
    assert.equal(withdrawn.status, 0, withdrawn.stderr);
    const saved = JSON.parse(fs.readFileSync(target, "utf8"));
    assert.deepEqual(saved.listings, [otherRound]);
    assert.equal(fs.existsSync(`${target}.tmp`), false);
  } finally {
    if (dirname(resolve(directory)) !== resolve(tmpdir()) || !basename(directory).startsWith("rugbynow-tv-")) throw Error("Unexpected temporary directory");
    fs.rmSync(directory, { recursive: true });
  }
});

test("Match Center's edition-bound broadcast index keeps exact LNR and Norte Rugby sources", () => {
  const sic = { competitionSlug: "ar-urba-top14", season: "2026", home: "SIC", away: "Buenos Aires", startsAt: "2026-10-17T18:30:00Z" };
  assert.deepEqual(getMatchCenterBroadcasts(sic).map(signal => [signal.name, signal.countries, signal.evidence[0].sourceName]),
    [["Disney+", ["AR"], "Norte Rugby · Horacio Cortez"]]);
  assert.deepEqual(getMatchCenterBroadcasts({ ...sic, competitionSlug: "fr-top14" }), []);
  assert.deepEqual(getMatchCenterBroadcasts({ ...sic, season: "2025" }), []);
  assert.deepEqual(getMatchCenterBroadcasts({ ...sic, startsAt: null }), []);
  const montauban = { calendarSourceUrl: first.sourceUrl, competitionSlug: "fr-pro-d2", season: "2026/2027", home: "Montauban", away: "Oyonnax", startsAt: "2026-10-22T19:00:00Z" };
  const signals = getMatchCenterBroadcasts(montauban);
  assert.ok(signals.length);
  assert.deepEqual(getMatchCenterBroadcasts({ ...montauban, startsAt: "2026-10-23T00:00:00+05:00" }), signals);
  assert.deepEqual(getMatchCenterBroadcasts({ ...montauban, startsAt: "2026-10-22T00:00:00+02:00" }), []);
  assert.ok(signals.every(signal => signal.evidence.every(evidence =>
    evidence.country === "FR" && evidence.sourceUrl?.includes("12068-montauban-oyonnax"))));
  assert.deepEqual(getMatchCenterBroadcasts({ ...montauban, season: "2025/2026" }), []);
  assert.deepEqual(getMatchCenterBroadcasts({ ...montauban, calendarSourceUrl: undefined }), []);
  assert.deepEqual(getMatchCenterBroadcasts({ ...montauban, startsAt: "2026-10-23T19:00:00Z" }), []);
  assert.deepEqual(getMatchCenterBroadcasts({ ...montauban, away: "Brive" }), []);
});
