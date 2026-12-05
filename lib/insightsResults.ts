// Prompt: prompts/insights-results.prompt.md

import { isAgendaDate } from "./dailyAgenda";
import { rugbyDiscipline, type RugbyDiscipline } from "./headToHead";

type NamedRow = { id: number; name: string };
type Competition = NamedRow & { slug: string };
type Edition = NamedRow & { competition_id: number };
type MatchRow = {
  id: number;
  season_id: number;
  match_date: string;
  kickoff_time: string | null;
  status: string;
  home_score: number | null;
  away_score: number | null;
  home_team_id: number | null;
  away_team_id: number | null;
};
export type InsightsSnapshot = {
  generatedAt: string;
  competitions: readonly Competition[];
  seasons: readonly Edition[];
  teams: readonly NamedRow[];
  matches: readonly MatchRow[];
};

type Outcome = "win" | "draw" | "loss";
type RecentMatch = {
  id: number;
  day: string;
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
  outcome: Outcome;
};
type TeamTotals = NamedRow & {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  pointsFor: number;
  pointsAgainst: number;
  recent: RecentMatch[];
};
export type InsightsTeam = TeamTotals & {
  difference: number;
  pointsForAverage: number;
  pointsAgainstAverage: number;
  differenceAverage: number;
};
export type InsightsEdition = NamedRow & {
  matches: number;
  firstDay: string;
  lastDay: string;
  teams: InsightsTeam[];
};
export type InsightsCompetition = {
  slug: string;
  name: string;
  discipline: RugbyDiscipline;
  editions: InsightsEdition[];
};
export type InsightsData = {
  generatedAt: string | null;
  conflictingIds: number;
  competitions: InsightsCompetition[];
};

function validId(id: number | null): id is number {
  return id !== null && Number.isSafeInteger(id) && id > 0;
}
function validScore(score: number | null): score is number {
  return score !== null && Number.isSafeInteger(score) && score >= 0;
}
function byName(a: NamedRow, b: NamedRow) {
  return a.name.localeCompare(b.name, "en") || a.id - b.id;
}
function uniqueRows<T extends NamedRow>(rows: readonly T[]) {
  const matches = new Map<number, T>();
  const ambiguous = new Set<number>();
  for (const row of rows) {
    if (!validId(row.id)) continue;
    if (matches.has(row.id)) ambiguous.add(row.id);
    matches.set(row.id, row);
  }
  for (const id of ambiguous) matches.delete(id);
  for (const [id, row] of matches) if (!row.name?.trim()) matches.delete(id);
  return matches;
}
function normalizedCutoff(value: string) {
  const parts = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/.exec(value);
  if (!parts) return null;
  const expected = parts[1] + "." + (parts[2] ?? "").padEnd(3, "0") + "Z";
  const date = new Date(expected);
  return Number.isFinite(date.getTime()) && date.toISOString() === expected ? expected : null;
}
function normalizedKickoff(time: string | null) {
  return typeof time === "string" && /^\d{2}:\d{2}$/.test(time) ? time + ":00" : time;
}
function signature(row: MatchRow) {
  return [
    row.season_id, row.match_date, normalizedKickoff(row.kickoff_time), row.status,
    row.home_team_id, row.away_team_id, row.home_score === 0 ? 0 : row.home_score, row.away_score === 0 ? 0 : row.away_score,
  ];
}
function countResult(team: TeamTotals, game: Omit<RecentMatch, "outcome">, pointsFor: number, pointsAgainst: number) {
  const outcome = pointsFor > pointsAgainst ? "win" : pointsFor < pointsAgainst ? "loss" : "draw";
  team.played++;
  if (outcome === "win") team.won++;
  if (outcome === "draw") team.drawn++;
  if (outcome === "loss") team.lost++;
  team.pointsFor += pointsFor;
  team.pointsAgainst += pointsAgainst;
  if (team.recent.length < 5) team.recent.push({ ...game, outcome });
}
export function insightsMatchPath(slug: string, id: number) {
  return "/matches/" + slug + "/" + id;
}

