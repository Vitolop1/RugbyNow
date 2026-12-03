"use client";
// Prompt: prompts/agenda-context.prompt.md

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
import {getLeagueLogo,getTeamLogo} from '@/lib/assets';
import {usePrefs} from '@/lib/usePrefs';
import {usePersonalization} from '@/lib/usePersonalization';
import {toggleSlug} from '@/lib/competitionPrefs';
import {AGENDA_CONTEXT_COPY,COMPETITION_GROUPS,classifyCompetition,type CompetitionIdentity} from '@/lib/agendaCompetition';
import s from './agendaContext.module.css';
type Competition=CompetitionIdentity&{slug:string};
type Club={slug:string;name:string};
const initial:Competition[]=[{slug:'ar-urba-top14',name:'URBA Top 14'},{slug:'sra',name:'Super Rugby Américas'},{slug:'int-six-nations',name:'Six Nations'},{slug:'int-united-rugby-championship',name:'United Rugby Championship'},{slug:'fr-top14',name:'Top 14 · France'},{slug:'fr-pro-d2',name:'Pro D2 · France'},{slug:'en-premiership-rugby',name:'Premiership'},{slug:'int-super-rugby-pacific',name:'Super Rugby Pacific'},{slug:'eu-champions-cup',name:'Champions Cup'},{slug:'int-world-cup',name:'Rugby World Cup'}];
export default function CompetitionSidebar({selected,onSelect,onPumas,pumasSelected=false}:{selected?:string;onSelect?:(slug:string)=>void;onPumas?:()=>void;pumasSelected?:boolean}){
 const {lang}=usePrefs();const c=AGENDA_CONTEXT_COPY[lang];const path=usePathname();const {prefs,update}=usePersonalization();
 const [leagues,setLeagues]=useState(initial);const [clubs,setClubs]=useState<Club[]>([]);const [open,setOpen]=useState(false);
 useEffect(()=>{const media=matchMedia('(min-width:801px)');const sync=()=>setOpen(media.matches);sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync);},[]);
 useEffect(()=>{const controller=new AbortController();fetch('/api/preferences-catalog',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
  if(Array.isArray(data.leagues)&&data.leagues.length)setLeagues(data.leagues.filter((l:Competition)=>typeof l.slug==='string'&&typeof l.name==='string'));
  if(Array.isArray(data.clubs))setClubs(data.clubs.filter((club:Club)=>typeof club.slug==='string'&&typeof club.name==='string'));
 }).catch(()=>{});return()=>controller.abort();},[]);
 const visible=leagues.filter(l=>!prefs.hidden.includes(l.slug));
 const followed=prefs.leagues.flatMap(slug=>visible.find(l=>l.slug===slug)||[]);
 const featured=initial.filter(l=>visible.some(item=>item.slug===l.slug)).slice(0,5);
 const selectedGroup=classifyCompetition(visible.find(l=>l.slug===selected||path===`/leagues/${l.slug}`)||{name:''}).group;
 const row=(league:Competition)=>{const active=selected===league.slug||path===`/leagues/${league.slug}`;return <div className={`rn-nav-league ${active?'rn-nav-current':''}`} key={league.slug}>
  {onSelect?<button type="button" data-competition-choice={league.slug} aria-pressed={active} onClick={()=>onSelect(league.slug)}><img src={getLeagueLogo(league.slug)} alt="" width={24} height={24}/><span>{league.name}</span></button>:<Link aria-current={active?'page':undefined} href={`/leagues/${league.slug}`}><img src={getLeagueLogo(league.slug)} alt="" width={24} height={24}/><span>{league.name}</span></Link>}
  {onSelect&&<Link className="rn-nav-open" href={`/leagues/${league.slug}`} aria-label={`${c.hub}: ${league.name}`}>›</Link>}
  <button type="button" className={prefs.leagues.includes(league.slug)?'rn-nav-star rn-is-followed':'rn-nav-star'} aria-label={`${prefs.leagues.includes(league.slug)?c.unfollow:c.follow}: ${league.name}`} aria-pressed={prefs.leagues.includes(league.slug)} onClick={()=>update({leagues:toggleSlug(prefs.leagues,league.slug)})}>★</button>
 </div>;};
 return <aside className={s.explorer}>
  <details open={open} onToggle={event=>setOpen(event.currentTarget.open)} data-competition-explorer>
   <summary className={s.explorerToggle}>{c.explore}<span aria-hidden="true">⌄</span></summary>
   <nav aria-label={c.title} className={s.navigation}>
    {onSelect?<button type="button" className={s.all} aria-pressed={!selected&&!pumasSelected} onClick={()=>{onSelect('');if(pumasSelected)onPumas?.();}}>{c.all} <span aria-hidden="true">↗</span></button>:<Link href="/agenda" className={s.all}>{c.all} ↗</Link>}
    <div className={s.navTitle}>{c.title}<small>{visible.length}</small></div>
    <details open className="rn-nav-group"><summary><span>★ {c.featured}</span></summary><div><div className="rn-nav-league"><Link href="/teams/argentina?discipline=rugby-union"><img src={getTeamLogo('argentina')} alt="" width={24} height={24}/><span>Los Pumas</span></Link></div>{featured.map(row)}</div></details>
    <details open={followed.length>0||prefs.clubs.length>0} className="rn-nav-group"><summary><span>★ {c.following}</span><small>{followed.length+prefs.clubs.length}</small></summary><div>{followed.map(row)}{prefs.clubs.map(slug=>{const club=clubs.find(t=>t.slug===slug);return club?<div key={slug} className="rn-nav-league"><Link href={`/teams/${slug}`}><img src={getTeamLogo(slug)} alt="" width={24} height={24}/><span>{club.name}</span></Link></div>:null;})}{!followed.length&&!prefs.clubs.length&&<p className={s.help}>{c.emptyFollowing}</p>}</div></details>
    {COMPETITION_GROUPS.map(key=>{const list=visible.filter(l=>classifyCompetition(l).group===key);return list.length?<details key={key} open={selectedGroup===key||key==='selections'||key==='argentina'} className="rn-nav-group" data-navigation-group={key}><summary><span>{c[key]}</span><small>{list.length}</small></summary><div>{list.map(row)}</div></details>:null;})}
    <Link className="rn-sidebar-all" href="/leagues">{c.title} →</Link><Link className="rn-sidebar-config" href="/settings">⚙ {c.settings}</Link>
   </nav>
  </details>
 </aside>;
}
