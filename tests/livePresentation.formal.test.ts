import test from 'node:test';
import assert from 'node:assert/strict';
import {isObservedLive,observedMatchState,observedSourceLabel,liveMinuteLabel,observedMatchReading,overlayAgendaObservation} from '../lib/livePresentation';
import {detectStatusAndMinute} from '../lib/sourceMatchStatus';
import {detectSourceStatusDetail} from '../lib/sourceStatusDetail';
import {shiftAgendaDate,isAgendaDate} from '../lib/dailyAgenda';
test('finite source/status grid preserves terminal observations and verified phase minutes',()=>{
 for(const status of ['NS','LIVE','HT','FT','CANC'])for(const qualifier of ['extra-time','shootout','after-extra-time','awarded','suspended','postponed','cancelled']){
  const url='https://example.test/feed#rn_status='+qualifier,state=observedMatchState(status,url);
  if(status==='FT'||status==='CANC')assert.equal(state,status);
  else if(['after-extra-time','awarded'].includes(qualifier))assert.equal(state,'FT');
  else assert.equal(state,qualifier);
  for(const minute of [0,40,80,95,null,undefined,-1,NaN,2.3]){
   const label=liveMinuteLabel('Observed',state,minute);
   assert.equal(label.includes('′'),isObservedLive(state)&&minute!=null&&Number.isInteger(minute)&&minute>=0);
  }
  if(['FT','CANC'].includes(status)&&['extra-time','shootout'].includes(qualifier))assert.equal(observedSourceLabel(status,url,'es'),null);
 }
});
test('explicit final penalties are not interpreted as an active shootout',()=>{
 for(const raw of ['FINAL AFTER PENALTIES','FINAL PENALTY SHOOTOUT','AFTER PENALTIES','AFTER PENALTY SHOOTOUT']){
  assert.equal(detectSourceStatusDetail(raw),null);
  assert.deepEqual(detectStatusAndMinute(raw,24,24,'live'),{status:'FT',minute:null});
 }
 assert.equal(detectStatusAndMinute('SEMI-FINAL EXTRA TIME',24,24,'live').status,'LIVE');
 assert.deepEqual(detectStatusAndMinute('PENALTY SHOOTOUT',24,24,'live'),{status:'LIVE',minute:null});
});
test('old/missing readings cannot rewind a final; newer explicit corrections can lower a score',()=>{
 const current={status:'FT',updated_at:'2026-12-04T22:00:00Z',home_score:27};
 for(const status of ['NS','LIVE','HT','FT'])for(const stamp of [undefined,'invalid','2026-12-04T21:00:00Z'])assert.equal(observedMatchReading(current,{status,updated_at:stamp,home_score:30}),current);
 const newer={status:'FT',updated_at:'2026-12-04T22:01:00Z',home_score:24};assert.equal(observedMatchReading(current,newer),newer);
 assert.equal(observedMatchReading({status:'FT'},{status:'LIVE'}).status,'FT');
});
test('shared civil range is safe for API windows, arrows, and repeated URL values',()=>{
 for(let delta=-400;delta<=400;delta++)for(const date of ['0001-01-01','0001-01-07','9999-12-25','9999-12-31'])assert.equal(isAgendaDate(shiftAgendaDate(date,delta)),true);
 assert.equal(shiftAgendaDate('0001-01-01',-7),'0001-01-01');assert.equal(shiftAgendaDate('9999-12-31',7),'9999-12-31');
 for(const value of [null,undefined,['2026-12-04','2026-12-05'],123,{},'0000-12-31'])assert.equal(isAgendaDate(value as string),false);
});

test('team live overlay uses actual agenda identity and timestamp; snapshot metadata remains intact',()=>{
 const row={id:7,status:'NS',home_team:{slug:'agen'},away_team:{slug:'brive'},profile:'unchanged'};
 const entry={kind:'match',matchId:7,competitionSlug:'fr-pro-d2',homeSlug:'agen',awaySlug:'brive',status:'LIVE',minute:0,homeScore:0,awayScore:0,updatedAt:'2026-12-04T21:00:00Z',sourceUrl:'https://example.test/source'};
 const live=overlayAgendaObservation(row,[entry],'fr-pro-d2');assert.equal(live.status,'LIVE');assert.equal(live.profile,'unchanged');
 for(const patch of [{kind:'show'},{matchId:8},{competitionSlug:'other'},{homeSlug:'other'},{awaySlug:'other'},{status:'unknown'}])assert.equal(overlayAgendaObservation(row,[{...entry,...patch}],'fr-pro-d2'),row);
 const final=overlayAgendaObservation(live,[{...entry,status:'FT',updatedAt:'2026-12-04T22:00:00Z'}],'fr-pro-d2');assert.equal(final.status,'FT');assert.equal(overlayAgendaObservation(final,[entry],'fr-pro-d2'),final);
 assert.equal(overlayAgendaObservation(row,[],'fr-pro-d2'),row);
});