export function buildInsights(snapshot: InsightsSnapshot): InsightsData {
  const generatedAt = normalizedCutoff(snapshot.generatedAt);
  if (!generatedAt) return { generatedAt: null, conflictingIds: 0, competitions: [] };
  const cutoffDay = generatedAt.slice(0, 10);
  const teams = uniqueRows(snapshot.teams);
  const editions = uniqueRows(snapshot.seasons);
  const competitions = uniqueRows(snapshot.competitions);
  const slugCounts = new Map<string, number>();
  for (const row of snapshot.competitions) {
    slugCounts.set(row.slug, (slugCounts.get(row.slug) ?? 0) + 1);
  }
  for (const [id, row] of competitions) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) || slugCounts.get(row.slug) !== 1) competitions.delete(id);
  }

  const matchesById = new Map<number, { row: MatchRow; facts: ReturnType<typeof signature> }>();
  const conflicting = new Set<number>();
  for (const row of snapshot.matches) {
    if (!validId(row.id)) continue;
    const facts = signature(row);
    const prior = matchesById.get(row.id);
    if (!prior) matchesById.set(row.id, { row, facts });
    else if (prior.facts.some((value, index) => !Object.is(value, facts[index]))) conflicting.add(row.id);
  }

  const resultsByEdition = new Map<number, { game: Omit<RecentMatch, "outcome">; home: NamedRow; away: NamedRow; kickoff: string }[]>();
  for (const { row } of matchesById.values()) {
    if (conflicting.has(row.id) || row.status !== "FT" || !validScore(row.home_score) || !validScore(row.away_score)) continue;
    if (!validId(row.home_team_id) || !validId(row.away_team_id) || row.home_team_id === row.away_team_id) continue;
    const home = teams.get(row.home_team_id);
    const away = teams.get(row.away_team_id);
    const edition = editions.get(row.season_id);
    if (!home || !away || !edition || !competitions.has(edition.competition_id)) continue;
    const day = row.match_date;
    if (!isAgendaDate(day) || day > cutoffDay) continue;
    const kickoff = normalizedKickoff(row.kickoff_time);
    if (kickoff === null) {
      if (day === cutoffDay) continue;
    } else if (!/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(kickoff) || day + "T" + kickoff + ".000Z" > generatedAt) {
      continue;
    }
    const results = resultsByEdition.get(edition.id) ?? [];
    results.push({
      game: { id: row.id, day, home: home.name, away: away.name, homeScore: row.home_score, awayScore: row.away_score },
      home, away, kickoff: kickoff ?? "",
    });
    resultsByEdition.set(edition.id, results);
  }

  const editionsByCompetition = new Map<number, InsightsEdition[]>();
  for (const [editionId, results] of resultsByEdition) {
    const edition = editions.get(editionId)!;
    const totals = new Map<number, TeamTotals>();
    const forTeam = (team: NamedRow) => {
      let total = totals.get(team.id);
      if (!total) {
        total = { id: team.id, name: team.name, played: 0, won: 0, drawn: 0, lost: 0, pointsFor: 0, pointsAgainst: 0, recent: [] };
        totals.set(team.id, total);
      }
      return total;
    };
    results.sort((a, b) => b.game.day.localeCompare(a.game.day) || b.kickoff.localeCompare(a.kickoff) || b.game.id - a.game.id);
    for (const { game, home, away } of results) {
      countResult(forTeam(home), game, game.homeScore, game.awayScore);
      countResult(forTeam(away), game, game.awayScore, game.homeScore);
    }
    const teamTotals = [...totals.values()].sort(byName);
    if (teamTotals.some(team => !Number.isSafeInteger(team.pointsFor) || !Number.isSafeInteger(team.pointsAgainst))) continue;
    const competitionEditions = editionsByCompetition.get(edition.competition_id) ?? [];
    competitionEditions.push({
      id: edition.id, name: edition.name, matches: results.length,
      firstDay: results.at(-1)!.game.day, lastDay: results[0].game.day,
      teams: teamTotals.map(team => ({
        ...team,
        difference: team.pointsFor - team.pointsAgainst,
        pointsForAverage: team.pointsFor / team.played,
        pointsAgainstAverage: team.pointsAgainst / team.played,
        differenceAverage: (team.pointsFor - team.pointsAgainst) / team.played,
      })),
    });
    editionsByCompetition.set(edition.competition_id, competitionEditions);
  }

  return {
    generatedAt,
    conflictingIds: conflicting.size,
    competitions: [...competitions.values()]
      .filter(row => editionsByCompetition.has(row.id))
      .sort((a, b) => Number(b.slug === "fr-pro-d2") - Number(a.slug === "fr-pro-d2") || a.name.localeCompare(b.name, "en") || a.slug.localeCompare(b.slug, "en"))
      .map(row => ({
        slug: row.slug, name: row.name, discipline: rugbyDiscipline(row.slug),
        editions: editionsByCompetition.get(row.id)!.sort((a, b) => b.lastDay.localeCompare(a.lastDay) || b.id - a.id),
      })),
  };
}
