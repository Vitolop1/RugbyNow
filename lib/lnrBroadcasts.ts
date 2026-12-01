import {getTop14Team} from "./top14Identity";
import { getProD2Team } from "./proD2";
import type { BroadcastProviderId } from "./broadcasts";
import type { ConfirmedMatchBroadcast } from "./matchBroadcasts";
import { getScheduledLnrKickoff, type LnrBroadcastRound } from "./lnrBroadcastIntegrity";

const LNR_CHANNELS: Record<string, BroadcastProviderId> = {
  "Canal +": "canal-plus",
  "Canal + Sport": "canal-plus-sport",
  "Canal + Sport 360": "canal-plus-sport-360",
  "Canal + Live": "canal-plus-live",
  "Sport +": "canal-sport-plus",
};

type LnrMatch = {
  id: number;
  hosting_club: { name: string };
  visiting_club: { name: string };
  broadcasters?: { name: string }[];
  link: string;
  date?: string | null;
  time?: string | null;
  is_postponed?: boolean;
};

// Validate the whole official round before deciding which channels remain
// confirmed. A timer reading must never replace the published schedule.
export function parseLnrBroadcastRound(html: string, checkedAt: string,competitionSlug="fr-pro-d2"): LnrBroadcastRound {
  if (competitionSlug !== "fr-pro-d2" && competitionSlug !== "fr-top14") throw Error("Unsupported LNR competition");
  const top14=competitionSlug==="fr-top14";
  const teamFor=top14?getTop14Team:getProD2Team;
  const encoded = html.match(/:matches='([^']+)'/);
  if (!encoded) throw new Error("LNR broadcast payload is absent");
  const parsed: unknown = JSON.parse(encoded[1].replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&"));
  if (!Array.isArray(parsed) || parsed.length !== (top14?7:8)) throw new Error("LNR Pro D2 round must contain eight matches");
  const matches = parsed as LnrMatch[];
  const seasons = new Set<string>();
  const rounds = new Set<string>();
  const seen = new Set<string>();
  const clubs = new Set<string>();
  const result: ConfirmedMatchBroadcast[] = [];
  for (const match of matches) {
    const source = new URL(match.link);
    const edition = source.pathname.match(/^\/feuille-de-match\/(\d{4}-\d{4})\/(j\d+)\/(\d+)-/);
    if (source.origin !== (top14?"https://top14.lnr.fr":"https://prod2.lnr.fr") || !edition) throw new Error("Invalid LNR fixture source or edition");
    seasons.add(edition[1]);
    rounds.add(edition[2]);
    if (!Number.isInteger(match.id) || match.id <= 0 || seen.has(String(match.id))) throw new Error("Duplicate or invalid LNR fixture ID");
    if (Number(edition[3]) !== match.id) throw new Error("LNR source URL and fixture ID disagree");
    seen.add(String(match.id));
    const home = teamFor(match.hosting_club?.name);
    const away = teamFor(match.visiting_club?.name);
    if (!home || !away || home.slug === away.slug) throw new Error("Unknown or duplicate LNR team identity");
    if (clubs.has(home.slug) || clubs.has(away.slug)) throw Error("LNR round repeats a club identity");
    clubs.add(home.slug); clubs.add(away.slug);
    if ((match.broadcasters !== undefined && !Array.isArray(match.broadcasters))
      || (match.is_postponed !== undefined && typeof match.is_postponed !== "boolean")) {
      throw Error("Malformed LNR broadcast or postponement evidence");
    }
    const starts = getScheduledLnrKickoff({ date: match.date, time: match.time, season: edition[1] });
    // A postponed fixture or an absent channel remains unconfirmed.
    if (match.is_postponed || !match.broadcasters?.length || !starts) continue;
    const providerIds = [...new Set(match.broadcasters.map(channel => {
      const id = LNR_CHANNELS[channel.name];
      if (!id) throw new Error(`Unmapped LNR broadcast channel: ${channel.name}`);
      return id;
    }))];
    result.push({ id: `lnr-${match.id}-fr`, competitionSlug, season: edition[1],
      home: home.name, away: away.name, startsAt: starts, country: "FR", providerIds,
      sourceName: "Ligue Nationale de Rugby", sourceUrl: source.href, checkedAt });
  }
  if (seasons.size !== 1) throw new Error("LNR payload mixes editions");
  if (rounds.size !== 1) throw new Error("LNR payload mixes rounds");
  if (clubs.size !== (top14 ? 14 : 16)) throw Error("Incomplete LNR round club identities");
  const round = Number([...rounds][0].slice(1));
  if (!Number.isInteger(round) || round < 1) throw Error("Invalid LNR round number");
  return { competitionSlug, season: [...seasons][0], round, listings: result };
}

export function parseLnrProD2Broadcasts(html: string, checkedAt: string, competitionSlug="fr-pro-d2"): ConfirmedMatchBroadcast[] {
  return parseLnrBroadcastRound(html, checkedAt, competitionSlug).listings;
}
