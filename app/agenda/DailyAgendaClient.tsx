"use client";
import {isObservedLive,liveMinuteLabel,observedSourceLabel} from "@/lib/livePresentation";
import AgendaCalendar from "./AgendaCalendar";
import {relativeAgendaDay} from "@/lib/agendaCalendar";
import CompetitionGroup from "@/app/components/CompetitionGroup";
import {AGENDA_CREST_SIZE,competitionGroupKey,competitionRuns,matchesCompetition} from "@/lib/agendaCompetition";
import FixtureDayList from "@/app/components/FixtureDayList";
import {buildFixtureTimeline,agendaSurfaceState} from "@/lib/fixtureTimeline";
import u from "@/app/components/fixtureBrowsing.module.css";
import {isAgendaDate} from "@/lib/dailyAgenda";
import {isLiveDataDelayed,preferNewerReading} from "@/lib/liveRefresh";

import {rugbyDiscipline} from "@/lib/headToHead";
import Link from "next/link";
import { EditorialLinks } from "@/app/components/editorial/EditorialFooter";
import SiteHeader from "@/app/components/SiteHeader";
import AdvertisingPlacement from "@/app/components/AdvertisingPlacement";
import CompetitionSidebar from "@/app/components/CompetitionSidebar";
import BroadcasterLogo from "@/app/components/BroadcasterLogo";
import TeamCrest from "@/app/components/TeamCrest";
import RugbyBall from "@/app/components/RugbyBall";
import LiveStatusBadge from "@/app/components/LiveStatusBadge";
import ProgrammeChannels from "@/app/components/ProgrammeChannels";
import {dailyBroadcastQuery,getInternationalMatchBroadcasts} from "@/lib/internationalBroadcasts";
import {useMatchHighlights,type HighlightStore} from "@/lib/useMatchHighlights";
import {HIGHLIGHT_COPY} from "@/lib/highlightCopy";
import {highlightIdentity} from "@/lib/matchHighlights";
import MatchHighlightControl from "@/app/components/MatchHighlightControl";
import HighlightPreferences from "@/app/components/HighlightPreferences";
import hs from "@/app/components/matchHighlights.module.css";
import {usePersonalization} from "@/lib/usePersonalization";
import { useEffect, useRef, useState } from "react";
import { getLeagueLogo } from "@/lib/assets";
import { agendaCalendar, type AgendaEvent } from "@/lib/agenda";
import { dailyEntryDate, dailyEntryState, matchesForAgendaDate, shiftAgendaDate, type DailyAgendaData, type DailyEntry } from "@/lib/dailyAgenda";
import {agendaClockDelay,agendaDateUrl,agendaToday,selectedAgendaDate} from "@/lib/agendaNavigation";
import { trackProductEvent } from "@/lib/analytics";
import { buildTimeZoneOptions } from "@/lib/timeZones";
import { getDateLocale } from "@/lib/dateLocale";
import { usePrefs, type Lang } from "@/lib/usePrefs";
import { DAILY_COPY } from "./dailyCopy";
import s from "./daily.module.css";


