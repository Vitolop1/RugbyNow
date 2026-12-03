import {parseMatchId} from "@/lib/operationalHealth";
import {getUrbaCalendarData, isUrbaRegularDate} from "@/lib/urbaCalendarData";
import snapshotData from "@/data/supabase-snapshot.json";
import {getLnrCalendarData} from "@/lib/proD2CalendarData";
import {officialWorldCupFixture} from "@/lib/worldCup2027";
import {withOfficialStandings} from "@/lib/standingsOverlay";
import {usableCachedStandings} from "@/lib/sourceStandings";
import type { NextApiRequest, NextApiResponse } from "next";
import { hasConsistentStandingsCache } from "@/lib/matchIntegrity";
import { getServerSupabase } from "@/lib/serverSupabase";
import { getFallbackMatchDetail, isCuratedOnlyCompetition } from "@/lib/fallbackData";
import { getSnapshotMatchDetail, getSnapshotCalendarMatchForm } from "@/lib/supabaseSnapshot";
import { getDatabaseHeadToHead, getSnapshotHeadToHead } from "@/lib/headToHeadServer";
import { rugbyDiscipline, type HeadToHeadReference } from "@/lib/headToHead";
import { buildFormFromSeasonRows } from "@/lib/matchCenterForm";

type MatchStatus = "NS" | "LIVE" | "HT" | "FT" | "CANC";

type TeamRef = {
  id: number;
  name: string;
  slug: string | null;
};

type StandingRow = {
  position: number;
  teamId: number;
  team: string;
  teamSlug: string | null;
  pj: number;
  w: number;
  d: number;
  l: number;
  pf: number;
  pa: number;
  pts: number;
  badge?: string | null;
  form?: Array<"W" | "D" | "L">;
};

type MatchRow = {
  id: number;
  season_id: number;
  match_date: string;
  kickoff_time: string | null;
  status: MatchStatus;
  minute: number | null;
  updated_at?: string | null;
  source_url?: string | null;
  home_score: number | null;
  away_score: number | null;
  round: number | null;
  venue?: string | null;
  calendarSourceUrl?: string;
  home_team: TeamRef | TeamRef[] | null;
  away_team: TeamRef | TeamRef[] | null;
  season:
    | {
        id: number;
        name: string;
        competition:
          | {
              id: number;
              name: string;
              slug: string;
              region: string | null;
              country_code?: string | null;
            }
          | null;
      }
    | {
        id: number;
        name: string;
        competition:
          | {
              id: number;
              name: string;
              slug: string;
              region: string | null;
              country_code?: string | null;
            }
          | null;
      }[]
    | null;
};

type StandingCacheRow = {
  team_id: number | null;
  position: number | null;
  played: number | null;
  won: number | null;
  drawn: number | null;
  lost: number | null;
  points_for: number | null;
  points_against: number | null;
  points: number | null;
};

function firstString(value: string | string[] | undefined, fallback = "") {
  if (Array.isArray(value)) return value[0] ?? fallback;
  return value ?? fallback;
}

