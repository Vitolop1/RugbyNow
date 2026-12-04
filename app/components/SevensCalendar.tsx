// Prompt: prompts/sevens-calendar.prompt.md

import * as React from "react";
import {nextSevensStop,searchSevensStops,sevensCity,sevensDate,SEVENS_COPY,type CalendarLang,type SevensStop} from "@/lib/sevensCalendar";
export default function SevensCalendar({stops,lang,today,query=""}:{stops:SevensStop[];lang:CalendarLang;today:string;query?:string}){
 const c=SEVENS_COPY[lang],visible=searchSevensStops(stops,query,lang),next=nextSevensStop(visible,today);
 if(!visible.length)return query?null:<p role="status">{c.empty}</p>;
 const range=(stop:SevensStop)=><React.Fragment><time dateTime={stop.startsOn}>{sevensDate(stop.startsOn,lang)}</time> – <time dateTime={stop.endsOn}>{sevensDate(stop.endsOn,lang)}</time></React.Fragment>;
 return <section id="sevens-calendar" className="rn-panel" aria-labelledby="sevens-calendar-title" data-sevens-calendar data-reference-day={today} style={{overflowWrap:"anywhere"}}>
  <h2 id="sevens-calendar-title">{c.title} <small>{stops[0].season}</small></h2><p style={{color:"var(--rn-text-muted)"}}>{c.intro}</p>
  {next&&<div data-next-sevens={next.id} style={{borderLeft:"3px solid #78a930",padding:"10px 14px",margin:"12px 0",background:"var(--rn-surface-soft)",borderRadius:4}}><small>{c.next}</small><h3 style={{margin:"4px 0"}}>{sevensCity(next,lang)}</h3><strong>{range(next)}</strong><p style={{margin:"4px 0",color:"var(--rn-text-muted)"}}>{next.venue}</p></div>}
  <details data-sevens-venues><summary style={{cursor:"pointer",padding:"12px 0",fontWeight:700}}>{c.all} ({visible.length})</summary><ol style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,250px),1fr))",gap:"8px 18px",padding:0,listStyle:"none"}}>{visible.map(stop=><li key={stop.id} data-sevens-stop={stop.id} style={{borderTop:"1px solid var(--rn-border)",padding:"10px 0",minWidth:0}}><strong>{sevensCity(stop,lang)}</strong><small style={{display:"block",color:"var(--rn-text-muted)"}}>{c[stop.phase]}</small><span style={{display:"block"}}>{range(stop)}</span><small>{stop.venue}</small></li>)}</ol></details>
  <p style={{color:"var(--rn-text-muted)",fontSize:"0.85em"}}>{c.note}</p><p style={{display:"flex",gap:12,flexWrap:"wrap",fontSize:"0.8em"}}><a href={visible[0].source} target="_blank" rel="noopener noreferrer">{c.official} ↗</a><a href={visible[0].calendarSource} target="_blank" rel="noopener noreferrer">{c.credit}</a><a href={visible[0].licenseUrl} target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></p>
 </section>;
}