function Glyph({name,filled=false}:{name:"star"|"left"|"right"|"calendar"|"search"|"tv"|"share"|"refresh"|"ball"|"bookmark";filled?:boolean}) {
  const paths = {bookmark:"M6 3h12v18l-6-4-6 4V3Z",star:"m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z",left:"m14 6-6 6 6 6",right:"m10 6 6 6-6 6",calendar:"M7 3v4m10-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z",search:"m20 20-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",tv:"M8 3l4 4 4-4M3 8h18v12H3Z",share:"M12 16V3m-5 5 5-5 5 5M5 13v7h14v-7",refresh:"M20 7v5h-5M20 12a8 8 0 1 0-2 6",ball:"M4 20C0 6 6 0 20 4c4 14-2 20-16 16Zm3-3L17 7m-7 3 4 4m-2-6 4 4m-8 0 4 4"};
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
function Crest({slug,league=false,name}:{slug?:string;league?:boolean;name:string}) {
  const src=getLeagueLogo(slug);
  const [failedSource,setFailedSource]=useState<string|null>(null);
  if (!league) return <TeamCrest slug={slug} name={name} size={AGENDA_CREST_SIZE}/>;
  const fallback=src==="/icons/rugby-ball.svg"||failedSource===src;
  return <span className={s.crest} aria-hidden="true" data-crest-surface={src==="/team-logos/stormers.png"?"dark":undefined}>{!fallback?<img key={src} src={src} alt="" width={26} height={26} ref={img=>{if(img?.complete&&img.naturalWidth===0)setFailedSource(src);}} onError={()=>setFailedSource(src)}/>:<Glyph name="ball"/>}</span>;
}
function ProviderMark({id,name}:{id:string;name:string}) {return <BroadcasterLogo id={id} name={name}/>;}

type AgendaViewContext = {
  c: typeof DAILY_COPY[Lang]; timeZone:string; now:number; highlights:HighlightStore;highlightOnly:boolean;
  formatDay:(day:string,full?:boolean)=>string; formatTime:(entry:DailyEntry)=>string;
  statusLabel:(entry:DailyEntry)=>string;lang:Lang; isSaved:(entry:DailyEntry)=>boolean;
  toggleSaved:(entry:DailyEntry)=>void; calendar:(entry:DailyEntry)=>void;
  share:(entry:DailyEntry)=>Promise<void>;
};

function Watch({entry,context}:{entry:DailyEntry;context:AgendaViewContext}){
    const {c,calendar,share,lang}=context;
    const providers=getInternationalMatchBroadcasts(dailyBroadcastQuery(entry));
    return <details className={s.watch} onToggle={event=>{if(event.currentTarget.open)trackProductEvent("watch_options_open",{match_id:entry.matchId || entry.id,competition:entry.competitionSlug || "editorial"});}}>
      <summary aria-label={`${c.tv}: ${entry.home} – ${entry.away || ""}. ${providers.map(p=>p.name).join(", ") || c.tvPending}`}><span className={s.broadcastMarks}>{providers.length?providers.map(provider=><ProviderMark key={provider.id} id={provider.id} name={provider.name}/>):<><Glyph name="tv"/><span>{c.tvPending}</span></>}</span><span className={s.chevron} aria-hidden="true">⌄</span></summary>
      <div className={s.watchPanel}><strong>{c.tv} · {c.international}</strong>
        {!providers.length?<p>{c.noInternationalTv}</p>:<>{providers.map(provider=><div key={provider.id} className={s.provider}><span><ProviderMark id={provider.id} name={provider.name}/><b>{provider.name}</b></span>{provider.evidence.map((evidence,index)=><div className={s.broadcastEvidence} key={index}>
          <strong>{new Intl.DisplayNames([getDateLocale(lang)],{type:"region"}).of(evidence.country) || evidence.country} ({evidence.country})</strong>
          <span>{c.source}: {evidence.sourceUrl?<a href={evidence.sourceUrl} target="_blank" rel="noopener noreferrer">{evidence.sourceName} ↗</a>:evidence.sourceName}</span>
          <span>{evidence.dateKind==="checked"?c.verifiedOn:c.publishedOn}: <time dateTime={evidence.checkedAt}>{new Intl.DateTimeFormat(getDateLocale(lang),{dateStyle:"medium",timeZone:"UTC"}).format(new Date(evidence.checkedAt))}</time></span>
          {evidence.href&&<a href={evidence.href} target="_blank" rel="noopener noreferrer" onClick={()=>trackProductEvent("watch_provider_click",{provider_id:provider.id,event_id:entry.id,link_type:evidence.linkType || "channel"})}>{evidence.linkType==="event"?c.direct:evidence.linkType==="platform"?c.platform:c.channel} ↗</a>}
        </div>)}</div>)}<p>{c.tvNote}</p></>}
        <div className={s.watchActions}>{entry.startsAt&&<button onClick={()=>calendar(entry)}><Glyph name="calendar"/>{c.calendar}</button>}<button onClick={()=>void share(entry)}><Glyph name="share"/>{c.share}</button></div>
      </div>
    </details>;
  }
function MatchRow({entry,withDate=false,featured=false,context}:{entry:DailyEntry;withDate?:boolean;featured?:boolean;context:AgendaViewContext}){
    const {c,isSaved,toggleSaved,formatDay,formatTime,statusLabel,timeZone,calendar,now,lang}=context;
    const state=dailyEntryState(entry,now);
    const active=isObservedLive(state);
    const highlighted=context.highlights.decisions.get(highlightIdentity(entry))?.selected;
    const fixture=<><span className={s.homeTeam}><span>{entry.home}</span><Crest slug={entry.homeSlug} name={entry.home}/></span><strong className={`${s.score} ${active?s.liveScore:""}`}>{entry.homeScore!=null&&entry.awayScore!=null?<>{entry.homeScore}<i>–</i>{entry.awayScore}</>:<i>vs</i>}</strong><span className={s.awayTeam}><Crest slug={entry.awaySlug} name={entry.away || ""}/><span>{entry.away}</span></span></>;
    return <article data-live-row={active||undefined} id={featured?`featured-${entry.id}`:entry.id} className={`${s.matchRow} ${active?s.liveRow:""} ${highlighted?hs.emphasized:""}`}>
      <button className={`${s.star} ${isSaved(entry)?s.saved:""}`} title={isSaved(entry)?c.unsave:c.save} aria-label={`${isSaved(entry)?c.unsave:c.save}: ${entry.home} ${entry.away || ""}`} aria-pressed={isSaved(entry)} onClick={()=>toggleSaved(entry)}><Glyph name="bookmark" filled={isSaved(entry)}/></button>
      <div className={s.matchTime}><MatchHighlightControl entry={entry} store={context.highlights} lang={lang} hideOnRemove={featured||context.highlightOnly}/>{withDate&&<span className={s.smallDate}>{formatDay(dailyEntryDate(entry,timeZone))}</span>}<time dateTime={entry.startsAt || entry.date}>{formatTime(entry)}</time>{active?<LiveStatusBadge lang={lang} state={state} label={statusLabel(entry)}/>:<span title={state==="pending"?c.noResult:undefined}>{statusLabel(entry)}</span>}{isLiveDataDelayed(entry.status,entry.updatedAt,now)&&<small className="rn-live-delayed" title={entry.updatedAt||undefined}>{({es:"Datos demorados",en:"Delayed data",fr:"Données retardées",it:"Dati in ritardo"})[lang]}</small>}</div>
      {entry.matchId&&entry.competitionSlug?<Link className={s.fixture} title={c.details} href={`/matches/${entry.competitionSlug}/${entry.matchId}`} onClick={()=>trackProductEvent("match_open",{match_id:entry.matchId!,competition:entry.competitionSlug!})}>{fixture}</Link>:<div className={s.fixture}>{fixture}</div>}
      <Watch entry={entry} context={context}/>
      <button className={s.calendar} disabled={!entry.startsAt} title={c.calendar} aria-label={`${c.calendar}: ${entry.home} ${entry.away || ""}`} onClick={()=>calendar(entry)}><Glyph name="calendar"/></button>
    </article>;
  }


export default function DailyAgendaClient({initialData,initialDate,serverToday,explicitDate=false,initialEventId,fullCalendar=false}:{initialData:DailyAgendaData;initialDate:string;serverToday:string;explicitDate?:boolean;initialEventId?:string;fullCalendar?:boolean}) {
  const {lang,timeZone,mounted,setTZEverywhere} = usePrefs();
  const c = DAILY_COPY[lang];
  const {prefs}=usePersonalization();
  const locale = getDateLocale(lang);
  const [data,setData] = useState(initialData);
  const [chosenDate,setDate] = useState(initialDate);
  const [followToday,setFollowToday] = useState(!explicitDate&&!initialEventId);
  const [filter,setFilter] = useState("all");
  const [highlightOnly,setHighlightOnly]=useState(false);
  const [teamFilter,setTeamFilter]=useState("");const [disciplineFilter,setDisciplineFilter]=useState("");
  useEffect(()=>{if(!mounted)return;const params=new URL(location.href).searchParams;if(params.get("highlights")==="1"){setHighlightOnly(true);setCompetition(params.get("competition")||"");setTeamFilter(params.get("team")||"");const discipline=params.get("discipline");if(discipline==="rugby-union"||discipline==="rugby-sevens"||discipline==="rugby-league")setDisciplineFilter(discipline);}},[mounted]);
  const [region,setRegion] = useState("all");
  const [competition,setCompetition] = useState("");
  const [query,setQuery] = useState("");
  const [saved,setSaved] = useState<string[]>([]);
  const [showFeatured,setShowFeatured] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const [refresh,setRefresh] = useState(0);
  const [toast,setToast] = useState("");
  const [now,setNow] = useState(Date.parse(initialData.checkedAt));
  const request = useRef(0);
  const highlights=useMatchHighlights(data.entries,data.highlightFacts||[],prefs,now);
  const today = mounted ? agendaToday(now,timeZone) : serverToday;
  const date = selectedAgendaDate(chosenDate,today,followToday);
  useEffect(()=>{
    let timer: number;
    function tick() {
      window.clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      timer = window.setTimeout(tick, agendaClockDelay(current));
    }
    tick();
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  },[]);
  useEffect(()=>{
    try {const value:unknown=JSON.parse(localStorage.getItem("rn:agenda-saved") || "[]");if(Array.isArray(value))setSaved(value.filter((id):id is string=>typeof id==="string"));}catch{}
  },[]);
  useEffect(()=>{
    if(!mounted)return;
    const keepFocus=initialEventId && new URL(location.href).searchParams.has("event");
    const event = keepFocus ? initialData.entries.find(item=>item.id===initialEventId || item.editorial?.id===initialEventId) : undefined;
    if (!event) return;
    const eventDate = dailyEntryDate(event,timeZone);
    setFollowToday(false);
    setDate(eventDate);
    const url = new URL(location.href);
    url.searchParams.set("date",eventDate);
    history.replaceState(null,"",url);
  },[mounted,timeZone,initialData,initialEventId]);
  const livePolling=data.entries.some(e=>isObservedLive(dailyEntryState(e,now))&&dailyEntryDate(e,timeZone)===date);
  // Background refresh never replaces a failed request with an empty success.
  useEffect(()=>{
    if(!mounted)return;
    const controller = new AbortController();
    const id=++request.current;
    let disposed=false;
    const load = async()=>{
      setBusy(true);setError(false);
      try {
        const response=await fetch(`/api/agenda?date=${date}`,{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error("Agenda unavailable");
        const result=await response.json() as DailyAgendaData;
        if(!Array.isArray(result.entries))throw new Error("Invalid agenda");
        if(id===request.current && !disposed)setData(previous=>{
          const latest=new Map(previous.entries.filter(entry=>entry.matchId).map(entry=>[entry.matchId,entry]));
          return {...result,entries:result.entries.map(entry=>entry.matchId?preferNewerReading(latest.get(entry.matchId),entry,row=>row.updatedAt):entry)};
        });
      }catch{if(!controller.signal.aborted && id===request.current && !disposed)setError(true);}
      finally{if(id===request.current && !disposed)setBusy(false);}
    };
    let timer:ReturnType<typeof setTimeout>;
    let inFlight=false;
    const poll=async()=>{
      if(inFlight||disposed)return;
      clearTimeout(timer);
      inFlight=true;
      if(document.visibilityState!=="hidden")await load();
      inFlight=false;
      if(!disposed)timer=setTimeout(()=>void poll(),livePolling?15000:60000);
    };
    const visible=()=>{if(document.visibilityState!=="hidden")void poll();};
    document.addEventListener("visibilitychange",visible);
    void poll();
    return()=>{disposed=true;controller.abort();clearTimeout(timer);document.removeEventListener("visibilitychange",visible);};
  },[date,refresh,mounted,livePolling]);

  const formatDay=(day:string,full=false)=>new Intl.DateTimeFormat(locale,{weekday:full?"long":"short",day:"numeric",month:full?"long":"short",year:full?"numeric":undefined,timeZone:"UTC"}).format(new Date(`${day}T12:00:00Z`));
  const formatTime=(entry:DailyEntry)=>entry.startsAt ? new Intl.DateTimeFormat(locale,{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone}).format(new Date(entry.startsAt)) : c.unknownTime;
  const isSaved=(entry:DailyEntry)=>saved.includes(entry.id) || !!entry.editorial && saved.includes(entry.editorial.id);
  const matchesFilter=(entry:DailyEntry)=>{
    if(!matchesCompetition(entry,competition))return false;
    if(entry.competitionSlug && prefs.hidden.includes(entry.competitionSlug))return false;
    if(filter==="following" && !prefs.leagues.includes(entry.competitionSlug || "") && !prefs.clubs.includes(entry.homeSlug || "") && !prefs.clubs.includes(entry.awaySlug || ""))return false;
    if(region==="pumas" && entry.homeSlug!=="argentina" && entry.awaySlug!=="argentina")return false;
    if(region==="argentina" && entry.region!=="argentina")return false;
    if(region==="international" && entry.region!=="international")return false;
    const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    if(query && !normalize(`${entry.home} ${entry.away || ""} ${entry.competition} ${getInternationalMatchBroadcasts(dailyBroadcastQuery(entry)).map(p=>p.name).join(" ")}`).includes(normalize(query)))return false;
    const state=dailyEntryState(entry,now);
    if(filter==="live" && !isObservedLive(state))return false;
    if(filter==="upcoming" && state!=="NS")return false;
    if(filter==="finished" && state!=="FT")return false;
    if(filter==="saved" && !isSaved(entry))return false;
    if(teamFilter&&entry.homeSlug!==teamFilter&&entry.awaySlug!==teamFilter)return false;
    if(disciplineFilter&&rugbyDiscipline(entry.competitionSlug||"")!==disciplineFilter)return false;
    if(highlightOnly&&!highlights.decisions.get(highlightIdentity(entry))?.selected)return false;
    return true;
  };
  const dayMatches=matchesForAgendaDate(data.entries,date,timeZone);
  const matches=dayMatches.filter(matchesFilter);
  const shows=data.entries.filter(entry=>entry.kind==="show" && dailyEntryDate(entry,timeZone)===date);
  const groups = competitionRuns(matches, prefs.leagues);
  const featured=data.entries.filter(matchesFilter).filter(entry=>entry.kind==="match"&&highlights.decisions.get(highlightIdentity(entry))?.selected&&dailyEntryDate(entry,timeZone)>=date&&dailyEntryDate(entry,timeZone)<=shiftAgendaDate(date,7));
  const activeFilters=Boolean(teamFilter||disciplineFilter||highlightOnly||filter!=="all"||query||competition||region!=="all"||(dayMatches.length>0&&prefs.hidden.length));
  const dayState=agendaSurfaceState({busy,error,visible:matches.length,filtered:activeFilters});
  const nextTimeline=buildFixtureTimeline({entries:data.entries.filter(matchesFilter),fromDate:date,timeZone,includeFromDate:false});
  const entriesById=new Map(data.entries.map(entry=>[entry.id,entry]));
  const recentDay=data.entries.filter(entry=>entry.kind==="match" && entry.status==="FT" && dailyEntryDate(entry,timeZone)<date).map(entry=>dailyEntryDate(entry,timeZone)).sort().at(-1);
  const reset=()=>{setQuery("");setCompetition("");setRegion("all");setFilter("all");setHighlightOnly(false);setTeamFilter("");setDisciplineFilter("");const url=new URL(location.href);for(const key of ["highlights","team","competition","discipline"])url.searchParams.delete(key);history.replaceState(null,"",url);};
  function toggleSaved(entry:DailyEntry){
    const next=isSaved(entry) ? saved.filter(id=>id!==entry.id && id!==entry.editorial?.id) : [...saved,entry.id];
    setSaved(next);try{localStorage.setItem("rn:agenda-saved",JSON.stringify(next));}catch{}
    trackProductEvent("agenda_favorite",{event_id:entry.id,saved:next.includes(entry.id)?1:0});
  }
  function shareUrl(entry:DailyEntry){return `${location.origin}/agenda?date=${dailyEntryDate(entry,timeZone)}&event=${encodeURIComponent(entry.id)}#${entry.id}`;}
  function calendar(entry:DailyEntry){
    if(!entry.startsAt)return;
    const event:AgendaEvent={id:entry.id,title:entry.away?`${entry.home} vs ${entry.away}`:entry.home,competition:entry.competition,kind:entry.kind,region:entry.region,startsAt:entry.startsAt,providers:entry.providers,source:entry.editorial?.source || "RugbyNOW",sourceDate:entry.editorial?.sourceDate || entry.date,transmissionPending:entry.transmissionPending};
    const url=URL.createObjectURL(new Blob([agendaCalendar(event,shareUrl(entry))],{type:"text/calendar;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=`${entry.id}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    trackProductEvent("agenda_calendar_export",{event_id:entry.id});
  }
  async function share(entry:DailyEntry){try{await navigator.clipboard.writeText(shareUrl(entry));setToast(c.copied);}catch{setToast(c.copyFailed);}}
  function statusLabel(entry:DailyEntry){const state=dailyEntryState(entry,now);const sourceLabel=observedSourceLabel(entry.status,entry.sourceUrl,lang);if(sourceLabel)return liveMinuteLabel(sourceLabel,state,entry.minute);const label=state==='FT'?c.final:state==='HT'?c.halfTime:isObservedLive(state)?c.live:state==='CANC'?c.cancelled:state==='pending'?c.pending:c.scheduled;return liveMinuteLabel(label,state,entry.minute);}
  function chooseDate(next:string,follow=false){
    if(follow){const current=Date.now();setNow(current);next=agendaToday(current,timeZone);}
    if(!isAgendaDate(next))return;
    history.replaceState(null,"",agendaDateUrl(location.href,follow ? null : next));setFollowToday(follow);setDate(next);
  }
  const relativeDay=relativeAgendaDay(date,today);
  const relativeLabel=relativeDay==='date'?formatDay(date):({es:{yesterday:'Ayer',today:'Hoy',tomorrow:'Mañana'},en:{yesterday:'Yesterday',today:'Today',tomorrow:'Tomorrow'},fr:{yesterday:'Hier',today:'Aujourd’hui',tomorrow:'Demain'},it:{yesterday:'Ieri',today:'Oggi',tomorrow:'Domani'}})[lang][relativeDay];
  const heading = fullCalendar ? c.agenda : date === today ? c.todayMatches : c.selectedDay;
  function renderCompetition(entries: DailyEntry[], upcoming = false) {
    const first = entries[0];
    return <CompetitionGroup key={competitionGroupKey(first)} className={upcoming ? s.upcomingCompetition : s.competition}
      name={first.competition} slug={first.competitionSlug} season={first.season} discipline={first.discipline}
      count={entries.length} lang={lang}>{entries.map(entry=><MatchRow key={entry.id} entry={entry} context={view}/>)}</CompetitionGroup>;
  }
  const view:AgendaViewContext={c,lang,timeZone,now,formatDay,formatTime,statusLabel,isSaved,toggleSaved,calendar,share,highlights,highlightOnly};
  return <div className={`${s.page} ${prefs.density==="comfortable"?"rn-comfortable":""}`}>
    <SiteHeader/>
    <main className={`${s.main} rn-sports-main`}>
      <div className={`${s.titleRow} ${!fullCalendar?s.todayHeading:""}`}><div><h1>{heading}</h1>{!fullCalendar&&<time data-agenda-date dateTime={date} aria-live="polite">{formatDay(date,true)}</time>}</div><div className={s.update}><span className={`${s.dot} ${data.source==="snapshot"?s.backupDot:""}`}/><span>{data.source==="snapshot"?c.backup:c.checked}<time dateTime={data.source==="snapshot"?data.snapshotAt:data.checkedAt}>{new Intl.DateTimeFormat(locale,{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone}).format(new Date(data.source==="snapshot"?data.snapshotAt:data.checkedAt))}</time></span><button onClick={()=>setRefresh(value=>value+1)} aria-label={c.retry} disabled={busy}><Glyph name="refresh"/></button></div></div>
      <div className={`${s.layout} rn-sports-grid`}>
        <CompetitionSidebar selected={competition} pumasSelected={region==="pumas"} onSelect={slug=>{setTeamFilter("");setDisciplineFilter("");setCompetition(competition===slug?"":slug);setRegion("all");}} onPumas={()=>{setRegion(region==="pumas"?"all":"pumas");setCompetition("");}}/>
        <div className={`${s.content} rn-sports-content`}>
          <section className={s.board} aria-label={c.agenda}>
            <div className={s.dateBar} data-agenda-day-controls>
              <button className={s.dayArrow} aria-label={c.previous} disabled={date==="0001-01-01"} onClick={()=>chooseDate(shiftAgendaDate(date,-1))}><Glyph name="left"/></button>
              <button className={s.todayButton} aria-pressed={followToday} onClick={()=>chooseDate(today,true)}>{c.today}</button>
              <div className={s.dateContext}><strong data-agenda-relative aria-live="polite">{relativeLabel}</strong>{fullCalendar&&<time data-agenda-date dateTime={date}>{formatDay(date,true)}</time>}</div>
              <AgendaCalendar date={date} today={today} lang={lang} recordedDays={data.entries.filter(entry=>entry.kind==="match").map(entry=>dailyEntryDate(entry,timeZone))} onChoose={chooseDate}/>
              <button className={s.dayArrow} aria-label={c.next} disabled={date==="9999-12-31"} onClick={()=>chooseDate(shiftAgendaDate(date,1))}><Glyph name="right"/></button>
            </div>
            <div className={u.controlDeck}><details data-date-navigation className={u.optionalControls} open={fullCalendar||undefined}><summary>{c.exploreDates}</summary>
            <div className={s.quickDates}>
              <label className={s.calendarInput}>{c.chooseDate} <input type="date" value={date} onChange={event=>{if(event.target.value)chooseDate(event.target.value);}}/></label>
              <label className={s.zone}><span>{c.timeZone}</span><select aria-label={c.timeZone} value={timeZone} onChange={event=>setTZEverywhere(event.target.value)}>{buildTimeZoneOptions(timeZone).map(option=><option key={option.value} value={option.value}>{option.long}</option>)}</select></label>
            </div>
            </details><details data-fixture-filters className={u.optionalControls}><summary>{c.searchAndFilter}{activeFilters?" · ●":""}</summary><div className={s.filters}><div className={s.statusTabs}>{[["all",c.all],["live",c.live],["upcoming",c.upcoming],["finished",c.finished],["saved",c.saved],["following",lang==="es"?"Siguiendo":lang==="fr"?"Suivis":lang==="it"?"Seguiti":"Following"]].map(([value,label])=><button key={value} aria-pressed={filter===value} className={filter===value?s.activeTab:""} onClick={()=>setFilter(value)}>{value==="live"&&<span className={s.liveDot}/>}{value==="saved"&&<Glyph name="star"/>}{label}{value==="live"&&<small>{dayMatches.filter(entry=>isObservedLive(dailyEntryState(entry,now))).length}</small>}</button>)}</div><label className={s.search}><Glyph name="search"/><input type="search" value={query} placeholder={c.search} aria-label={c.search} onChange={event=>setQuery(event.target.value)}/></label></div>
            <div className={s.minorFilters}><label><span className={s.srOnly}>{c.allRegions}</span><select aria-label={c.allRegions} value={region} onChange={event=>{setRegion(event.target.value);setCompetition("");}}><option value="all">{c.allRegions}</option><option value="argentina">{c.argentina}</option><option value="international">{c.international}</option><option value="pumas">Los Pumas</option></select></label><span>{matches.length} {matches.length===1?c.match:c.matches}{busy&&<small className={s.loading} role="status"><RugbyBall spinning small/>{c.loading}</small>}</span>{featured.length>0&&<button className={s.featuredToggle} aria-expanded={showFeatured} aria-controls="agenda-featured" onClick={()=>setShowFeatured(value=>!value)}><Glyph name="star"/>{showFeatured?c.hideFeatured:c.showFeatured}<span aria-hidden="true">{showFeatured?"−":"+"}</span></button>}</div>
            </details></div>
            <HighlightPreferences store={highlights} lang={lang} only={highlightOnly} onOnly={setHighlightOnly} onReset={reset} scope={teamFilter?(data.entries.find(e=>e.homeSlug===teamFilter)?.home||data.entries.find(e=>e.awaySlug===teamFilter)?.away||teamFilter):competition?data.entries.find(e=>e.competitionSlug===competition)?.competition:undefined}/>
            {featured.length>0&&<section id="agenda-featured" className={s.featuredPanel} aria-label={c.featuredTitle} hidden={!showFeatured}><div className={s.sectionTitle}><h2>★ {c.featuredTitle}</h2><small>{HIGHLIGHT_COPY[lang].listHint}</small></div>{featured.map(entry=><MatchRow key={`featured-${entry.id}`} entry={entry} withDate featured context={view}/>)}</section>}
            {error&&<div className={s.error} role="alert">{c.error}<button onClick={()=>setRefresh(value=>value+1)}>{c.retry}</button></div>}
            <div className={s.tableLabels}><span/><span>{c.time}</span><span>{c.teams}</span><span>{c.tv}</span><span/></div>
            {groups.length?groups.map(entries=>renderCompetition(entries)):<div className={u.emptyState} data-agenda-state={dayState}>
              <RugbyBall spinning={dayState==="loading"} small={dayState!=="empty"}/>
              <h3>{dayState==="error"?c.unavailable:dayState==="loading"?c.loading:dayState==="filtered"?c.filteredEmpty:date===today?c.emptyToday:c.empty}</h3>
              <p>{dayState==="error"?c.retainedHint:dayState==="filtered"?c.filteredHint:dayState==="loading"?c.loadingHint:c.emptyHint}</p>
              {dayState==="filtered"&&<button className={u.action} onClick={reset}>{c.reset}</button>}
              {dayState==="error"&&<button className={u.action} onClick={()=>setRefresh(value=>value+1)}>{c.retry}</button>}
              {dayState==="empty"&&recentDay&&<button className={u.textAction} onClick={()=>{reset();chooseDate(recentDay);}}>{c.recent} · {formatDay(recentDay)} →</button>}
            </div>}
          </section>
          <section className={u.upcomingSection} aria-labelledby="upcoming-heading" data-home-upcoming>
            <header className={u.sectionHeader}><div><h2 id="upcoming-heading">{c.nextMatches}</h2><p>{activeFilters?c.filteredHint:c.upcomingHint}</p></div>{!fullCalendar&&<Link className="rn-calendar-link" href="/agenda">{({es:"Ver calendario completo",en:"Open full calendar",fr:"Voir tout le calendrier",it:"Apri il calendario completo"})[lang]} →</Link>}</header>
            {nextTimeline.total>0?<FixtureDayList key={date} initialDays={fullCalendar?5:2} groups={nextTimeline.groups} lang={lang} renderFixture={id=>{const entry=entriesById.get(id);return entry?<MatchRow key={id} entry={entry} context={view}/>:null;}} renderDay={ids=>competitionRuns(ids.flatMap(id=>entriesById.get(id)||[])).map(entries=>renderCompetition(entries,true))}/>:error?<p role="status" className={u.notice}>{c.unavailable}</p>:busy?<p role="status" className={u.notice}>{c.loading}</p>:activeFilters?<p className={u.notice}>{c.filteredEmpty}</p>:<FixtureDayList groups={[]} lang={lang} renderFixture={()=>null}/>}
          </section>
          <AdvertisingPlacement placement="leaderboard"/>
          {prefs.guides&&shows.length>0&&<details className={s.programmes}><summary><Glyph name="tv"/><strong>{c.programmes}</strong><span>{shows.length}</span><small>{c.editorial} · 15–22 OCT</small><span>⌄</span></summary><div className={s.programmeList}>{shows.map(entry=><article key={entry.id} id={entry.id} className={s.showRow}><time dateTime={entry.startsAt!}>{formatTime(entry)}</time><div><strong>{entry.home}</strong><span>{entry.competition}</span></div><ProgrammeChannels providers={entry.providers} eventId={entry.id} lang={lang}/><button title={c.calendar} aria-label={`${c.calendar}: ${entry.home}`} onClick={()=>calendar(entry)}><Glyph name="calendar"/></button></article>)}</div><p className={s.programmeNote}>{c.guideNote}</p></details>}
          <p className={s.coverage}>{c.coverage}</p>
          <footer className={s.footer}><b>RUGBYNOW</b><EditorialLinks lang={lang}/><Link href="/about">{c.about}</Link><Link href="/privacy">{c.privacy}</Link><a href={`mailto:lopresttivito@gmail.com?subject=RugbyNOW%20${encodeURIComponent(date)}`}>{c.contact}</a></footer>
        </div>
        <aside className="rn-ad-rail"><AdvertisingPlacement placement="rail"/></aside>
      </div>
      {toast&&<div role="status" className={s.toast}>{toast}<button aria-label={c.close} onClick={()=>setToast("")}>×</button></div>}
    </main>
  </div>;
}
