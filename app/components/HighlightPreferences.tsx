"use client";
// Prompt: prompts/smart-highlights.prompt.md

import Link from 'next/link';
import {CRITERIA,type Criterion} from '@/lib/matchHighlights';
import {HIGHLIGHT_COPY,reasonLabel} from '@/lib/highlightCopy';
import type {HighlightStore} from '@/lib/useMatchHighlights';
import type {Lang} from '@/lib/usePrefs';
import s from './matchHighlights.module.css';
export default function HighlightPreferences({store,lang,only,onOnly,onReset,scope}:{store:HighlightStore;lang:Lang;only:boolean;onOnly:(value:boolean)=>void;onReset:()=>void;scope?:string}){
 const c=HIGHLIGHT_COPY[lang];const labels:Record<Criterion,string>={rivalry:c.rivalry,stakes:c.stakes,leaders:c.leaders,international:`${c.national} / ${c.international}`,sevens:c.sevens,form:c.form,history:c.history,favorites:c.favorites};
 const countries=[...new Set(Object.values(store.countries))].sort();
 return <section className={s.toolbar} aria-label={c.title} data-highlight-preferences>
  <label className={s.only}><input type="checkbox" checked={only} onChange={e=>onOnly(e.target.checked)}/><span aria-hidden="true">★</span>{c.only}</label>
  <button type="button" className={s.full} onClick={onReset}>{c.fullAgenda}</button>{scope&&<p>{scope}</p>}
  <details><summary>{c.title} <span aria-hidden="true">⌄</span></summary><div className={s.settings}>
   <fieldset><legend>{c.criteria}</legend>{CRITERIA.map(key=><label key={key}><input type="checkbox" data-highlight-criterion={key} checked={store.state.enabled.includes(key)} onChange={e=>store.update({...store.state,enabled:e.target.checked?[...store.state.enabled,key]:store.state.enabled.filter(x=>x!==key)})}/>{labels[key]}</label>)}</fieldset>
   {countries.length>0&&<fieldset><legend>{c.countries}</legend>{countries.map(country=><label key={country}><input type="checkbox" data-highlight-country={country} checked={store.state.countries.includes(country)} onChange={e=>store.update({...store.state,countries:e.target.checked?[...store.state.countries,country]:store.state.countries.filter(x=>x!==country)})}/>{new Intl.DisplayNames([lang],{type:'region'}).of(country)||country}</label>)}</fieldset>}
   <Link href="/settings">{c.follow} ↗</Link><button type="button" onClick={store.restore}>{c.restore}</button><p>{c.more}</p>
  </div></details>
  {store.sessionOnly&&<p role="status">{c.session}</p>}
 </section>;
}