function unwrapTeam(value: TeamRef | TeamRef[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function unwrapSeason(value: MatchRow["season"]) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function historyReference(match: Pick<MatchRow, "id" | "match_date" | "kickoff_time" | "home_team" | "away_team">,
  competitionSlug: string): HeadToHeadReference | null {
  const homeTeam = unwrapTeam(match.home_team);
  const awayTeam = unwrapTeam(match.away_team);
  return homeTeam && awayTeam ? { id: match.id, matchDate: match.match_date, kickoffTime: match.kickoff_time,
    homeTeam, awayTeam, competitionSlug } : null;
}

function hasUsableStandingCache(rows: StandingCacheRow[]) {
  return rows.some(
    (row) =>
      row.played != null ||
      row.won != null ||
      row.drawn != null ||
      row.lost != null ||
      row.points_for != null ||
      row.points_against != null ||
      row.points != null
  );
}

function buildRecentForm(rows: MatchRow[]) {
  const formMap = new Map<number, Array<"W" | "D" | "L">>();
  const sorted = rows
    .filter((item) => item.status === "FT" && item.home_score != null && item.away_score != null)
    .slice()
    .sort(
      (a, b) =>
        b.match_date.localeCompare(a.match_date) || String(b.kickoff_time || "").localeCompare(String(a.kickoff_time || ""))
    );

  for (const row of sorted) {
    const home = unwrapTeam(row.home_team);
    const away = unwrapTeam(row.away_team);
    if (!home?.id || !away?.id || row.home_score == null || row.away_score == null) continue;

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

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const matchId = parseMatchId(req.query.id);
  if(matchId===null)return res.status(400).json({error:"Invalid match id"});
  const competitionSlug = firstString(req.query.competition);
  const now = Date.now();
  const refISO = /^\d{4}-\d{2}-\d{2}$/.test(firstString(req.query.date))
    ? firstString(req.query.date)
    : new Date().toISOString().slice(0, 10);

  const lnrCalendar = getLnrCalendarData(competitionSlug);
  const proD2Pending = lnrCalendar?.pending.find(match => match.id === matchId);
  if (proD2Pending) {
    const form = getSnapshotCalendarMatchForm(competitionSlug, proD2Pending.season, {
      id: matchId, match_date: proD2Pending.windowFrom, kickoff_time: null,
      homeSlug: proD2Pending.homeSlug, awaySlug: proD2Pending.awaySlug,
    }, now);
    return res.status(200).json({ pendingFixture: proD2Pending, source: "official-lnr", form });
  }
  const officialFixture=competitionSlug==="int-world-cup"?officialWorldCupFixture(matchId):null;
  if(officialFixture&&matchId<0)return res.status(200).json({competition:{id:21,name:"Rugby World Cup 2027 · Men",slug:"int-world-cup",region:"International"},season:{id:29,name:"2027"},match:officialFixture,standings:[],standingsSource:"unavailable",homeStanding:null,awayStanding:null,headToHead:null,source:"official-world-rugby"});
  const urbaFixture=competitionSlug==="ar-urba-top14"?getUrbaCalendarData().matches.find(m=>m.id===matchId):null;
  if (urbaFixture && matchId < 0) {
    const form = getSnapshotCalendarMatchForm(competitionSlug, "2026", {
      ...urbaFixture, homeSlug: urbaFixture.home_team.slug, awaySlug: urbaFixture.away_team.slug,
    }, now);
    return res.status(200).json(withOfficialStandings({form,competition:snapshotData.competitions.find(c=>c.slug===competitionSlug)!,season:{id:urbaFixture.season_id,name:"2026"},match:urbaFixture,standings:[],standingsSource:"unavailable",homeStanding:null,awayStanding:null,headToHead:null,source:"official-urba"}));
  }
  if (!Number.isInteger(matchId) || matchId <= 0) {
    return res.status(400).json({ error: "Invalid match id" });
  }

  if (competitionSlug && isCuratedOnlyCompetition(competitionSlug)) {
    const fallbackDetail = getFallbackMatchDetail(competitionSlug, matchId, refISO);
    if (fallbackDetail) {
      return res.status(200).json(withOfficialStandings({
        ...fallbackDetail,
        source: "fallback-curated",
        headToHead: null,
      }));
    }
  }

  try {
    const serverSupabase = getServerSupabase();
    const { data: match, error: matchError } = await serverSupabase
      .from("matches")
      .select(`
        id,
        season_id,
        match_date,
        kickoff_time,
        status,
        minute,
        updated_at,
        source_url,
        home_score,
        away_score,
        round,
        venue,
        home_team:home_team_id ( id, name, slug ),
        away_team:away_team_id ( id, name, slug ),
        season:season_id (
          id,
          name,
          competition:competition_id ( id, name, slug, region, country_code )
        )
      `)
      .eq("id", matchId)
      .maybeSingle();

    if (matchError || !match) throw new Error("Match not found in Supabase");

    const typedMatch = match as unknown as MatchRow;
    const season = unwrapSeason(typedMatch.season);
    const competition = season?.competition ?? null;
    if (!season || !competition) throw new Error("Competition context missing for match");

    const matchingCompetition = competition.slug === competitionSlug;
    const lnrSlot = matchingCompetition && season.name === lnrCalendar?.meta.season
      ? lnrCalendar?.matches.find(row => row.id === matchId) : undefined;
    const urbaSlot = matchingCompetition && season.name === "2026" ? urbaFixture : undefined;
    const worldCupSlot = matchingCompetition && season.name === "2027" ? officialFixture : undefined;
    const officialSlot = lnrSlot || urbaSlot || worldCupSlot;
    if (lnrSlot) typedMatch.calendarSourceUrl = lnrSlot.calendarSourceUrl;
    if (officialSlot) {
      typedMatch.match_date = officialSlot.match_date;
      typedMatch.kickoff_time = officialSlot.kickoff_time;
      typedMatch.venue = officialSlot.venue || typedMatch.venue;
    }
    if (urbaSlot) Object.assign(typedMatch, { status: urbaSlot.status, minute: null, home_score: urbaSlot.home_score,
      away_score: urbaSlot.away_score, source_url: urbaSlot.source_url, updated_at: urbaSlot.updated_at });

    const { data: seasonMatches, error: seasonMatchesError } = await serverSupabase
      .from("matches")
      .select(`
        id,
        season_id,
        match_date,
        kickoff_time,
        status,
        minute,
        updated_at,
        source_url,
        home_score,
        away_score,
        round,
        venue,
        home_team:home_team_id ( id, name, slug ),
        away_team:away_team_id ( id, name, slug )
      `)
      .eq("season_id", season.id)
      .order("match_date", { ascending: true })
      .order("kickoff_time", { ascending: true });

    if (seasonMatchesError) throw seasonMatchesError;

    const recentForm = buildRecentForm((seasonMatches || []) as MatchRow[]);

    const { data: standingsCache, error: standingsError } = await serverSupabase
      .from("standings_cache")
      .select("team_id, position, played, won, drawn, lost, points_for, points_against, points")
      .eq("season_id", season.id)
      .eq("source", "flashscore")
      .order("position", { ascending: true });

    let standings: StandingRow[] = [];
    let standingsSource: "cache" | "unavailable" = "unavailable";

    if (!standingsError && hasUsableStandingCache((standingsCache || []) as StandingCacheRow[]) && hasConsistentStandingsCache((standingsCache || []) as StandingCacheRow[], (row) => ({
      played: row.played,
      won: row.won,
      drawn: row.drawn,
      lost: row.lost,
    }))) {
      const ids = Array.from(
        new Set((standingsCache || []).map((row) => row.team_id).filter((value): value is number => Number.isInteger(value)))
      );
      const { data: teams } = await serverSupabase.from("teams").select("id,name,slug").in("id", ids);
      const teamsById = new Map((teams || []).map((team) => [team.id, team]));

      standings = ((standingsCache || []) as StandingCacheRow[])
        .map((row, index) => {
          const team = row.team_id ? teamsById.get(row.team_id) ?? null : null;
          if (!team) return null;
          return {
            position: row.position ?? index + 1,
            teamId: team.id,
            team: team.name,
            teamSlug: team.slug ?? null,
            pj: row.played ?? 0,
            w: row.won ?? 0,
            d: row.drawn ?? 0,
            l: row.lost ?? 0,
            pf: row.points_for ?? 0,
            pa: row.points_against ?? 0,
            pts: row.points ?? 0,
            badge: null,
            form: recentForm.get(team.id) ?? [],
          } satisfies StandingRow;
        })
        .filter(Boolean) as StandingRow[];
      if(usableCachedStandings((standingsCache||[]) as StandingCacheRow[],teamsById,competition.slug,season.name))standingsSource = "cache";
      else standings=[];
    } else {
      standings = [];
    }

    const homeTeam = unwrapTeam(typedMatch.home_team);
    const awayTeam = unwrapTeam(typedMatch.away_team);
    const scope = { competitionSlug: competition.slug, seasonId: season.id, seasonName: season.name,
      discipline: rugbyDiscipline(competition.slug), namespace: "supabase" as const };
    const urbaEdition = competition.slug === "ar-urba-top14" && season.name === "2026";
    const rows = ((seasonMatches || []) as MatchRow[]).filter(row => !urbaEdition || !isUrbaRegularDate(row.match_date))
      .map(row => ({ ...row, home_team: unwrapTeam(row.home_team), away_team: unwrapTeam(row.away_team) }));
    const form = buildFormFromSeasonRows(scope, { ...typedMatch, home_team: homeTeam, away_team: awayTeam },
      // Official URBA results use the catalog team IDs and supersede imported regular-season rows.
      urbaEdition ? [...rows, ...getUrbaCalendarData().matches] : rows, now);
    const reference = historyReference(typedMatch, competition.slug);
    const headToHead = reference ? await getDatabaseHeadToHead(serverSupabase, reference) : null;

    return res.status(200).json(withOfficialStandings({
      competition,
      season: { id: season.id, name: season.name },
      match: {
        ...typedMatch,
        home_team: homeTeam,
        away_team: awayTeam,
      },
      standings,
      standingsSource,
      homeStanding: standings.find((item) => item.teamId === homeTeam?.id) ?? null,
      awayStanding: standings.find((item) => item.teamId === awayTeam?.id) ?? null,
      source: "supabase",
      form,
      headToHead,
    }));
  } catch (error) {
    const snapshot = competitionSlug ? getSnapshotMatchDetail(competitionSlug, matchId, now) : null;
    if (snapshot) {
      const reference = historyReference(snapshot.match, snapshot.competition.slug);
      return res.status(200).json(withOfficialStandings({ ...snapshot, source: "snapshot", headToHead: reference ? getSnapshotHeadToHead(reference) : null }));
    }

    const fallback = competitionSlug ? getFallbackMatchDetail(competitionSlug, matchId, refISO) : null;
    if (fallback) {
      return res.status(200).json(withOfficialStandings({ ...fallback, source: "fallback", headToHead: null }));
    }

    return res.status(404).json({ error: error instanceof Error ? error.message : "Match not found" });
  }
}
