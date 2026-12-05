import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarMonth,adjacentMonth,relativeAgendaDay} from '../lib/agendaCalendar';
import {shiftAgendaDate} from '../lib/dailyAgenda';
test('calendar covers every real civil day once across a finite leap/year grid',()=>{
 for(const y of [1,4,100,400,1900,2000,2024,2026,2027,2100,2400,9999])for(let m=1;m<=12;m++){
  const month=`${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}`;
  const {days}=calendarMonth(month+'-01');
  const leap=y%4===0&&(y%100!==0||y%400===0);
  assert.equal(days.length,m===2?(leap?29:28):[4,6,9,11].includes(m)?30:31);
  assert.equal(new Set(days).size,days.length);
  for(let d=0;d<days.length;d++)assert.equal(days[d],`${month}-${String(d+1).padStart(2,'0')}`);
  const next=adjacentMonth(month,1);if(next)assert.equal(adjacentMonth(next,-1),month);
 }
 assert.equal(adjacentMonth('0001-01',-1),null);assert.equal(adjacentMonth('9999-12',1),null);
});
test('relative day labels cross years, leap days and daylight-saving boundaries',()=>{
 for(const today of ['2026-12-31','2027-01-01','2024-02-29','2026-03-08','2026-11-01']){
  for(let delta=-40;delta<=40;delta++)assert.equal(relativeAgendaDay(shiftAgendaDate(today,delta),today),delta===-1?'yesterday':delta===0?'today':delta===1?'tomorrow':'date');
 }
});
test('invalid dates cannot enter the calendar',()=>{
 for(const value of ['','2026-02-29','2026-13-01','2026-2-01','0000-01-01','10000-01-01'])assert.throws(()=>calendarMonth(value));
 for(const value of ['2026-00','2026-13','2026-2','0000-01'])assert.throws(()=>adjacentMonth(value,1));
});
