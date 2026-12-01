// Prompt: prompts/lnr-broadcast-integrity.prompt.md

import type { ConfirmedMatchBroadcast } from "./matchBroadcasts";

export type LnrBroadcastRound = {
  competitionSlug: "fr-pro-d2" | "fr-top14";
  season: string;
  round: number;
  listings: ConfirmedMatchBroadcast[];
};

function seasonYear(season: string) {
  const match = /^(\d{4})-(\d{4})$/.exec(season);
  if (!match || Number(match[2]) !== Number(match[1]) + 1) throw Error("Invalid LNR edition");
  return Number(match[1]);
}

const paris = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const parisOffset = new Intl.DateTimeFormat("en", { timeZone: "Europe/Paris", timeZoneName: "longOffset" });

export function getScheduledLnrKickoff(input: { season: string; date?: string | null; time?: string | null }): string | null {
  const firstYear = seasonYear(input.season);
  const date = input.date?.trim();
  const time = input.time?.trim();
  const dayParts = date ? /^(\d{2})\/(\d{2})$/.exec(date) : null;
  const timeParts = time ? /^(\d{1,2})h(\d{2})$/.exec(time) : null;
  if ((date && !dayParts) || (time && !timeParts)) throw Error("Invalid LNR published schedule");
  const day = Number(dayParts?.[1]), month = Number(dayParts?.[2]);
  const hour = Number(timeParts?.[1]), minute = Number(timeParts?.[2]);
  if (timeParts && (hour > 23 || minute > 59)) throw Error("Invalid LNR published time");
  const year = firstYear + (month < 7 ? 1 : 0);
  const wall = new Date(0);
  if (dayParts) {
    wall.setUTCFullYear(year, month - 1, day);
    if (wall.getUTCFullYear() !== year || wall.getUTCMonth() !== month - 1 || wall.getUTCDate() !== day) {
      throw Error("Invalid LNR published date");
    }
  }
  if (!dayParts || !timeParts) return null;
  wall.setUTCHours(hour, minute, 0, 0);
  // Consider offsets on both sides of a transition, then round-trip the wall
  // time. Gaps have no candidates and repeated autumn times have two.
  const offsets = new Set<number>();
  for (const delta of [-86400000, 0, 86400000]) {
    const name = parisOffset.formatToParts(wall.getTime() + delta).find(part => part.type === "timeZoneName")?.value;
    const offset = name?.match(/^GMT([+-])(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (offset) offsets.add((Number(offset[2]) * 3600 + Number(offset[3]) * 60 + Number(offset[4] || 0)) * (offset[1] === "+" ? 1 : -1));
    else if (name === "GMT") offsets.add(0);
  }
  const candidates = [...offsets].map(offset => new Date(wall.getTime() - offset * 1000)).filter(instant => {
    const parts = Object.fromEntries(paris.formatToParts(instant).map(part => [part.type, part.value]));
    return Number(parts.year) === year && Number(parts.month) === month && Number(parts.day) === day
      && Number(parts.hour) === hour && Number(parts.minute) === minute && instant.getUTCSeconds() === 0;
  });
  return candidates.length === 1 ? candidates[0].toISOString() : null;
}

function identifiesRound(item: ConfirmedMatchBroadcast, round: LnrBroadcastRound) {
  if (item.country !== "FR" || item.competitionSlug !== round.competitionSlug || item.season !== round.season) return false;
  try {
    const url = new URL(item.sourceUrl);
    const origin = round.competitionSlug === "fr-top14" ? "https://top14.lnr.fr" : "https://prod2.lnr.fr";
    return url.origin === origin && new RegExp(`^/feuille-de-match/${round.season}/j${round.round}/\\d+-`).test(url.pathname);
  } catch { return false; }
}

export function replaceLnrBroadcastRound(previous: readonly ConfirmedMatchBroadcast[], round: LnrBroadcastRound): ConfirmedMatchBroadcast[] {
  seasonYear(round.season);
  if (!["fr-pro-d2", "fr-top14"].includes(round.competitionSlug) || !Number.isInteger(round.round) || round.round < 1) {
    throw Error("Invalid LNR broadcast round");
  }
  const seen = new Set<string>();
  for (const listing of round.listings) {
    if (!identifiesRound(listing, round) || listing.country !== "FR" || !listing.id || seen.has(listing.id)
      || !Number.isFinite(Date.parse(listing.startsAt)) || !listing.providerIds.length) {
      throw Error("Invalid or duplicate LNR broadcast listing");
    }
    seen.add(listing.id);
  }
  return [...previous.filter(item => !identifiesRound(item, round)), ...round.listings]
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
}
