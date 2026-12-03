"use client";
// Prompt: prompts/simplicity.prompt.md

import{useEffect,useRef,useState,type ReactNode}from'react';
import Link from'next/link';
import AgendaCompetitionHeader from'./AgendaCompetitionHeader';
import{AGENDA_CONTEXT_COPY}from'@/lib/agendaCompetition';
import{COLLAPSED_KEY,competitionDisclosureKey,parseCollapsed,setCompetitionCollapsed}from'@/lib/competitionDisclosure';
import type{Lang}from'@/lib/usePrefs';
const EVENT='rn-competition-disclosure';let memory:string[]=[];let memoryOnly=false;
function read(){if(memoryOnly)return memory;let raw:string|null;try{raw=localStorage.getItem(COLLAPSED_KEY);}catch{memoryOnly=true;return memory;}try{memory=parseCollapsed(JSON.parse(raw||'null'));}catch{memory=[];}return memory;}
export default function CompetitionGroup({name,slug,season,count,lang,children,className}:{name:string;slug?:string;season?:string;count:number;lang:Lang;children:ReactNode;className?:string}){
 const key=competitionDisclosureKey(slug,name,season),[open,setOpen]=useState(true),[readyKey,setReadyKey]=useState<string|null>(null),root=useRef<HTMLElement>(null),ready=useRef(false);
 useEffect(()=>{const sync=()=>setOpen(!read().includes(key));const reveal=()=>{let hash='';try{hash=decodeURIComponent(location.hash.slice(1));}catch{return;}const target=document.getElementById(hash);if(target&&root.current?.contains(target))setOpen(true);};const storage=(e:StorageEvent)=>{if(e.key!==COLLAPSED_KEY&&e.key!==null)return;try{if(e.storageArea!==localStorage)return;}catch{return;}memoryOnly=false;sync();};sync();reveal();setReadyKey(key);ready.current=true;window.addEventListener(EVENT,sync);window.addEventListener('storage',storage);window.addEventListener('hashchange',reveal);return()=>{ready.current=false;window.removeEventListener(EVENT,sync);window.removeEventListener('storage',storage);window.removeEventListener('hashchange',reveal);};},[key]);
 return <section ref={root} className={className} data-competition-group={key} data-disclosure-ready={readyKey===key?"true":"false"} aria-label={name}><details className="rn-fixture-disclosure" open={open} onToggle={event=>{const next=event.currentTarget.open;if(!ready.current||next===open)return;setOpen(next);memory=setCompetitionCollapsed(read(),key,!next);try{localStorage.setItem(COLLAPSED_KEY,JSON.stringify(memory));memoryOnly=false;}catch{memoryOnly=true;}window.dispatchEvent(new Event(EVENT));}}><summary><AgendaCompetitionHeader name={name} slug={slug} season={season} count={count} lang={lang} linked={false}/><span className="rn-disclosure-chevron" aria-hidden="true">⌄</span></summary>{slug&&<div className="rn-competition-hub"><Link href={`/leagues/${slug}`}>{AGENDA_CONTEXT_COPY[lang].hub} ↗</Link></div>}{children}</details></section>;
}
