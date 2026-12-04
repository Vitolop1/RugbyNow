import assert from "node:assert/strict";
import test from "node:test";
import { buildInsights, insightsMatchPath, type InsightsSnapshot } from "../lib/insightsResults";

type Row = InsightsSnapshot["matches"][number];
const cutoff = "2026-06-01T12:00:00.000Z";
const home = { id: 1, name: "Alpha" };
const away = { id: 2, name: "Bravo" };
const third = { id: 3, name: "Charlie" };
const firstEdition = 11;
const nextEdition = 12;
const sevensEdition = 13;

function match(id: number, changes: Partial<Row> = {}): Row {
  return {
    id, season_id: firstEdition, match_date: "2026-05-30", kickoff_time: "14:00",
    home_team_id: home.id, away_team_id: away.id, status: "FT", home_score: 17, away_score: 12,
    ...changes,
  };
}
function snapshot(matches: readonly Row[]): InsightsSnapshot {
  return {
    generatedAt: cutoff,
    competitions: [{ id: 101, slug: "fr-pro-d2", name: "Pro D2" }, { id: 102, slug: "svns-usa", name: "SVNS USA" }],
    seasons: [
      { id: firstEdition, name: "2025/2026", competition_id: 101 },
      { id: nextEdition, name: "2026/2027", competition_id: 101 },
      { id: sevensEdition, name: "2025/2026", competition_id: 102 },
    ],
    teams: [home, away, third],
    matches,
  };
}

test("scope is the exact edition and catalogue discipline even when teams or labels repeat", () => {
  const results = buildInsights(snapshot([
    match(21),
    match(22, { season_id: nextEdition, match_date: "2026-05-31", home_score: 42 }),
    match(23, { season_id: sevensEdition, home_score: 27 }),
    match(24, { season_id: 99 }),
  ]));
  assert.deepEqual(results.competitions.map(c => [c.slug, c.discipline]), [["fr-pro-d2", "rugby-union"], ["svns-usa", "rugby-sevens"]]);
  const [proD2, sevens] = results.competitions;
  assert.deepEqual(proD2.editions.map(e => [e.id, e.matches, e.teams[0].pointsFor]), [[nextEdition, 1, 42], [firstEdition, 1, 17]]);
  assert.equal(sevens.editions[0].teams[0].pointsFor, 27);
  assert.equal(insightsMatchPath(sevens.slug, sevens.editions[0].teams[0].recent[0].id), "/matches/svns-usa/23");
});

test("all invalid facts are excluded and source rows remain unchanged", () => {
  const invalid: Partial<Row>[] = [
    { id: 0 }, { id: -1 }, { id: 2.5 }, { id: Number.MAX_SAFE_INTEGER + 1 },
    { season_id: 99 }, { home_team_id: null }, { away_team_id: 99 }, { away_team_id: home.id },
    { status: "NS" }, { status: "LIVE" }, { status: "CANC" }, { status: "ft" },
    { home_score: null }, { away_score: null }, { away_score: -1 }, { home_score: 12.5 },
    { home_score: NaN }, { home_score: Number.MAX_SAFE_INTEGER + 1 },
    { match_date: "2026-04-31" }, { match_date: "2026-02-29" }, { match_date: "2026-06-02" },
    { match_date: "2026-06-01", kickoff_time: "12:00:01" }, { match_date: "2026-06-01", kickoff_time: null },
    { match_date: "2026-6-1" }, { kickoff_time: "24:00" }, { kickoff_time: "" }, { kickoff_time: "09:61:00" },
  ];
  const matches = Object.freeze([
    Object.freeze(match(800, { home_score: 0, away_score: 0 })),
    ...invalid.map((change, index) => Object.freeze(match(index + 1, change))),
  ]);
  const data = Object.freeze(snapshot(matches));
  assert.deepEqual(buildInsights(data).competitions[0].editions[0].teams.map(team => [team.id, team.played, team.drawn, team.pointsFor, team.recent[0].id]),
    [[1, 1, 1, 0, 800], [2, 1, 1, 0, 800]]);
  for (const generatedAt of ["2026-06-01", "2026-06-01T12:00:00", "2026-02-29T12:00:00Z", "2026-06-01T24:00:00Z", "2026-06-01T12:00:00+00:00"]) {
    assert.deepEqual(buildInsights({ ...data, generatedAt }), { generatedAt: null, conflictingIds: 0, competitions: [] });
  }
  assert.deepEqual(buildInsights({ ...data, teams: [home, away, away] }).competitions, []);
  assert.deepEqual(buildInsights({ ...data, seasons: [...data.seasons, data.seasons[0]] }).competitions, []);
  assert.deepEqual(buildInsights({ ...data, competitions: [...data.competitions, { ...data.competitions[0], id: 999 }] }).competitions, []);
  assert.deepEqual(buildInsights({ ...data, competitions: [{ ...data.competitions[0], slug: "../invalid" }] }).competitions, []);
  assert.deepEqual(buildInsights(snapshot([match(1, { home_score: Number.MAX_SAFE_INTEGER }), match(2)])).competitions, []);
});

