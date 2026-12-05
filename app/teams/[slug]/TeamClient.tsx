"use client";
import {HIGHLIGHT_COPY} from "@/lib/highlightCopy";
import FixtureDayList from "@/app/components/FixtureDayList";
import {buildFixtureTimeline} from "@/lib/fixtureTimeline";
import {rugbyDiscipline} from "@/lib/headToHead";
import u from "@/app/components/fixtureBrowsing.module.css";
import PendingCalendar from "@/app/components/PendingCalendar";
import type {PendingProD2Fixture} from "@/lib/proD2CalendarData";
import {overlayAgendaObservation,observedMatchReading,isObservedLive,observedMatchState,observedSourceLabel,liveMinuteLabel} from "@/lib/livePresentation";
import LiveStatusBadge from "@/app/components/LiveStatusBadge";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useSearchParams} from "next/navigation";
import PortalShell from "@/app/components/PortalShell";
import TeamCrest from "@/app/components/TeamCrest";
import TeamSquads from "@/app/components/TeamSquads";
import PlayerUpdates from "@/app/components/PlayerUpdates";
import MatchBroadcastLink from "@/app/components/MatchBroadcastLink";
import BroadcastCountrySelect from "@/app/components/BroadcastCountrySelect";
import RecentForm from "@/app/components/RecentForm";
import {useBroadcastCountry} from "@/lib/useBroadcastCountry";
import {usePrefs} from "@/lib/usePrefs";
import {usePersonalization} from "@/lib/usePersonalization";
import {toggleSlug} from "@/lib/competitionPrefs";
import {getLeagueLogo} from "@/lib/assets";
import {getProD2Team} from "@/lib/proD2";
import {t} from "@/lib/i18n";
import ClubInformation, {type ClubStaff} from "@/app/components/ClubInformation";
import type {ClubInformation as Institution} from "@/lib/clubInformation";
import type {TeamSquad} from "@/lib/squads";
import type {PlayerUpdate} from "@/lib/playerUpdates";
import s from "@/app/agenda/daily.module.css";
type MatchStatus="NS"|"LIVE"|"HT"|"FT"|"CANC";
export type TeamPayload = {
  discipline: {selected:string;available:string[]};
  squads: TeamSquad[];
  institution: Institution|null;
  staff: ClubStaff|null;
  pendingFixtures: PendingProD2Fixture[];
  playerUpdates: PlayerUpdate[];
  positions: {competitionSlug:string;season:string;position:number;pts:number;sourceUrl:string;checkedAt:string}[];
  team: { id: number; name: string; slug: string | null };
  profile: {
    slug: string;
    displayName?: string;
    country?: string;
    city?: string;
    venue?: string;
    founded?: string;
    summary?: string;
    history?: string;
    colors?: string[];
  };
  countryProfile?: {
    key: string;
    name: string;
    summary: string;
    rugbyContext: string;
  } | null;
  stats: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    pointsFor: number;
    pointsAgainst: number;
    winRate: number;
    form: Array<"W" | "D" | "L">;
  };
  competitions: Array<{
    slug: string;
    name: string;
    region: string | null;
    seasons: string[];
  }>;
  recentMatches: Array<{
    source_url?:string|null;
    updated_at?:string|null;
    id: number;
    match_date: string;
    kickoff_time: string | null;
    status: MatchStatus;
    minute: number | null;
    home_score: number | null;
    away_score: number | null;
    home_team: { id: number; name: string; slug: string | null } | null;
    away_team: { id: number; name: string; slug: string | null } | null;
    competition: { name: string; slug: string; region: string | null } | null;
  }>;
  upcomingMatches: Array<{
    source_url?:string|null;
    updated_at?:string|null;
    id: number;
    match_date: string;
    kickoff_time: string | null;
    status: MatchStatus;
    minute: number | null;
    home_score: number | null;
    away_score: number | null;
    home_team: { id: number; name: string; slug: string | null } | null;
    away_team: { id: number; name: string; slug: string | null } | null;
    competition: { name: string; slug: string; region: string | null } | null;
  }>;
};

