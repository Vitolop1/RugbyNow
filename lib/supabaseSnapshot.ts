import { buildFormFromSeasonRows } from "./matchCenterForm";
import { rugbyDiscipline } from "./headToHead";
import {getUrbaCalendarData,isUrbaRegularDate} from "./urbaCalendarData";
import {getLnrCalendarData} from "./proD2CalendarData";
import {worldCup2027Matches,WORLD_CUP_2027_META} from "./worldCup2027";
import fs from "node:fs";
import {usableCachedStandings} from "./sourceStandings";
import path from "node:path";
import { attachKnockoutPhaseMeta, deriveLeagueRoundData, pickAutoRound } from "@/lib/leagueRounds";
import { dedupeLogicalMatches } from "@/lib/matchIntegrity";
import bundledSnapshotJson from "@/data/supabase-snapshot.json";

type SnapshotCompetition = {
  id: number;
  name: string;
  slug: string;
  region: string | null;
  country_code?: string | null;
  category?: string | null;
  group_name?: string | null;
  sort_order?: number | null;
  is_featured?: boolean | null;
};

type SnapshotSeason = {
  id: number;
  name: string;
  competition_id: number;
};

type SnapshotTeam = {
  id: number;
  name: string;
  slug: string | null;
};

type SnapshotMatch = {
  id: number;
  season_id: number;
  match_date: string;
  kickoff_time: string | null;
  status: "NS" | "LIVE" | "HT" | "FT" | "CANC";
  minute: number | null;
  updated_at?: string | null;
  source_url?: string | null;
  home_score: number | null;
  away_score: number | null;
  round: number | null;
  venue: string | null;
  home_team_id: number | null;
  away_team_id: number | null;
};

type SnapshotStandingCache = {
  season_id: number;
  team_id: number;
  position: number | null;
  played: number | null;
  won: number | null;
  drawn: number | null;
  lost: number | null;
  points_for: number | null;
  points_against: number | null;
  points: number | null;
  source?: string | null;
  updated_at?: string | null;
};

type SnapshotPayload = {
  generatedAt: string;
  competitions: SnapshotCompetition[];
  seasons: SnapshotSeason[];
  teams: SnapshotTeam[];
  matches: SnapshotMatch[];
  standings_cache: SnapshotStandingCache[];
};

type HomeMatchRow = {
  id: number;
  match_date: string;
  kickoff_time: string | null;
  status: "NS" | "LIVE" | "HT" | "FT" | "CANC";
  minute: number | null;
  home_score: number | null;
  away_score: number | null;
  home_team: { id: number; name: string; slug: string | null } | null;
  away_team: { id: number; name: string; slug: string | null } | null;
  season: {
    competition: {
      name: string;
      slug: string;
      region: string | null;
    } | null;
  } | null;
};

type LeagueMatchRow = {
  calendarSourceUrl?: string;
  id: number;
  match_date: string;
  kickoff_time: string | null;
  status: "NS" | "LIVE" | "HT" | "FT" | "CANC";
  minute: number | null;
  updated_at?: string | null;
  source_url?: string | null;
  home_score: number | null;
  away_score: number | null;
  round: number | null;
  venue: string | null;
  home_team: { id: number; name: string; slug: string | null } | null;
  away_team: { id: number; name: string; slug: string | null } | null;
};

type LeagueStandingRow = {
  teamId: number;
  team: string;
  teamSlug?: string | null;
  pj: number;
  w: number;
  d: number;
  l: number;
  pf: number;
  pa: number;
  pts: number;
  position?: number;
  badge?: "champions" | "europe" | "relegation" | null;
  form?: Array<"W" | "D" | "L">;
};

function dedupeLeagueMatches(rows: SnapshotMatch[]) {
  return dedupeLogicalMatches(rows, (row) => ({
    id: row.id,
    matchDate: row.match_date,
    kickoffTime: row.kickoff_time,
    status: row.status,
    homeScore: row.home_score,
    awayScore: row.away_score,
    homeTeamId: row.home_team_id,
    awayTeamId: row.away_team_id,
  }));
}


let cachedSnapshot: SnapshotPayload | null | undefined;

