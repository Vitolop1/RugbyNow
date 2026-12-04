// Prompt: prompts/agenda-stability.prompt.md

import {isAgendaDate} from './dailyAgenda';
import {getISODateInTimeZone} from './timeZoneDate';
export function selectedAgendaDate(date:string,today:string,followToday:boolean){return followToday?today:date;}
export function agendaDateUrl(href:string,date:string|null){
 if(date!==null&&!isAgendaDate(date))throw new Error('Invalid agenda date');
 const url=new URL(href);
 if(date===null)url.searchParams.delete('date');
 else url.searchParams.set('date',date);
 url.searchParams.delete('event');
 url.hash='';
 return url.toString();
}
export function agendaToday(now:number,timeZone:string){return getISODateInTimeZone(new Date(now),timeZone);}

export function agendaClockDelay(now:number){return (Math.floor(now/60000)+1)*60000-now;}