test("same match ID conflicts fail closed across editions and before FT eligibility", () => {
  const equivalent = [match(1), match(1, { kickoff_time: "14:00:00" })];
  const conflicts: Partial<Row>[] = [
    { home_score: 19 }, { away_score: null }, { status: "NS" }, { season_id: nextEdition },
    { match_date: "2026-05-31" }, { kickoff_time: "13:00" }, { away_team_id: third.id }, { home_team_id: third.id },
  ];
  for (const change of conflicts) {
    const rows = [...equivalent, match(2), match(2, change)];
    const data = buildInsights(snapshot(rows));
    assert.deepEqual(data, buildInsights(snapshot(rows.toReversed())));
    assert.equal(data.conflictingIds, 1);
    assert.equal(data.competitions[0].editions[0].matches, 1);
    assert.deepEqual(data.competitions[0].editions[0].teams[0].recent.map(row => row.id), [1]);
  }
});

test("recent results admit exact cutoff, sort kickoff ties deterministically, and stop at five", () => {
  const rows = [
    match(1, { match_date: "2026-06-01", kickoff_time: "12:00" }),
    match(2, { match_date: "2026-06-01", kickoff_time: "11:00" }),
    match(3, { match_date: "2026-06-01", kickoff_time: "11:00:00" }),
    match(4, { kickoff_time: null }),
    match(5, { kickoff_time: "12:00" }),
    match(6, { match_date: "2026-05-29" }),
    match(7, { match_date: "2026-06-01", kickoff_time: "12:00:01" }),
    match(8, { match_date: "2026-06-01", kickoff_time: null }),
  ];
  const edition = buildInsights(snapshot(rows)).competitions[0].editions[0];
  assert.equal(edition.matches, 6);
  assert.deepEqual([edition.firstDay, edition.lastDay], ["2026-05-29", "2026-06-01"]);
  assert.deepEqual(edition.teams[0].recent.map(row => row.id), [1, 3, 2, 5, 4]);
});

test("finite score grid conserves teams, outcomes, points and per-match denominators", () => {
  for (const alpha of [0, 1, 3, 10, 27, 60]) {
    for (const bravo of [0, 1, 3, 12, 27, 60]) {
      for (const repeats of [1, 2, 3, 4, 5, 7]) {
        const rows = Array.from({ length: repeats }, (_, index) => match(index + 1, { home_score: alpha, away_score: bravo }));
        rows.push(match(100, { home_team_id: third.id, away_team_id: home.id, home_score: 3, away_score: 2 }));
        const edition = buildInsights(snapshot(rows)).competitions[0].editions[0];
        const [a, b, c] = edition.teams;
        assert.equal(edition.matches, repeats + 1);
        assert.equal(a.played + b.played + c.played, 2 * edition.matches);
        assert.equal(a.pointsFor + b.pointsFor + c.pointsFor, a.pointsAgainst + b.pointsAgainst + c.pointsAgainst);
        assert.equal(a.won + b.won + c.won, a.lost + b.lost + c.lost);
        assert.equal(a.drawn + b.drawn + c.drawn, alpha === bravo ? 2 * repeats : 0);
        assert.equal(a.pointsFor, alpha * repeats + 2);
        assert.equal(a.pointsAgainst, bravo * repeats + 3);
        assert.equal(a.difference, (alpha - bravo) * repeats - 1);
        assert.equal(a.pointsForAverage, (alpha * repeats + 2) / (repeats + 1));
        assert.equal(a.pointsAgainstAverage, (bravo * repeats + 3) / (repeats + 1));
        assert.equal(a.differenceAverage, ((alpha - bravo) * repeats - 1) / (repeats + 1));
        assert.equal(b.pointsForAverage, bravo);
        assert.equal(b.played, repeats);
        assert.equal(a.recent.length, Math.min(5, repeats + 1));
      }
    }
  }
});

test("signed zero is the same recorded score when deduplicating a match", () => {
  const records = [match(1, {home_score:0, away_score:0}), match(1, {home_score:-0, away_score:-0})];
  const result = buildInsights(snapshot(records));
  assert.equal(result.conflictingIds, 0);
  assert.equal(result.competitions[0].editions[0].matches, 1);
  assert.deepEqual(result.competitions[0].editions[0].teams.map(t=>[t.played,t.drawn,t.pointsFor]), [[1,1,0],[1,1,0]]);
});