function isSnapshotPayload(value: unknown): value is SnapshotPayload {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Partial<SnapshotPayload>;
  return (
    Array.isArray(candidate.competitions) &&
    Array.isArray(candidate.seasons) &&
    Array.isArray(candidate.teams) &&
    Array.isArray(candidate.matches) &&
    Array.isArray(candidate.standings_cache)
  );
}

function bundledSnapshot(): SnapshotPayload | null {
  return isSnapshotPayload(bundledSnapshotJson) ? bundledSnapshotJson : null;
}

function snapshotPath() {
  return path.join(process.cwd(), "data", "supabase-snapshot.json");
}

function seasonSortKey(name: string) {
  const s = (name || "").trim();
  const mRange = s.match(/\b(\d{4})\s*\/\s*(\d{2,4})\b/);
  if (mRange) {
    const a = Number.parseInt(mRange[1], 10);
    const bRaw = mRange[2];
    const b =
      bRaw.length === 2
        ? Number.parseInt(`${mRange[1].slice(0, 2)}${bRaw}`, 10)
        : Number.parseInt(bRaw, 10);
    return Math.max(a, b);
  }

  const mYear = s.match(/\b(19\d{2}|20\d{2})\b/);
  if (mYear) return Number.parseInt(mYear[1], 10);

  return 0;
}

