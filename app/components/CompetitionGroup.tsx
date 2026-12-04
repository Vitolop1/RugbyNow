"use client";
// Prompt: prompts/simplicity.prompt.md

import{useEffect,useRef,useState,useSyncExternalStore,type ReactNode}from'react';
import Link from'next/link';
import AgendaCompetitionHeader from'./AgendaCompetitionHeader';
import{AGENDA_CONTEXT_COPY}from'@/lib/agendaCompetition';
import{COLLAPSED_KEY,competitionDisclosureKey,parseCollapsed,setCompetitionCollapsed}from'@/lib/competitionDisclosure';
import{rugbyDiscipline,type RugbyDiscipline}from'@/lib/headToHead';
import type{Lang}from'@/lib/usePrefs';
const EVENT='rn-competition-disclosure';let memory:string[]=[];let memoryOnly=false;
function read(){if(memoryOnly)return memory;let raw:string|null;try{raw=localStorage.getItem(COLLAPSED_KEY);}catch{memoryOnly=true;return memory;}try{memory=parseCollapsed(JSON.parse(raw||'null'));}catch{memory=[];}return memory;}
function subscribe(notify:()=>void){
 const storage=(e:StorageEvent)=>{if(e.key!==COLLAPSED_KEY&&e.key!==null)return;try{if(e.storageArea!==localStorage)return;}catch{return;}memoryOnly=false;notify();};
 window.addEventListener(EVENT,notify);window.addEventListener('storage',storage);
 return()=>{window.removeEventListener(EVENT,notify);window.removeEventListener('storage',storage);};
}
const subscribeHash=(notify:()=>void)=>{window.addEventListener('hashchange',notify);return()=>window.removeEventListener('hashchange',notify);};
const readHash=()=>{try{return decodeURIComponent(location.hash.slice(1));}catch{return'';}};
const noSubscribe=()=>()=>{};
export default function CompetitionGroup({name,slug,season,discipline,count,lang,children,className}:{name:string;slug?:string;season?:string;discipline?:RugbyDiscipline;count:number;lang:Lang;children:ReactNode;className?:string}){
 const key=competitionDisclosureKey(slug,name,season,discipline&&(!slug||discipline!==rugbyDiscipline(slug))?discipline:undefined),root=useRef<HTMLElement>(null),ready=useRef(false);
 const collapsed=useSyncExternalStore(subscribe,()=>read().includes(key),()=>false);
 const hydrated=useSyncExternalStore(noSubscribe,()=>true,()=>false);
 const hash=useSyncExternalStore(subscribeHash,readHash,()=>'');
 const[revealed,setRevealed]=useState<{key:string;hash:string}|null>(null);
 const open=!collapsed||(revealed?.key===key&&revealed.hash===hash);
 useEffect(()=>{ready.current=true;return()=>{ready.current=false;};},[]);
 useEffect(()=>{
  const container=root.current;if(!hash||!container)return;
  let active=true;
  const observer=new MutationObserver(reveal);
  function reveal(){if(!active)return;const target=document.getElementById(hash);if(target&&container?.contains(target)){setRevealed({key,hash});observer.disconnect();}}
  observer.observe(container,{childList:true,subtree:true});
  // The selected day may move the target after the parent's hydration effects.
  queueMicrotask(reveal);
  return()=>{active=false;observer.disconnect();};
 },[key,hash]);
 return <section ref={root} className={className} data-competition-group={key} data-disclosure-ready={hydrated?"true":"false"} aria-label={name}><details className="rn-fixture-disclosure" open={open} onToggle={event=>{const next=event.currentTarget.open;if(!ready.current||next===open)return;setRevealed(null);memory=setCompetitionCollapsed(read(),key,!next);try{localStorage.setItem(COLLAPSED_KEY,JSON.stringify(memory));memoryOnly=false;}catch{memoryOnly=true;}window.dispatchEvent(new Event(EVENT));}}><summary><AgendaCompetitionHeader name={name} slug={slug} season={season} count={count} lang={lang} linked={false}/><span className="rn-disclosure-chevron" aria-hidden="true">⌄</span></summary>{slug&&<div className="rn-competition-hub"><Link href={`/leagues/${slug}`}>{AGENDA_CONTEXT_COPY[lang].hub} ↗</Link></div>}{children}</details></section>;
}
