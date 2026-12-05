"use client";

import TeamCrest from "@/app/components/TeamCrest";
import type {PendingProD2Fixture} from "@/lib/proD2CalendarData";
import {observedMatchState,observedSourceLabel,liveMinuteLabel} from "@/lib/livePresentation";
import LiveStatusBadge from "@/app/components/LiveStatusBadge";
import Link from "next/link";
import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import PortalShell from "@/app/components/PortalShell";
import RugbyBall from "@/app/components/RugbyBall";
import LiveFreshness from "@/app/components/LiveFreshness";
import {preferNewerReading} from "@/lib/liveRefresh";
import HeadToHead from "@/app/components/HeadToHead";
import { rugbyDiscipline, type HeadToHeadData } from "@/lib/headToHead";
import type { MatchCenterFormData } from "@/lib/matchCenterForm";
import MatchCenterForm from "@/app/components/MatchCenterForm";
import MatchCenterTabs, { MATCH_CENTER_COPY, type MatchCenterSection } from "@/app/components/MatchCenterTabs";
import BroadcastCountrySelect from "@/app/components/BroadcastCountrySelect";
import BroadcasterLogo from "@/app/components/BroadcasterLogo";
import { useBroadcastCountry, broadcastCountryLabel } from "@/lib/useBroadcastCountry";
import { getMatchCenterBroadcasts } from "@/lib/internationalBroadcasts";
import { trackProductEvent } from "@/lib/analytics";
import SuggestedWatchButton from "@/app/components/SuggestedWatchButton";
import { getLeagueLogo } from "@/lib/assets";
import { t } from "@/lib/i18n";
import { formatKickoffTZ, getMatchClockLabel, getMatchContextLabel } from "@/lib/matchPresentation";
import { isScheduledMatchStatus, type MatchStatus } from "@/lib/matchStatus";
import { usePrefs } from "@/lib/usePrefs";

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
  pf: number|null;
  pa: number|null;
  difference?:number;
  group?:string;
  pts: number;
};

type MatchPayload = {
  competition: {
    id: number;
    name: string;
    slug: string;
    region: string | null;
  };
  season: {
    id: number;
    name: string;
  };
  match: {
    id: number;
    match_date: string;
    kickoff_time: string | null;
    status: MatchStatus;
    minute: number | null;
    updated_at?: string | null;
    source_url?: string | null;
    calendarSourceUrl?: string | null;
    home_score: number | null;
    away_score: number | null;
    round: number | null;
    venue?: string | null;
    home_team: TeamRef | null;
    away_team: TeamRef | null;
  };
  headToHead?: HeadToHeadData | null;
  form?: MatchCenterFormData | null;
  standings: StandingRow[];
  standingsSource?: "cache" | "computed" | "curated" | "official" | "unavailable";
  homeStanding: StandingRow | null;
  awayStanding: StandingRow | null;
};

function TeamLogo({ slug, alt, size = 44 }: { slug?: string | null; alt: string; size?: number }) {
  return <TeamCrest slug={slug} name={alt} size={size}/>;
}

function LeagueLogo({ slug, alt, size = 24 }: { slug?: string | null; alt: string; size?: number }) {
  return (
    <Image unoptimized
      src={getLeagueLogo(slug)}
      alt={alt}
      width={size}
      height={size}
      className="rounded-sm bg-white/5 object-contain"
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = "/league-logos/_placeholder.png";
      }}
    />
  );
}

function StatCard({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="text-[11px] font-black uppercase tracking-[0.16em] text-white/55">{label}</div>
      <div className="mt-2 text-lg font-extrabold text-white">{value ?? "-"}</div>
    </div>
  );
}

