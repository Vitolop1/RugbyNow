// Prompt: prompts/smart-calendar.prompt.md

import {isAgendaDate,shiftAgendaDate} from './dailyAgenda';
function valid(date:string){if(!isAgendaDate(date)||date<'0001-01-01')throw new Error('Invalid calendar date');}
export function calendarMonth(date:string){
 valid(date);
 const month=date.slice(0,7),days:string[]=[];
 let day=month+'-01';
 while(day.startsWith(month)&&isAgendaDate(day)){days.push(day);const next=shiftAgendaDate(day,1);if(next===day)break;day=next;}
 return {month,days};
}
export function adjacentMonth(month:string,delta:-1|1):string|null{
 valid(month+'-01');
 if(delta!==-1&&delta!==1)throw new Error('Invalid month direction');
 const [year,m]=month.split('-').map(Number),index=year*12+m-1+delta;
 const nextYear=Math.floor(index/12),nextMonth=index%12+1;
 return nextYear<1||nextYear>9999?null:`${String(nextYear).padStart(4,'0')}-${String(nextMonth).padStart(2,'0')}`;
}
export function relativeAgendaDay(date:string,today:string){
 valid(date);valid(today);
 return date===today?'today':date===shiftAgendaDate(today,-1)?'yesterday':date===shiftAgendaDate(today,1)?'tomorrow':'date';
}