function loadSnapshot() {
  if (cachedSnapshot !== undefined) return cachedSnapshot;

  try {
    const raw = fs.readFileSync(snapshotPath(), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    cachedSnapshot = isSnapshotPayload(parsed) ? parsed : bundledSnapshot();
  } catch {
    cachedSnapshot = bundledSnapshot();
  }

  return cachedSnapshot;
}

function getTeamMap(snapshot: SnapshotPayload) {
  return new Map(snapshot.teams.map((team) => [team.id, team]));
}

function getSeasonMap(snapshot: SnapshotPayload) {
  return new Map(snapshot.seasons.map((season) => [season.id, season]));
}

function getCompetitionMap(snapshot: SnapshotPayload) {
  return new Map(snapshot.competitions.map((competition) => [competition.id, competition]));
}

function hydrateHomeMatch(snapshot: SnapshotPayload, match: SnapshotMatch): HomeMatchRow | null {
  const teams = getTeamMap(snapshot);
  const seasons = getSeasonMap(snapshot);
  const competitions = getCompetitionMap(snapshot);

  const season = seasons.get(match.season_id);
  const competition = season ? competitions.get(season.competition_id) ?? null : null;
  const home = match.home_team_id ? teams.get(match.home_team_id) ?? null : null;
  const away = match.away_team_id ? teams.get(match.away_team_id) ?? null : null;

  if (!competition) return null;

  return {
    id: match.id,
    match_date: match.match_date,
    kickoff_time: match.kickoff_time,
    status: match.status,
    minute: match.minute,
    home_score: match.home_score,
    away_score: match.away_score,
    home_team: home ? { id: home.id, name: home.name, slug: home.slug || "" } : null,
    away_team: away ? { id: away.id, name: away.name, slug: away.slug || "" } : null,
    season: {
      competition: {
        name: competition.name,
        slug: competition.slug,
        region: competition.region,
      },
    },
  };
}

function hydrateLeagueMatch(snapshot: SnapshotPayload, match: SnapshotMatch): LeagueMatchRow | null {
  const teams = getTeamMap(snapshot);
  const home = match.home_team_id ? teams.get(match.home_team_id) ?? null : null;
  const away = match.away_team_id ? teams.get(match.away_team_id) ?? null : null;
  return {
    id: match.id,
    match_date: match.match_date,
    kickoff_time: match.kickoff_time,
    status: match.status,
    minute: match.minute,
    updated_at: match.updated_at ?? null,
    source_url: match.source_url ?? null,
    home_score: match.home_score,
    away_score: match.away_score,
    round: match.round,
    venue: match.venue,
    home_team: home ? { id: home.id, name: home.name, slug: home.slug || "" } : null,
    away_team: away ? { id: away.id, name: away.name, slug: away.slug || "" } : null,
  };
}

function pickSeasonForReference(snapshot: SnapshotPayload, competitionId: number, refISO: string) {
  const seasons = snapshot.seasons.filter((season) => season.competition_id === competitionId);
  if (!seasons.length) return null;

  const summaries = seasons
    .map((season) => {
      const seasonMatches = snapshot.matches.filter((match) => match.season_id === season.id);
      if (!seasonMatches.length) {
        return { season, count: 0, distance: Number.POSITIVE_INFINITY, last: "" };
      }
      const dates = seasonMatches.map((match) => match.match_date).sort();
      const first = dates[0];
      const last = dates[dates.length - 1];
      const ref = new Date(`${refISO}T00:00:00Z`).getTime();
      const firstTs = new Date(`${first}T00:00:00Z`).getTime();
      const lastTs = new Date(`${last}T00:00:00Z`).getTime();
      const distance =
        ref < firstTs ? (firstTs - ref) / 86400000 : ref > lastTs ? (ref - lastTs) / 86400000 : 0;
      return { season, count: seasonMatches.length, distance, last };
    })
    .sort((a, b) => {
      if (!!a.count !== !!b.count) return a.count ? -1 : 1;
      if (a.distance !== b.distance) return a.distance - b.distance;
      if (a.last !== b.last) return b.last.localeCompare(a.last);
      return seasonSortKey(b.season.name) - seasonSortKey(a.season.name);
    });

  return summaries[0]?.season ?? seasons.slice().sort((a, b) => seasonSortKey(b.name) - seasonSortKey(a.name))[0];
}

function buildRecentForm(snapshot: SnapshotPayload, matches: SnapshotMatch[]) {
  const teams = getTeamMap(snapshot);
  const formMap = new Map<number, Array<"W" | "D" | "L">>();

  const sorted = matches
    .filter((match) => match.status === "FT" && match.home_score != null && match.away_score != null)
    .slice()
    .sort(
      (a, b) =>
        b.match_date.localeCompare(a.match_date) || String(b.kickoff_time || "").localeCompare(String(a.kickoff_time || ""))
    );

  for (const row of sorted) {
    const home = row.home_team_id ? teams.get(row.home_team_id) ?? null : null;
    const away = row.away_team_id ? teams.get(row.away_team_id) ?? null : null;
    if (!home || !away || row.home_score == null || row.away_score == null) continue;

    const homeForm = formMap.get(home.id) || [];
    const awayForm = formMap.get(away.id) || [];

    if (homeForm.length < 5) {
      homeForm.push(row.home_score > row.away_score ? "W" : row.home_score < row.away_score ? "L" : "D");
      formMap.set(home.id, homeForm);
    }

    if (awayForm.length < 5) {
      awayForm.push(row.away_score > row.home_score ? "W" : row.away_score < row.home_score ? "L" : "D");
      formMap.set(away.id, awayForm);
    }
  }

  return formMap;
}

function buildStandingsCache(snapshot: SnapshotPayload, seasonId: number, matches: SnapshotMatch[]) {
  const teams = getTeamMap(snapshot);
  const rows = (snapshot.standings_cache || [])
    .filter((row) => row.season_id === seasonId)
    .slice()
    .sort((a, b) => {
      const posA = a.position ?? 999;
      const posB = b.position ?? 999;
      if (posA !== posB) return posA - posB;
      return (b.points ?? 0) - (a.points ?? 0);
    });

  const season=snapshot.seasons.find(s=>s.id===seasonId);
  const slug=snapshot.competitions.find(c=>c.id===season?.competition_id)?.slug||"";
  if (!season || !usableCachedStandings(rows,teams,slug,season.name)) {
    return null;
  }

  const recentForm = buildRecentForm(snapshot, matches);

  return rows
    .map((row, index) => {
      const team = teams.get(row.team_id);
      if (!team) return null;

      return {
        teamId: row.team_id,
        team: team.name,
        teamSlug: team.slug ?? null,
        pj: row.played ?? 0,
        w: row.won ?? 0,
        d: row.drawn ?? 0,
        l: row.lost ?? 0,
        pf: row.points_for ?? 0,
        pa: row.points_against ?? 0,
        pts: row.points ?? 0,
        position: row.position ?? index + 1,
        badge: null,
        form: recentForm.get(row.team_id) ?? [],
      } satisfies LeagueStandingRow;
    })
    .filter(Boolean) as LeagueStandingRow[];
}

export function getSnapshotCompetitions() {
  const snapshot = loadSnapshot();
  if (!snapshot) return null;
  return snapshot.competitions
    .slice()
    .sort((a, b) => {
      const featuredA = a.is_featured ? 1 : 0;
      const featuredB = b.is_featured ? 1 : 0;
      if (featuredA !== featuredB) return featuredB - featuredA;
      return (
        String(a.group_name || "").localeCompare(String(b.group_name || "")) ||
        (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
        a.name.localeCompare(b.name)
      );
    });
}

export function getSnapshotSeasons() {
  const snapshot = loadSnapshot();
  if (!snapshot) return null;
  return snapshot.seasons.slice();
}

export function getSnapshotMatchesByDate(date: string) {
  const snapshot = loadSnapshot();
  if (!snapshot) return null;
  return dedupeLeagueMatches(snapshot.matches)
    .filter((match) => match.match_date === date)
    .sort((a, b) => String(a.kickoff_time || "").localeCompare(String(b.kickoff_time || "")))
    .map((match) => hydrateHomeMatch(snapshot, match))
    .filter((match): match is HomeMatchRow => Boolean(match));
}

export function getSnapshotLeagueData(slug: string, refISO: string, roundOverride: number | null = null, fullCalendar = false, seasonName?: string) {
  const snapshot = loadSnapshot();
  if (!snapshot) return null;

  const competition = snapshot.competitions.find((item) => item.slug === slug);
  if (!competition) return null;

  const seasons=snapshot.seasons.filter(s=>s.competition_id===competition.id);
  if(!seasonName&&slug==="int-world-cup")seasonName="2027";
  const season = seasonName?seasons.find(s=>s.name===seasonName):pickSeasonForReference(snapshot, competition.id, refISO);
  if (!season) return null;

  const sourceMatches = snapshot.matches.filter((match) => match.season_id === season.id);
  const seasonMatches = dedupeLeagueMatches(slug==="ar-urba-top14"&&season.name==="2026"?[...getUrbaCalendarData().matches,...sourceMatches.filter(m=>!isUrbaRegularDate(m.match_date))]:sourceMatches);
  const derivedRounds = deriveLeagueRoundData(seasonMatches);
  const roundMeta = attachKnockoutPhaseMeta(derivedRounds.roundMeta);
  const roundAssignment = derivedRounds.assignment;
  const autoSelectedRound = pickAutoRound(roundMeta, refISO);
  const selectedRound = roundOverride ?? autoSelectedRound;

  const matches = dedupeLeagueMatches(seasonMatches)
    .filter((match) => fullCalendar || roundAssignment.get(match.id) === selectedRound)
    .sort(
      (a, b) =>
        a.match_date.localeCompare(b.match_date) || String(a.kickoff_time || "").localeCompare(String(b.kickoff_time || ""))
    )
    .map((match) => hydrateLeagueMatch(snapshot, match))
    .filter((match): match is LeagueMatchRow => Boolean(match)).map(match=>({...match,resolvedRound:roundAssignment.get(match.id)??match.round}));

  const cachedStandings = buildStandingsCache(snapshot, season.id, seasonMatches);

  return {
    competition,
    season,
    seasons: seasons.map(s=>({id:s.id,name:s.name})),
    competitions: getSnapshotCompetitions() || [],
    roundMeta,
    selectedRound,
    pendingFixtures:season.name==="2026/2027"?getLnrCalendarData(slug)?.pending||[]:[],
    matches:season.name==="2026/2027"&&getLnrCalendarData(slug)?getLnrCalendarData(slug)!.matches.filter(m=>fullCalendar||m.round===selectedRound):slug==="int-world-cup"&&season.name==="2027"?worldCup2027Matches().filter(m=>fullCalendar||m.round===selectedRound):matches,
    scheduleMeta:slug==="ar-urba-top14"&&season.name==="2026"?getUrbaCalendarData().meta:season.name==="2026/2027"&&getLnrCalendarData(slug)?getLnrCalendarData(slug)!.meta:slug==="int-world-cup"&&season.name==="2027"?WORLD_CUP_2027_META:undefined,
    standings: cachedStandings ?? [],
    standingsSource: cachedStandings ? "cache" : "unavailable",
    generatedAt: snapshot.generatedAt,
  };
}

type FormFixture = Pick<LeagueMatchRow, "id" | "match_date" | "kickoff_time" | "home_team" | "away_team">;

function snapshotMatchForm(snapshot: SnapshotPayload, competitionSlug: string, season: SnapshotSeason, fixture: FormFixture, now: number) {
  const teams = getTeamMap(snapshot);
  const rows = snapshot.matches.filter(row => row.season_id === season.id &&
    !(competitionSlug === "ar-urba-top14" && season.name === "2026" && isUrbaRegularDate(row.match_date)));
  const seasonRows = rows.map(row => ({
    ...row, home_team: teams.get(row.home_team_id ?? 0) ?? null, away_team: teams.get(row.away_team_id ?? 0) ?? null,
  }));
  if (competitionSlug === "ar-urba-top14" && season.name === "2026") seasonRows.push(...getUrbaCalendarData().matches);

  return buildFormFromSeasonRows({
    competitionSlug, seasonId: season.id, seasonName: season.name, discipline: rugbyDiscipline(competitionSlug), namespace: "snapshot",
  }, fixture, seasonRows, now);
}

export function getSnapshotCalendarMatchForm(competitionSlug: string, seasonName: string,
  fixture: Omit<FormFixture, "home_team" | "away_team"> & { homeSlug: string; awaySlug: string }, now: number) {
  const snapshot = loadSnapshot();
  const competition = snapshot?.competitions.find(item => item.slug === competitionSlug);
  const season = snapshot?.seasons.find(item => item.name === seasonName && item.competition_id === competition?.id);
  if (!snapshot || !season) return null;
  return snapshotMatchForm(snapshot, competitionSlug, season, {
    ...fixture,
    home_team: snapshot.teams.find(team => team.slug === fixture.homeSlug) ?? null,
    away_team: snapshot.teams.find(team => team.slug === fixture.awaySlug) ?? null,
  }, now);
}

export function getSnapshotMatchDetail(compSlug: string, matchId: number, now = Date.now()) {
  const snapshot = loadSnapshot();
  if (!snapshot) return null;

  const competition = snapshot.competitions.find((item) => item.slug === compSlug);
  if (!competition) return null;

  const match = dedupeLeagueMatches(snapshot.matches).find((item) => item.id === matchId);
  if (!match) return null;

  const season = snapshot.seasons.find((item) => item.id === match.season_id) ?? null;
  if (!season || season.competition_id !== competition.id) return null;

  const sourceMatches = snapshot.matches.filter((item) => item.season_id === season.id);
  const seasonMatches = dedupeLeagueMatches(compSlug==="ar-urba-top14"&&season.name==="2026"?[...getUrbaCalendarData().matches,...sourceMatches.filter(m=>!isUrbaRegularDate(m.match_date))]:sourceMatches);
  const cachedStandings = buildStandingsCache(snapshot, season.id, seasonMatches);
  const standings = cachedStandings ?? [];
  let hydratedMatch = hydrateLeagueMatch(snapshot, match);
  if(compSlug==="ar-urba-top14"&&season.name==="2026")hydratedMatch=getUrbaCalendarData().matches.find(m=>m.id===matchId)||hydratedMatch;
  if(season.name==="2026/2027")hydratedMatch=getLnrCalendarData(compSlug)?.matches.find(m=>m.id===matchId)||hydratedMatch;
  if(compSlug==="int-world-cup"&&season.name==="2027")hydratedMatch=worldCup2027Matches().find(m=>m.id===matchId)||hydratedMatch;
  if (!hydratedMatch) return null;

  const homeStanding = standings.find((item) => item.teamId === hydratedMatch.home_team?.id) ?? null;
  const awayStanding = standings.find((item) => item.teamId === hydratedMatch.away_team?.id) ?? null;

  return {
    competition,
    season,
    match: hydratedMatch,
    standings,
    standingsSource: cachedStandings ? ("cache" as const) : ("unavailable" as const),
    form: snapshotMatchForm(snapshot, compSlug, season, hydratedMatch, now),
    homeStanding,
    awayStanding,
    generatedAt: snapshot.generatedAt,
  };
}
