"use client";
// Prompt: prompts/smart-highlights.prompt.md

import {useId} from 'react';
import type {DailyEntry} from '@/lib/dailyAgenda';
import type {Lang} from '@/lib/usePrefs';
import {highlightIdentity} from '@/lib/matchHighlights';
import {HIGHLIGHT_COPY,reasonLabel} from '@/lib/highlightCopy';
import type {HighlightStore} from '@/lib/useMatchHighlights';
import s from './matchHighlights.module.css';
export default function MatchHighlightControl({entry,store,lang,hideOnRemove=false}:{entry:DailyEntry;store:HighlightStore;lang:Lang;hideOnRemove?:boolean}){
 const popoverId=useId();
 const decision=store.decisions.get(highlightIdentity(entry));if(!decision)return null;
 const c=HIGHLIGHT_COPY[lang];const identity=highlightIdentity(entry);
 const change=(value:boolean|null)=>{if(hideOnRemove&&!(value??decision.automatic)){document.getElementById(popoverId)?.hidePopover();document.querySelector<HTMLInputElement>('[data-highlight-preferences] input[type="checkbox"]')?.focus({preventScroll:true});}else if(value===null){document.getElementById(popoverId)?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});}store.setOverride(entry,value);};
 return <span className={s.control} data-highlight={decision.selected?'true':'false'} data-general-highlight={decision.general?'true':'false'}>
  <button type="button" className={s.star} data-highlight-toggle popoverTarget={popoverId} aria-label={`${decision.selected?c.remove:c.add}: ${entry.home} – ${entry.away||''}`} title={c.why}><span aria-hidden="true">{decision.selected?'★':'☆'}</span></button>
  <div popover="auto" id={popoverId} className={s.popover} role="dialog" aria-label={c.why}><strong>{c.why}</strong><p className={s.origin}>{decision.origin==='manual'?c.manual:decision.origin==='personal'?c.personal:decision.general?c.general:c.unselected}</p>
   {decision.reasons.length?<ul>{decision.reasons.map(reason=><li key={reason.code}><span>{reasonLabel(reason.code,lang)}</span>{reason.sourceUrl&&<a href={reason.sourceUrl} target="_blank" rel="noopener noreferrer">{c.source} ↗</a>}</li>)}</ul>:<p>{c.none}</p>}
   {decision.general&&!decision.selected&&<p>{c.hidden}</p>}
   <button type="button" onClick={()=>change(!decision.selected)}>{decision.selected?c.remove:c.add}</button>
   {Object.hasOwn(store.state.overrides,identity)&&<button type="button" onClick={()=>change(null)}>{c.restore}</button>}
   {store.sessionOnly&&<p role="status">{c.session}</p>}
  </div>
 </span>;
}
