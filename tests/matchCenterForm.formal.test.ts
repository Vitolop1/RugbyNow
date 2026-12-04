import assert from "node:assert/strict";
import test from "node:test";
import { buildMatchCenterForm } from "../lib/matchCenterForm";
import type { FormCandidate, FormReference } from "../lib/matchCenterForm";

const a = { id: 1, name: "A", slug: "club-a" };
const b = { id: 2, name: "B", slug: "club-b" };
const c = { id: 3, name: "C", slug: "club-c" };
const reference: FormReference = {
  id: 99, competitionSlug: "fr-top14", seasonId: 20, seasonName: "2026/2027",
  discipline: "rugby-union", namespace: "snapshot", matchDate: "2026-10-20",
  kickoffTime: "15:00", homeTeam: a, awayTeam: b,
};
const now = Date.parse("2026-10-20T20:00:00Z");
const row = (id: number, changes: Partial<FormCandidate> = {}): FormCandidate => ({
  ...reference, id, homeTeam: a, awayTeam: c, kickoffTime: "10:00", status: "FT",
  homeScore: 30, awayScore: 20, sourceUrl: "https://example.test/results", ...changes,
});

test("form is scoped to the exact fixture, edition, discipline and team namespace", () => {
  const valid = [
    row(1),
    row(2, { matchDate: "2026-10-19", homeTeam: c, awayTeam: a, homeScore: 0, awayScore: 0, kickoffTime: null }),
  ];
  const invalid = [
    row(99), row(3, { kickoffTime: "15:00:00" }), row(4, { kickoffTime: "16:00" }),
    row(5, { homeTeam: { ...a, id: 8 } }), row(6, { seasonId: 21 }), row(7, { seasonName: "2025/2026" }),
    row(8, { competitionSlug: "fr-pro-d2" }), row(9, { discipline: "rugby-sevens" }),
    row(10, { status: "LIVE" }), row(11, { homeScore: null }), row(12, { namespace: "supabase" }),
    row(13, { homeTeam: { ...a, slug: "another-team" } }), row(14, { awayTeam: null }),
    row(15, { matchDate: "2026-09-31" }), row(16, { kickoffTime: "15:72" }),
    row(17, { kickoffTime: null }), row(18, { homeScore: -1 }), row(19, { homeScore: 1.3 }),
  ];
  const data = buildMatchCenterForm(reference, [...invalid, ...valid], now);
  assert.deepEqual(data.home.map(({ result, opponent, scoreFor, scoreAgainst }) => [result, opponent.id, scoreFor, scoreAgainst]),
    [["W", 3, 30, 20], ["D", 3, 0, 0]]);
  assert.deepEqual(data.away, []);
  assert.equal(data.home[0].seasonName, "2026/2027");
  assert.equal(data.home[0].sourceUrl, "https://example.test/results");
  assert.equal(data.home[1].startsAt, null);
  assert.deepEqual(buildMatchCenterForm({ ...reference, kickoffTime: null }, valid, now).home.map(game => game.id), [2]);
  assert.deepEqual(buildMatchCenterForm(reference, valid, Date.parse("2026-10-20T10:00:00Z")).home.map(game => game.id), [2]);
  assert.deepEqual(buildMatchCenterForm({ ...reference, matchDate: "2026-09-31" }, valid, now), { home: [], away: [] });
  assert.deepEqual(buildMatchCenterForm({ ...reference, seasonName: "dry-run-2026" }, valid, now), { home: [], away: [] });
  assert.equal(buildMatchCenterForm({ ...reference, homeTeam: null, awayTeam: a }, valid, now).away.length, 2);
  assert.equal(buildMatchCenterForm(reference, [row(22, { sourceUrl: "javascript:alert(0)" })], now).home[0].sourceUrl, null);
});

test("240 finite worlds enforce cutoff, ordering, deduplication and five-per-team cap", () => {
  let worlds = 0;
  for (const min of [4, 8, 12, 16, 20]) for (const referenceMin of [5, 10, 15, 20]) {
    for (const missing of [0, 1, 2]) for (const flip of [false, true]) for (const split of [false, true]) {
      worlds++;
      const ref = { ...reference, kickoffTime: `10:${String(referenceMin).padStart(2, "0")}` };
      const clock = Date.parse(`2026-10-20T10:${String(min).padStart(2, "0")}:00Z`);
      const input: FormCandidate[] = [];
      const expected = { home: [] as number[], away: [] as number[] };
      for (let i = 0; i < 18; i++) {
        const unit = String(i).padStart(2, "0");
        const side = split && i % 2 ? "away" : "home";
        const team = side === "home" ? a : b;
        const others = flip ? [c, team] : [team, c];
        const kickoffTime = `10:${unit}`;
        const id = 100 + i;
        const status = missing === i % 3 ? "NS" : "FT";
        const fields = { homeTeam: others[0], awayTeam: others[1], kickoffTime, status };
        input.push(row(id, fields), row(id, fields));
        input.push(row(1000 + i, { ...fields, homeTeam: others[1], awayTeam: others[0],
          homeScore: 20, awayScore: 30, kickoffTime: `${kickoffTime}:00` }));
        if (i < Math.min(min, referenceMin) && status === "FT") expected[side].unshift(1000 + i);
      }
      const first = buildMatchCenterForm(ref, input, clock);
      assert.deepEqual(first, buildMatchCenterForm(ref, input.slice().reverse(), clock));
      for (const side of ["home", "away"] as const) {
        assert.deepEqual(first[side].map(game => game.id), expected[side].slice(0, 5));
        assert.ok(first[side].every(game => game.result === (flip ? "L" : "W")));
      }
    }
  }
  assert.equal(worlds, 240);
});