function TeamContextCard({
  label,
  standing,
  compact = false,
}: {
  label: string;
  standing: StandingRow | null;
  compact?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="text-[11px] font-black uppercase tracking-[0.16em] text-white/55">{label}</div>
      {!standing ? (
        <div className="mt-3 text-sm text-white/65">-</div>
      ) : (
        <>
          <div className="mt-2 flex items-center justify-between gap-4">
            <div>
              <div className="text-lg font-extrabold text-white">#{standing.position}</div>
              <div className="text-xs text-white/65">PTS {standing.pts}</div>
            </div>
            {!compact ? (
              <div className="text-right text-xs text-white/70">
                <div>PJ {standing.pj}</div>
                <div>W {standing.w} / D {standing.d} / L {standing.l}</div>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

const tvCopy = {
  es: { pending: "Transmisión por confirmar para este país.", note: "Acceso al canal o plataforma. Puede requerir suscripción.",
    window: "Día y hora a confirmar", checked: "Verificado", published: "Publicado" },
  en: { pending: "Broadcast unconfirmed for this country.", note: "Channel or platform link. A subscription may be required.",
    window: "Day and time TBC", checked: "Checked", published: "Published" },
  fr: { pending: "Diffusion à confirmer dans ce pays.", note: "Lien vers la chaîne ou plateforme. Abonnement possible.",
    window: "Jour et horaire à confirmer", checked: "Vérifié", published: "Publié" },
  it: { pending: "Trasmissione da confermare in questo paese.", note: "Link al canale o piattaforma. Potrebbe richiedere un abbonamento.",
    window: "Giorno e ora da confermare", checked: "Verificato", published: "Pubblicato" },
};

type PendingPayload = { pendingFixture: PendingProD2Fixture; form?: MatchCenterFormData | null };
type MatchResponse = MatchPayload | PendingPayload;

function teamHref(slug: string | null | undefined, competition: string) {
  if (!slug) return null;
  const discipline = rugbyDiscipline(competition);
  return `/teams/${slug}${discipline === "rugby-union" ? "" : `?discipline=${discipline}`}`;
}

function pendingToMatch(payload: PendingPayload): MatchPayload {
  const pending = payload.pendingFixture;
  return {
    competition: { id: 0, name: pending.competitionSlug === "fr-top14" ? "Top 14" : "Pro D2", slug: pending.competitionSlug, region: "France" },
    season: { id: 0, name: pending.season },
    match: {
      id: pending.id, match_date: pending.windowFrom, kickoff_time: null, status: "NS", minute: null,
      home_score: null, away_score: null, round: pending.round,
      home_team: { id: 0, name: pending.home, slug: pending.homeSlug },
      away_team: { id: 0, name: pending.away, slug: pending.awaySlug },
    },
    standings: [], homeStanding: null, awayStanding: null, form: payload.form,
  };
}

export default function MatchClient() {
  const params = useParams<{ competition: string; id: string }>();
  const competitionSlug = params?.competition ?? "";
  const matchId = params?.id ?? "";
  return <MatchScreen key={`${competitionSlug}/${matchId}`} competitionSlug={competitionSlug} matchId={matchId}/>;
}

function MatchScreen({ competitionSlug, matchId }: { competitionSlug: string; matchId: string }) {
  const { lang, timeZone } = usePrefs();
  const tr = (key: string) => t(lang, key);
  const copy = MATCH_CENTER_COPY[lang];
  const tv = tvCopy[lang];
  const { country: tvCountry, setCountry: setTvCountry } = useBroadcastCountry(
    competitionSlug === "fr-pro-d2" || competitionSlug === "fr-top14" ? "FR" : "AR",
  );
  const [payload, setPayload] = useState<MatchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      let delay = 60000;
      try {
        const response = await fetch(`/api/matches/${matchId}?competition=${encodeURIComponent(competitionSlug)}`, {
          cache: "no-store", signal: controller.signal,
        });
        const reading = await response.json();
        if (!response.ok || (!reading.match && !reading.pendingFixture)) {
          throw new Error(typeof reading.error === "string" ? reading.error : "");
        }
        if (controller.signal.aborted) return;
        setPayload(previous => ({
          ...reading,
          ...(reading.match ? { match: preferNewerReading(
            previous && "match" in previous && previous.match.id === reading.match.id ? previous.match : undefined,
            reading.match as MatchPayload["match"], match => match.updated_at,
          ) } : {}),
        }));
        setError(null);
        if (reading.match?.status === "LIVE" || reading.match?.status === "HT") delay = 15000;
      } catch (cause) {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : "");
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(load, delay);
      }
    };
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [competitionSlug, matchId]);

  if (!payload) {
    return <PortalShell title={tr("matchDetails")}>
      <div className="rn-match-detail">
        {error === null
          ? <div className="rn-notice" role="status"><RugbyBall spinning/>{tr("loading")}</div>
          : <div className="rn-notice" role="status"><strong>{tr("matchNotFound")}</strong><p>{error || tr("unknownMatchError")}</p></div>}
      </div>
    </PortalShell>;
  }

  const pending = "pendingFixture" in payload ? payload.pendingFixture : null;
  const data = "pendingFixture" in payload ? pendingToMatch(payload) : payload;
  const match = data.match;
  const home = match.home_team?.name || tr("teamHomeFallback");
  const away = match.away_team?.name || tr("teamAwayFallback");
  const startsAt = match.kickoff_time
    ? `${match.match_date}T${match.kickoff_time.length === 5 ? `${match.kickoff_time}:00` : match.kickoff_time}Z`
    : null;
  const kickoffLabel = formatKickoffTZ(match.match_date, match.kickoff_time, timeZone, lang, data.competition.slug) ?? tr("tbd");
  const statusInput = { competitionSlug: data.competition.slug, status: match.status, minute: match.minute,
    updatedAt: match.updated_at, matchDate: match.match_date, kickoffTime: match.kickoff_time,
    homeScore: match.home_score, awayScore: match.away_score, timeZone, lang };
  const live = observedMatchState(match.status,match.source_url);
  const qualifiedLabel=observedSourceLabel(match.status,match.source_url,lang);
  const clockLabel = qualifiedLabel?liveMinuteLabel(qualifiedLabel,live,match.minute):getMatchClockLabel(statusInput);
  const contextLabel = getMatchContextLabel(statusInput);
  const isCuratedStandings = data.standingsSource === "curated";
  const hasStandings = data.standings.length > 0 && (isCuratedStandings
    || data.standingsSource === "cache" || data.standingsSource === "official");
  const hasForm = !!(data.form?.home.length || data.form?.away.length);
  const hasHistory = !!data.headToHead?.matches.length;

  const broadcasts = getMatchCenterBroadcasts({ competitionSlug: data.competition.slug, season: data.season.name,
    home: match.home_team?.name, away: match.away_team?.name, startsAt, calendarSourceUrl: match.calendarSourceUrl });
  const eligibleBroadcasts = broadcasts.flatMap(signal =>
    signal.evidence.filter(evidence => evidence.country === tvCountry).map(evidence => ({ signal, evidence })));
  const dateFmt = (zone: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: zone });
  const dateAt = (day: string) => dateFmt("UTC").format(new Date(`${day}T12:00:00Z`));
  const watchOptions = <SuggestedWatchButton match={pending ? undefined : { id: match.id, date: match.match_date }}
    competitionSlug={data.competition.slug} lang={lang}/>;
  const television = (
    <section className="rounded-md border border-white/15 bg-black/20 p-4">
      <h2 className="font-bold text-white">{tr("watchOn")}</h2>
      <div className="rn-detail-tv">
        <BroadcastCountrySelect value={tvCountry} onChange={setTvCountry}/>
        <div className="rn-detail-tv-providers">
          {eligibleBroadcasts.map(({ signal, evidence }) => (
            <div key={JSON.stringify([signal.id, evidence])} className="min-w-0 space-y-1 break-words">
              {evidence.href ? (
                <a className="flex items-center gap-2 font-bold" href={evidence.href} target="_blank" rel="noopener noreferrer"
                  onClick={() => trackProductEvent("watch_provider_click", {
                    match_id: match.id, provider_id: signal.id, link_type: evidence.linkType || "channel",
                  })}><BroadcasterLogo id={signal.id} name={signal.name}/>{signal.name} ↗</a>
              ) : <span className="flex items-center gap-2 font-bold"><BroadcasterLogo id={signal.id} name={signal.name}/>{signal.name}</span>}
              <p>{copy.source} {evidence.sourceUrl
                ? <a href={evidence.sourceUrl} target="_blank" rel="noopener noreferrer">{evidence.sourceName} ↗</a>
                : evidence.sourceName} · {evidence.dateKind === "published" ? tv.published : tv.checked} {dateAt(evidence.checkedAt.slice(0, 10))}</p>
            </div>
          ))}
        </div>
        <p role="status">{eligibleBroadcasts.length ? tv.note : `${tv.pending} ${broadcastCountryLabel(tvCountry, lang)}`}</p>
      </div>
      <div className="mt-3">{watchOptions}</div>
    </section>
  );

  const summary = (
    <div className="space-y-3">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label={tr("date")} value={pending ? `${dateAt(pending.windowFrom)} – ${dateAt(pending.windowTo)}`
          : startsAt ? dateFmt(timeZone).format(new Date(startsAt)) : dateAt(match.match_date)} />
        <StatCard label={tr("kickoffLocal")} value={pending ? tv.window : kickoffLabel}/>
        {match.venue ? <StatCard label={tr("venue")} value={match.venue}/> : null}
      </section>
      {pending ? <p className="rn-table-source"><a href={pending.sourceUrl} target="_blank" rel="noopener noreferrer">LNR ↗</a></p> : null}
      {!hasForm || !hasHistory || !hasStandings ? <ul className="rn-notice space-y-1">
        {!hasForm ? <li>{copy.formEmpty}</li> : null}
        {!hasHistory ? <li>{copy.historyEmpty}</li> : null}
        {!hasStandings ? <li>{copy.standingsEmpty}</li> : null}
      </ul> : null}
      {!broadcasts.length ? television : null}
    </div>
  );
  const sections: MatchCenterSection[] = [{ id: "summary", label: copy.summary, content: summary }];
  if (hasForm && data.form) sections.push({ id: "form", label: copy.form, content: <MatchCenterForm
    data={data.form} home={home} away={away} lang={lang} timeZone={timeZone}/> });
  if (hasHistory) sections.push({ id: "history", label: copy.history, content: <HeadToHead
    data={data.headToHead} lang={lang} timeZone={timeZone}/> });
  if (hasStandings) sections.push({ id: "standings", label: copy.standings, content:             <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/15 bg-black/20 p-5 backdrop-blur">
                  <h2 className="text-xl font-black text-white">{tr("matchContext")}</h2>
                  <p className="mt-2 text-sm leading-7 text-white/75">
                    {data.homeStanding && data.awayStanding
                      ? `${data.match.home_team?.name} · #${data.homeStanding.position} / ${data.match.away_team?.name} · #${data.awayStanding.position}`
                      : `${data.competition.name} ${data.match.round != null ? `${tr("round")} ${data.match.round}` : ""}`}
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <TeamContextCard
                      label={data.match.home_team?.name || tr("teamHomeFallback")}
                      standing={data.homeStanding}
                      compact={isCuratedStandings}
                    />
                    <TeamContextCard
                      label={data.match.away_team?.name || tr("teamAwayFallback")}
                      standing={data.awayStanding}
                      compact={isCuratedStandings}
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/20 backdrop-blur">
                <div className="flex items-center justify-between border-b border-white/15 px-4 py-3">
                  <div>
                    <div className="text-xl font-bold text-white">{tr("standings")} {data.homeStanding?.group&&<small>· {data.homeStanding.group}</small>}</div>
                    <div className="mt-1 text-sm text-white/70">
                      {data.standingsSource === "cache"
                        ? tr("scrapedStandings")
                        : data.standingsSource === "curated"
                          ? tr("curatedStandings")
                          : data.standingsSource === "official" ? ({es:"Tabla oficial",en:"Official table",fr:"Classement officiel",it:"Classifica ufficiale"})[lang] : ({es:"Tabla todavía sin verificar para esta edición y fase",en:"Standings not yet verified for this edition and phase",fr:"Classement non vérifié pour cette édition et phase",it:"Classifica non verificata per questa edizione e fase"})[lang]}
                    </div>
                  </div>
                  <Link href={`/leagues/${data.competition.slug}`} className="text-sm font-semibold text-emerald-200 hover:text-emerald-100">
                    {tr("openLeague")}
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-white/5 text-white/70">
                      <tr>
                        <th className="px-4 py-3 text-left">#</th>
                        <th className="px-4 py-3 text-left">{tr("teamLabel")}</th>
                        {!isCuratedStandings ? <th className="px-3 py-3 text-right">PJ</th> : null}
                        <th className="px-4 py-3 text-right">PTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.standings.filter(row=>!row.group||!data.homeStanding?.group||row.group===data.homeStanding.group).map((row) => {
                        const isHighlighted =
                          row.teamId === data.match.home_team?.id || row.teamId === data.match.away_team?.id;
                        return (
                          <tr
                            key={row.teamId}
                            className={`border-t border-white/10 ${isHighlighted ? "bg-emerald-300/10" : ""}`}
                          >
                            <td className="px-4 py-3 text-white/80">{row.position}</td>
                            <td className="px-4 py-3">
                              <Link
                                href={teamHref(row.teamSlug, data.competition.slug) || "#"}
                                className="inline-flex items-center gap-2 font-semibold text-white hover:text-emerald-200"
                              >
                                <TeamCrest slug={row.teamSlug} name={row.team}/>{row.team}
                              </Link>
                            </td>
                            {!isCuratedStandings ? <td className="px-3 py-3 text-right">{row.pj}</td> : null}
                            <td className="px-4 py-3 text-right font-extrabold text-white">{row.pts}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section> });
  if (broadcasts.length) sections.push({ id: "tv", label: copy.tv, content: television });

  function team(side: "home" | "away") {
    const row = side === "home" ? match.home_team : match.away_team;
    const name = side === "home" ? home : away;
    const standing = side === "home" ? data.homeStanding : data.awayStanding;
    const href = teamHref(row?.slug, data.competition.slug);
    const slug = row?.slug === "argentina" && rugbyDiscipline(data.competition.slug) === "rugby-sevens" ? "argentina-7s" : row?.slug;
    const crest = <TeamLogo slug={slug} alt={name} size={42}/>;
    return <div className={`flex min-w-0 items-center gap-2 ${side === "away" ? "justify-end" : ""}`}>
      {side === "home" ? crest : null}
      <div className={`min-w-0 break-words ${side === "away" ? "text-right" : ""}`}>
        {href ? <Link href={href} className="text-sm font-bold text-white">{name}</Link> : <strong className="text-sm">{name}</strong>}
        {hasStandings && standing ? <div className="mt-1 text-xs text-white/65">#{standing.position} · PTS {standing.pts}</div> : null}
      </div>
      {side === "away" ? crest : null}
    </div>;
  }

  return (
    <PortalShell title={tr("matchDetails")}>
      <div className="rn-match-detail space-y-3">
        {error !== null ? <p className="rn-notice" role="status">{error || tr("unknownMatchError")}</p> : null}
        <section data-match-center-fixture className="rounded-md border border-white/15 bg-black/20 p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-white/70">
            <Link href={`/leagues/${data.competition.slug}`} className="flex items-center gap-2 font-semibold text-white">
              <LeagueLogo slug={data.competition.slug} alt={data.competition.name}/>
              {data.competition.name}
            </Link>
            <span>· {data.season.name}</span>
            {match.round != null ? <span>· {tr("round")} {match.round}</span> : null}
          </div>
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            {team("home")}
            <div className="rounded-md border border-white/15 bg-white/5 px-3 py-3 text-center">
              <div className="text-2xl font-black tracking-tight text-white" data-match-center-score>
                {isScheduledMatchStatus(match.status) ? "–" : `${match.home_score ?? "–"} – ${match.away_score ?? "–"}`}
              </div>
              <div className="mt-1 text-sm font-semibold text-white/80">
                {pending ? tv.window : ["LIVE", "HT", "extra-time", "shootout"].includes(live)
                  ? <LiveStatusBadge lang={lang} state={live} label={clockLabel}/> : clockLabel}
              </div>
              {!pending && contextLabel ? <div className="mt-1 text-xs uppercase tracking-[0.16em] text-white/55">{contextLabel}</div> : null}
            </div>
            {team("away")}
          </div>
          {match.status === "LIVE" || match.status === "HT" ? <div className="mt-2"><LiveFreshness
            status={match.status} updatedAt={match.updated_at}/></div> : null}
        </section>
        <MatchCenterTabs lang={lang} sections={sections}/>
      </div>
    </PortalShell>
  );
}
