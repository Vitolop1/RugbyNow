'use client';
// Prompt: prompts/fixture-overview.prompt.md

import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {FixtureDay} from '@/lib/fixtureTimeline';
import type {Lang} from '@/lib/usePrefs';
import {getDateLocale} from '@/lib/dateLocale';
import s from './fixtureDayList.module.css';

const words={
 es:{matches:'partidos registrados',days:'días',showing:'Mostrando',of:'de',more:'Ver más días',end:'Todos los partidos registrados están visibles',empty:'No hay más partidos registrados con fecha confirmada'},
 en:{matches:'recorded matches',days:'days',showing:'Showing',of:'of',more:'Show more days',end:'All recorded matches are visible',empty:'No more recorded matches with a confirmed date'},
 fr:{matches:'matchs enregistrés',days:'jours',showing:'Affichage',of:'sur',more:'Voir plus de jours',end:'Tous les matchs enregistrés sont visibles',empty:'Aucun autre match enregistré avec une date confirmée'},
 it:{matches:'partite registrate',days:'giorni',showing:'Visualizzati',of:'di',more:'Mostra altri giorni',end:'Tutte le partite registrate sono visibili',empty:'Nessun’altra partita registrata con data confermata'},
};
export default function FixtureDayList({groups,lang,renderFixture,renderDay,initialDays=5}:{groups:FixtureDay[];lang:Lang;renderFixture:(id:string)=>ReactNode;renderDay?:(ids:string[])=>ReactNode;initialDays?:number}){
 const [visible,setVisible]=useState(Math.max(1,initialDays));const focusDate=useRef<string|null>(null);const root=useRef<HTMLDivElement>(null);const c=words[lang];
 const shown=groups.slice(0,visible);const total=groups.reduce((n,g)=>n+g.ids.length,0),count=shown.reduce((n,g)=>n+g.ids.length,0);
 useEffect(()=>{if(focusDate.current){root.current?.querySelector<HTMLElement>(`[data-date="${focusDate.current}"]`)?.focus({preventScroll:true});focusDate.current=null;}},[visible]);
 return <div ref={root} className={s.overview} data-fixture-overview>
  <p className={s.total}>{total} {c.matches} · {groups.length} {c.days}</p>
  {!groups.length&&<p className={s.notice}>{c.empty}.</p>}
  {shown.map(group=><section key={group.date} className={s.day} aria-label={group.date}>
    <h3 className={s.date} tabIndex={-1} data-date={group.date}><time dateTime={group.date}>{new Intl.DateTimeFormat(getDateLocale(lang),{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(group.date+'T12:00:00Z'))}</time><small>{group.ids.length}</small></h3>
    {renderDay?renderDay(group.ids):group.ids.map(id=>renderFixture(id))}
  </section>)}
  {groups.length>0&&<div className={s.progress}><p role="status" aria-live="polite">{c.showing} {count} {c.of} {total} {c.matches}</p>{visible<groups.length?<button type="button" className={s.more} onClick={()=>{focusDate.current=groups[visible].date;setVisible(n=>n+5);}}>{c.more} <span aria-hidden="true">↓</span></button>:<small>{c.end}</small>}</div>}
 </div>;
}