export default function TeamClient({slug,initialData=null}:{slug:string;initialData?:TeamPayload|null}){
 const searchParams=useSearchParams();const discipline=searchParams?.get("discipline")||"";
 const {lang,timeZone}=usePrefs();const {prefs,update}=usePersonalization();const {country,setCountry}=useBroadcastCountry(getProD2Team(slug)?"FR":"AR");
 const [data,setData]=useState<TeamPayload|null>(initialData),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const c={es:["Seguir club","Siguiendo","Últimos resultados","Próximos partidos","Datos del equipo","Resumen de los partidos disponibles","No hay encuentros disponibles.","No se pudo cargar la ficha.","Reintentar","Partidos","Ganados","Empatados","Perdidos","Puntos a favor / en contra","Competiciones"],en:["Follow team","Following","Recent results","Upcoming matches","Team information","Summary of available matches","No available matches.","Could not load this team.","Retry","Played","Won","Drawn","Lost","Points for / against","Competitions"],fr:["Suivre le club","Suivi","Derniers résultats","Prochains matchs","Informations du club","Résumé des matchs disponibles","Aucun match disponible.","Impossible de charger la fiche.","Réessayer","Joués","Victoires","Nuls","Défaites","Points pour / contre","Compétitions"],it:["Segui club","Seguito","Ultimi risultati","Prossime partite","Informazioni squadra","Riepilogo delle partite disponibili","Nessuna partita disponibile.","Impossibile caricare la squadra.","Riprova","Giocate","Vinte","Pareggiate","Perse","Punti fatti / subiti","Competizioni"]}[lang];
 useEffect(()=>{
  const controller=new AbortController();let timer:ReturnType<typeof setTimeout>,busy=false,interval=60000;
  const load=async()=>{if(controller.signal.aborted||busy)return;clearTimeout(timer);if(document.visibilityState==='hidden'){timer=setTimeout(()=>void load(),60000);return;}busy=true;
   try{const response=await fetch(`/api/teams/${encodeURIComponent(slug)}?discipline=${encodeURIComponent(discipline)}`,{signal:controller.signal,cache:'no-store'});if(!response.ok)throw Error();const body=await response.json() as TeamPayload;if(!body.team||!Array.isArray(body.recentMatches)||!Array.isArray(body.upcomingMatches))throw Error();const observedResponse=await fetch('/api/agenda?date='+new Date().toISOString().slice(0,10),{signal:controller.signal,cache:'no-store'});if(!observedResponse.ok)throw Error();const observed=await observedResponse.json();if(!Array.isArray(observed.entries))throw Error();body.recentMatches=body.recentMatches.map(m=>overlayAgendaObservation(m,observed.entries,m.competition?.slug));body.upcomingMatches=body.upcomingMatches.map(m=>overlayAgendaObservation(m,observed.entries,m.competition?.slug));if(!controller.signal.aborted){setData(previous=>{const old=new Map([...(previous?.recentMatches||[]),...(previous?.upcomingMatches||[])].map(m=>[m.id,m]));return {...body,recentMatches:body.recentMatches.map(m=>observedMatchReading(old.get(m.id),m)),upcomingMatches:body.upcomingMatches.map(m=>observedMatchReading(old.get(m.id),m))};});setError(false);interval=[...body.recentMatches,...body.upcomingMatches].some(m=>isObservedLive(observedMatchState(m.status,m.source_url)))?15000:60000;}}catch{if(!controller.signal.aborted)setError(true);interval=60000;}finally{busy=false;if(!controller.signal.aborted)timer=setTimeout(()=>void load(),interval);}
  };
  const foreground=()=>{if(document.visibilityState!=='hidden')void load();};
  void load();document.addEventListener('visibilitychange',foreground);window.addEventListener('focus',foreground);
  return()=>{controller.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',foreground);window.removeEventListener('focus',foreground);};
 },[slug,retry,discipline]);
 const title=(slug==="argentina-7s"||slug==="argentina"&&data?.discipline.selected==="rugby-sevens")?"Los Pumas 7s":slug==="argentina"?"Los Pumas":data?.profile.displayName||data?.team.name||t(lang,"teamLabel");
 const today=new Intl.DateTimeFormat("en-CA",{timeZone}).format(new Date());
 const toEntry=(m:TeamPayload["recentMatches"][number])=>({id:String(m.id),date:m.match_date,startsAt:m.kickoff_time?`${m.match_date}T${m.kickoff_time}Z`:null,status:observedMatchState(m.status,m.source_url)});
 const available=[...new Map([...(data?.recentMatches||[]),...(data?.upcomingMatches||[])].map(m=>[m.id,m])).values()];
 const future=buildFixtureTimeline({entries:available.map(toEntry),fromDate:today,timeZone});
 const results=buildFixtureTimeline({entries:available.map(toEntry),fromDate:today,timeZone,mode:"results"});
 const byId=new Map([...(data?.upcomingMatches||[]),...(data?.recentMatches||[])].map(m=>[String(m.id),m]));
 const nav={es:{upcoming:"Próximos partidos",results:"Resultados",squads:"Planteles",stats:"Estadísticas",leagues:"Competiciones",news:"Noticias",empty:"No hay próximos partidos registrados con fecha confirmada para este equipo.",coverage:"Calendario registrado · las fechas por confirmar se muestran aparte."},en:{upcoming:"Upcoming matches",results:"Results",squads:"Squads",stats:"Statistics",leagues:"Competitions",news:"News",empty:"No upcoming matches with a confirmed date are recorded for this team.",coverage:"Recorded fixtures · dates to be confirmed are shown separately."},fr:{upcoming:"Prochains matchs",results:"Résultats",squads:"Effectifs",stats:"Statistiques",leagues:"Compétitions",news:"Actualités",empty:"Aucun prochain match avec date confirmée n’est enregistré pour cette équipe.",coverage:"Calendrier enregistré · dates à confirmer indiquées séparément."},it:{upcoming:"Prossime partite",results:"Risultati",squads:"Rose",stats:"Statistiche",leagues:"Competizioni",news:"Notizie",empty:"Nessuna prossima partita con data confermata è registrata per questa squadra.",coverage:"Calendario registrato · date da confermare mostrate separatamente."}}[lang];
 const crestSlug=(teamSlug:string|null|undefined,competition?:string|null)=>teamSlug==="argentina"&&rugbyDiscipline(competition||"")==="rugby-sevens"?"argentina-7s":teamSlug;
 function fixture(m:TeamPayload["recentMatches"][number]){
  const start=m.kickoff_time?new Date(`${m.match_date}T${m.kickoff_time}Z`):null;
  const observedState=observedMatchState(m.status,m.source_url);
  const active=isObservedLive(observedState);
  const liveLabel=liveMinuteLabel(observedSourceLabel(m.status,m.source_url,lang)||(m.status==='HT'?({es:'Entretiempo',en:'Half-time',fr:'Mi-temps',it:'Intervallo'})[lang]:t(lang,'live')),observedState,m.minute);
  return <article data-match-id={m.id} className={`${s.matchRow} rn-league-match`} key={m.id}><div className={s.matchTime}><time>{start?new Intl.DateTimeFormat(lang,{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone}).format(start):m.status==="FT"?"—":t(lang,"tbd")}</time>{active?<LiveStatusBadge lang={lang} state={observedState} label={liveLabel}/>:<small>{observedSourceLabel(m.status,m.source_url,lang)||(m.status==="FT"?({es:"Final",en:"Final",fr:"Terminé",it:"Finale"})[lang]:m.status==="CANC"?t(lang,"cancelled"):m.status==="LIVE"||m.status==="HT"?t(lang,"live"):start&&start.getTime()<Date.now()?({es:"Resultado pendiente",en:"Result pending",fr:"Résultat en attente",it:"Risultato in attesa"})[lang]:({es:"Programado",en:"Scheduled",fr:"Programmé",it:"In programma"})[lang])}</small>}</div><Link className={s.fixture} href={`/matches/${m.competition?.slug}/${m.id}`}><span className={s.homeTeam}><span>{m.home_team?.name||"—"}</span><TeamCrest slug={crestSlug(m.home_team?.slug,m.competition?.slug)} name={m.home_team?.name}/></span><strong className={s.score}>{m.home_score!==null&&m.away_score!==null?<>{m.home_score}<i>–</i>{m.away_score}</>:<i>vs</i>}</strong><span className={s.awayTeam}><TeamCrest slug={crestSlug(m.away_team?.slug,m.competition?.slug)} name={m.away_team?.name}/><span>{m.away_team?.name||"—"}</span></span></Link><MatchBroadcastLink guideHref={`/agenda?date=${m.match_date}&event=match-${m.id}#match-${m.id}`} matchId={m.id} query={{competitionSlug:m.competition?.slug,home:m.home_team?.name,away:m.away_team?.name,startsAt:start?.toISOString(),country}}/></article>;
 }
 return <PortalShell advertisingPosition="after" title={title} subtitle={[data?.profile.city,data?.profile.country].filter(Boolean).join(" · ")}>
 <Link className="rn-share-page" href={`/?highlights=1&team=${encodeURIComponent(data?.team.slug||slug)}&discipline=${encodeURIComponent(data?.discipline.selected||"rugby-union")}`}>★ {HIGHLIGHT_COPY[lang].title}</Link>
 {error&&<p role="alert" className="rn-notice">{c[7]} <button onClick={()=>setRetry(n=>n+1)}>{c[8]}</button></p>}
 {!data?<p>{!error&&t(lang,"loading")}</p>:<>
 {data.discipline?.available.length>1&&<nav className="rn-league-tools" aria-label="Rugby"><span>Rugby:</span>{data.discipline.available.map(value=><Link key={value} aria-current={value===data.discipline.selected?"page":undefined} href={`/teams/${slug}?discipline=${value}`}>{value==="rugby-sevens"?"Seven":value==="rugby-union"?"XV":"League"}{value===data.discipline.selected?" ✓":""}</Link>)}</nav>}
 <div className="rn-league-tools"><TeamCrest slug={slug==="argentina"&&data.discipline.selected==="rugby-sevens"?"argentina-7s":slug} name={data.team.name} size={46}/><button aria-pressed={prefs.clubs.includes(slug)} onClick={()=>update({clubs:toggleSlug(prefs.clubs,slug)})}>★ {prefs.clubs.includes(slug)?c[1]:c[0]}</button><RecentForm form={data.stats.form} lang={lang}/><BroadcastCountrySelect value={country} onChange={setCountry}/></div>
 {!!data.positions?.length&&<div className="rn-team-positions">{data.positions.map(p=><p key={`${p.competitionSlug}:${p.season}`}><Link href={`/leagues/${p.competitionSlug}?season=${encodeURIComponent(p.season)}`}>#{p.position} · {p.pts} pts · {p.season} →</Link> <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer">↗</a></p>)}</div>}
 <nav className={u.contextNav} aria-label={title}>
  <a href="#team-upcoming">{nav.upcoming}</a><a href="#team-results">{nav.results}</a>
  {!!data.squads.length&&<a href="#team-squads">{nav.squads}</a>}<a href="#team-stats" onClick={()=>{const panel=document.getElementById("team-stats");if(panel instanceof HTMLDetailsElement)panel.open=true;}}>{nav.stats}</a><a href="#team-competitions">{nav.leagues}</a><Link href="/news">{nav.news}</Link>
 </nav>
 <section id="team-upcoming" className={u.upcomingSection} data-team-upcoming><header className={u.sectionHeader}><div><h2>{nav.upcoming}</h2><p>{nav.coverage}</p></div></header>
 {future.total?<FixtureDayList key={`${slug}:${data.discipline.selected}`} groups={future.groups} lang={lang} renderFixture={id=>{const m=byId.get(id);return m?fixture(m):null;}}/>:<p className={u.notice}>{nav.empty}</p>}
 </section>
 {!!data.pendingFixtures?.length&&<PendingCalendar fixtures={data.pendingFixtures}/>}
 <section id="team-results" className={u.upcomingSection}><header className={u.sectionHeader}><h2>{c[2]}</h2></header><FixtureDayList key={`results:${slug}:${data.discipline.selected}`} groups={[...results.groups].reverse()} lang={lang} renderFixture={id=>{const m=byId.get(id);return m?fixture(m):null;}}/></section>
 <ClubInformation institution={data.institution||null} staff={data.staff||null}/><div id="team-squads"><TeamSquads squads={data.squads||[]}/></div><PlayerUpdates updates={data.playerUpdates||[]}/>
 <details className="rn-panel"><summary><strong>{c[4]}</strong> ⌄</summary><p>{data.profile.summary}</p><dl className="rn-player-facts">{[[t(lang,"venue"),data.profile.venue],[t(lang,"founded"),data.profile.founded],[t(lang,"city"),data.profile.city],[t(lang,"country"),data.profile.country],[t(lang,"colors"),data.profile.colors?.join(", ")]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{data.profile.history&&<p>{data.profile.history}</p>}{data.countryProfile&&<><h3>{data.countryProfile.name}</h3><p>{data.countryProfile.summary}</p><p>{data.countryProfile.rugbyContext}</p></>}</details>
 <details id="team-stats" className="rn-panel"><summary><strong>{c[5]}</strong> ⌄</summary><dl className="rn-player-facts">{[[c[9],data.stats.played],[c[10],data.stats.won],[c[11],data.stats.drawn],[c[12],data.stats.lost],[c[13],`${data.stats.pointsFor} / ${data.stats.pointsAgainst}`]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>
 <section id="team-competitions" className="rn-panel"><h2>{c[14]}</h2>{data.competitions.map(comp=><div className="rn-directory-row" key={comp.slug}><img src={getLeagueLogo(comp.slug)} alt="" width={24} height={24}/><div><Link href={`/leagues/${comp.slug}`}>{comp.name} →</Link><small>{comp.region} · {comp.seasons.join(", ")}</small></div></div>)}</section>
 </>}
 </PortalShell>;
}
