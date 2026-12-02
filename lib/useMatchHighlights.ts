"use client";
// Prompt: prompts/smart-highlights.prompt.md

import {useEffect,useMemo,useRef,useState} from 'react';
import type {DailyEntry} from './dailyAgenda';
import {DEFAULT_HIGHLIGHTS,evaluateHighlight,highlightIdentity,parseHighlightState,setHighlightOverride,type HighlightFact,type HighlightState} from './matchHighlights';
import {HIGHLIGHT_CORRECTIONS,VERIFIED_RIVALRIES} from './highlightRegistry';
const KEY='rn:smart-highlights:v1',EVENT='rn-highlights-change';
export function useMatchHighlights(entries:DailyEntry[],facts:HighlightFact[],prefs:{leagues:string[];clubs:string[]},now:number){
 const [state,setState]=useState<HighlightState>(DEFAULT_HIGHLIGHTS);const [sessionOnly,setSessionOnly]=useState(false);const current=useRef(state);const memoryOnly=useRef(false);
 const [countries,setCountries]=useState<Record<string,string>>({});
 useEffect(()=>{const controller=new AbortController();fetch('/api/preferences-catalog',{signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>{if(!Array.isArray(data?.leagues))return;setCountries(Object.fromEntries(data.leagues.filter((l:{slug?:string;country_code?:string})=>typeof l.slug==='string'&&typeof l.country_code==='string'&&/^[A-Z]{2}$/.test(l.country_code)).map((l:{slug:string;country_code:string})=>[l.slug,l.country_code])));}).catch(()=>{});return()=>controller.abort();},[]);
 useEffect(()=>{
  const load=()=>{if(memoryOnly.current)return;let raw:string|null;try{raw=localStorage.getItem(KEY);}catch{memoryOnly.current=true;setSessionOnly(true);return;}let candidate:unknown=null;try{candidate=JSON.parse(raw||'null');}catch{}const parsed=parseHighlightState(candidate);current.current=parsed;setState(parsed);};
  load();window.addEventListener(EVENT,load);window.addEventListener('storage',load);return()=>{window.removeEventListener(EVENT,load);window.removeEventListener('storage',load);};
 },[]);
 const update=(next:HighlightState)=>{const valid=parseHighlightState(next);current.current=valid;setState(valid);try{localStorage.setItem(KEY,JSON.stringify(valid));memoryOnly.current=false;window.dispatchEvent(new Event(EVENT));setSessionOnly(false);}catch{memoryOnly.current=true;setSessionOnly(true);}};
 const decisions=useMemo(()=>new Map(entries.map(entry=>[highlightIdentity(entry),evaluateHighlight(entry,{now,state,facts:[...(Array.isArray(facts)?facts:[]),...HIGHLIGHT_CORRECTIONS],rivalries:VERIFIED_RIVALRIES,prefs,country:countries[entry.competitionSlug||'']})])),[entries,facts,state,prefs,now,countries]);
 return {state,sessionOnly,countries,decisions,update,setOverride:(entry:DailyEntry,value:boolean|null)=>update(setHighlightOverride(current.current,highlightIdentity(entry),value)),restore:()=>update({...current.current,overrides:{}})};
}
export type HighlightStore=ReturnType<typeof useMatchHighlights>;
