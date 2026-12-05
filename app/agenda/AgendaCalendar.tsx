"use client";
// Prompt: prompts/smart-calendar.prompt.md

import {useEffect,useRef,useState} from 'react';
import {calendarMonth,adjacentMonth} from '@/lib/agendaCalendar';
import {getDateLocale} from '@/lib/dateLocale';
import type {Lang} from '@/lib/usePrefs';
import s from './agendaCalendar.module.css';

const copy={
 es:{open:'Abrir calendario',month:'Mes',year:'Año',previous:'Mes anterior',next:'Mes siguiente',today:'Hoy',records:'Días con partidos registrados en los datos disponibles',unknown:'Sin marca no significa que no haya partidos.'},
 en:{open:'Open calendar',month:'Month',year:'Year',previous:'Previous month',next:'Next month',today:'Today',records:'Days with recorded matches in the available data',unknown:'An unmarked day does not mean there are no matches.'},
 fr:{open:'Ouvrir le calendrier',month:'Mois',year:'Année',previous:'Mois précédent',next:'Mois suivant',today:"Aujourd’hui",records:'Jours avec matchs enregistrés dans les données disponibles',unknown:'Un jour sans repère ne signifie pas qu’il n’y a aucun match.'},
 it:{open:'Apri calendario',month:'Mese',year:'Anno',previous:'Mese precedente',next:'Mese successivo',today:'Oggi',records:'Giorni con partite registrate nei dati disponibili',unknown:'Un giorno senza indicatore non significa che non ci siano partite.'},
};
export default function AgendaCalendar({date,today,lang,recordedDays,onChoose}:{date:string;today:string;lang:Lang;recordedDays:string[];onChoose:(day:string,follow?:boolean)=>void}){
 const root=useRef<HTMLDetailsElement>(null),trigger=useRef<HTMLElement>(null);
 const [month,setMonth]=useState(date.slice(0,7));
 const c=copy[lang],locale=getDateLocale(lang),records=new Set(recordedDays);
 const days=calendarMonth(month+'-01').days;
 const padding=(new Date(days[0]+'T12:00:00Z').getUTCDay()+6)%7;
 const previous=adjacentMonth(month,-1),next=adjacentMonth(month,1);
 const format=(day:string,options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale,{...options,timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
 function close(){if(root.current)root.current.open=false;trigger.current?.focus();}
 function choose(day:string,follow=false){onChoose(day,follow);close();}
 useEffect(()=>{
  const outside=(event:PointerEvent)=>{if(root.current?.open&&!root.current.contains(event.target as Node))root.current.open=false;};
  document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);
 },[]);
 return <details ref={root} className={s.calendar} data-agenda-calendar onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();close();}}} onToggle={event=>{
  if(event.currentTarget.open){requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus());}
 }}>
  <summary ref={trigger} onClick={event=>{event.preventDefault();if(root.current){if(!root.current.open)setMonth(date.slice(0,7));root.current.open=!root.current.open;}}} aria-label={c.open} title={c.open}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M7 3v4m10-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z"/></svg></summary>
  <div className={s.panel} role="group" aria-label={c.open}>
   <div className={s.monthControls}>
    <button type="button" aria-label={c.previous} disabled={!previous} onClick={()=>previous&&setMonth(previous)}>‹</button>
    <label><span className="sr-only">{c.month}</span><select aria-label={c.month} value={month.slice(5)} onChange={e=>setMonth(month.slice(0,5)+e.target.value)}>{Array.from({length:12},(_,i)=>{const m=String(i+1).padStart(2,'0');return <option key={m} value={m}>{format('2026-'+m+'-01',{month:'long'})}</option>;})}</select></label>
    <label><span className="sr-only">{c.year}</span><input aria-label={c.year} type="number" min="1" max="9999" value={Number(month.slice(0,4))} onChange={e=>{const y=Number(e.target.value);if(Number.isInteger(y)&&y>=1&&y<=9999)setMonth(String(y).padStart(4,'0')+month.slice(4));}}/></label>
    <button type="button" aria-label={c.next} disabled={!next} onClick={()=>next&&setMonth(next)}>›</button>
   </div>
   <div className={s.days}>
    {Array.from({length:7},(_,i)=><abbr key={'w'+i} title={format('2026-11-'+String(2+i).padStart(2,'0'),{weekday:'long'})}>{format('2026-11-'+String(2+i).padStart(2,'0'),{weekday:'narrow'})}</abbr>)}
    {Array.from({length:padding},(_,i)=><span key={'p'+i}/>)}
    {days.map(day=><button type="button" key={day} data-calendar-day={day} aria-label={format(day,{dateStyle:'full'})+(records.has(day)?' · '+c.records:'')} aria-pressed={day===date} aria-current={day===today?'date':undefined} className={records.has(day)?s.recorded:undefined} onClick={()=>choose(day)}>{Number(day.slice(8))}</button>)}
   </div>
   <button type="button" className={s.today} onClick={()=>choose(today,true)}>{c.today}</button>
   <p><span className={s.legend} aria-hidden="true"/>{c.records}. {c.unknown}</p>
  </div>
 </details>;
}
