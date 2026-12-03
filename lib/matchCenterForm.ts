// Prompt: prompts/match-center.prompt.md

import { rugbyDiscipline } from "./headToHead";
import type { RugbyDiscipline } from "./headToHead";

export type FormTeam = { id: number; name: string; slug: string | null };
export type FormEdition = {
  competitionSlug: string;
  seasonId: number;
  seasonName: string;
  discipline: RugbyDiscipline;
};
export type FormReference = FormEdition & {
  id: number;
  matchDate: string;
  kickoffTime: string | null;
  homeTeam: FormTeam | null;
  awayTeam: FormTeam | null;
  namespace: "snapshot" | "supabase";
};
export type FormCandidate = FormReference & {
  status: string;
  homeScore: number | null;
  awayScore: number | null;
  sourceUrl: string | null;
};
export type FormGame = {
  id: number;
  opponent: FormTeam;
  matchDate: string;
  startsAt: string | null;
  scoreFor: number;
  scoreAgainst: number;
  result: "W" | "D" | "L";
  competitionSlug: string;
  seasonName: string;
  source: FormCandidate["namespace"];
  sourceUrl: string | null;
};
export type MatchCenterFormData = { home: FormGame[]; away: FormGame[] };

const validId = (id: number) => Number.isSafeInteger(id) && id !== 0;
const validTeam = (team: FormTeam | null): team is FormTeam => team !== null && validId(team.id) && !!team.name.trim();
const validScore = (value: number | null): value is number => value !== null && Number.isSafeInteger(value) && value >= 0;
const sameTeam = (a: FormTeam | null, b: FormTeam) => validTeam(a) && a.id === b.id && (!a.slug || !b.slug || a.slug === b.slug);

function matchDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NaN;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day ? date.getTime() : NaN;
}

function kickoff(day: string, time: string) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)) return NaN;
  return Date.parse(`${day}T${time.length === 5 ? `${time}:00` : time}Z`);
}

function safeSource(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? value : null;
  } catch {
    return null;
  }
}

export function buildMatchCenterForm(reference: FormReference, candidates: readonly FormCandidate[], now: number): MatchCenterFormData {
  const data: MatchCenterFormData = { home: [], away: [] };
  const referenceDay = matchDay(reference.matchDate);
  const referenceStart = reference.kickoffTime === null ? referenceDay : kickoff(reference.matchDate, reference.kickoffTime);
  if (!validId(reference.id) || !Number.isFinite(now) || !Number.isFinite(referenceDay) || !Number.isFinite(referenceStart)
    || !Number.isSafeInteger(reference.seasonId) || reference.seasonId <= 0
    || !/^\d{4}(?:[-/](?:\d{2}|\d{4}))?$/.test(reference.seasonName)
    || !reference.competitionSlug || reference.discipline !== rugbyDiscipline(reference.competitionSlug)
    || (reference.homeTeam && reference.homeTeam.id === reference.awayTeam?.id)) return data;

  const cutoff = Math.min(referenceStart, now);
  const cutoffDay = Math.floor(cutoff / 86400000) * 86400000;
  const available = candidates.flatMap(row => {
    const { homeTeam, awayTeam, homeScore, awayScore } = row;
    if (row.namespace !== reference.namespace || row.competitionSlug !== reference.competitionSlug
      || row.discipline !== reference.discipline || row.seasonId !== reference.seasonId || row.seasonName !== reference.seasonName
      || !validId(row.id) || row.id === reference.id || row.status !== "FT"
      || !validTeam(homeTeam) || !validTeam(awayTeam) || homeTeam.id === awayTeam.id
      || !validScore(homeScore) || !validScore(awayScore)) return [];
    if (![reference.homeTeam, reference.awayTeam].some(team => sameTeam(team, homeTeam) || sameTeam(team, awayTeam))) return [];

    const day = matchDay(row.matchDate);
    const starts = row.kickoffTime === null ? null : kickoff(row.matchDate, row.kickoffTime);
    if (!Number.isFinite(day) || (starts === null ? day >= cutoffDay : !Number.isFinite(starts) || starts >= cutoff)) return [];
    return [{ row, homeTeam, awayTeam, homeScore, awayScore, day, starts,
      fixture: JSON.stringify([day, starts, Math.min(homeTeam.id, awayTeam.id), Math.max(homeTeam.id, awayTeam.id)]) }];
  });
  available.sort((a, b) => b.day - a.day || (b.starts ?? b.day - 1) - (a.starts ?? a.day - 1) || b.row.id - a.row.id
    || a.homeTeam.id - b.homeTeam.id || a.awayTeam.id - b.awayTeam.id || a.homeScore - b.homeScore || a.awayScore - b.awayScore
    || JSON.stringify([a.homeTeam, a.awayTeam, a.row.sourceUrl]).localeCompare(JSON.stringify([b.homeTeam, b.awayTeam, b.row.sourceUrl])));

  const ids = new Set<number>();
  const fixtures = new Set<string>();
  for (const { row, homeTeam, awayTeam, homeScore, awayScore, starts, fixture } of available) {
    if (ids.has(row.id) || fixtures.has(fixture)) continue;
    ids.add(row.id);
    fixtures.add(fixture);
    for (const side of ["home", "away"] as const) {
      if (data[side].length === 5) continue;
      const team = side === "home" ? reference.homeTeam : reference.awayTeam;
      const isHome = sameTeam(team, homeTeam);
      if (!isHome && !sameTeam(team, awayTeam)) continue;
      const scoreFor = isHome ? homeScore : awayScore;
      const scoreAgainst = isHome ? awayScore : homeScore;
      data[side].push({
        id: row.id, opponent: isHome ? awayTeam : homeTeam, matchDate: row.matchDate,
        startsAt: starts === null ? null : new Date(starts).toISOString(), scoreFor, scoreAgainst,
        result: scoreFor === scoreAgainst ? "D" : scoreFor > scoreAgainst ? "W" : "L",
        competitionSlug: row.competitionSlug, seasonName: row.seasonName, source: row.namespace, sourceUrl: safeSource(row.sourceUrl),
      });
    }
    if (data.home.length === 5 && data.away.length === 5) break;
  }
  return data;
}

type FormFixtureRow = {
  id: number;
  match_date: string;
  kickoff_time: string | null;
  home_team: FormTeam | null;
  away_team: FormTeam | null;
};
type FormResultRow = FormFixtureRow & {
  season_id: number;
  status: string;
  home_score: number | null;
  away_score: number | null;
  source_url?: string | null;
};
type FormScope = FormEdition & Pick<FormReference, "namespace">;

export function buildFormFromSeasonRows(scope: FormScope, fixture: FormFixtureRow, rows: readonly FormResultRow[], now: number) {
  const adapt = (row: FormFixtureRow): FormReference => ({
    ...scope, id: row.id, matchDate: row.match_date, kickoffTime: row.kickoff_time,
    homeTeam: row.home_team, awayTeam: row.away_team,
  });
  return buildMatchCenterForm(adapt(fixture), rows.filter(row => row.season_id === scope.seasonId).map(row => ({
    ...adapt(row), status: row.status, homeScore: row.home_score, awayScore: row.away_score, sourceUrl: row.source_url ?? null,
  })), now);
}
