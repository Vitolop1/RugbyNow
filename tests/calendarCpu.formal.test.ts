import test from 'node:test';
import assert from 'node:assert/strict';
import {getLnrCalendarData} from '../lib/proD2CalendarData';
import {worldCup2027Matches} from '../lib/worldCup2027';

test('200 seeded observation worlds preserve first reading, fields and caller state',()=>{
 let seed=120;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 for(const competition of ['fr-pro-d2','fr-top14']){
  const fixture=getLnrCalendarData(competition)!.matches[0];
  for(let i=0;i<100;i++){
   const first={id:fixture.id,status:i%2?'LIVE':'FT',minute:i%80,home_score:random()%80,away_score:random()%80,source_url:'https://example.org/first',updated_at:'2026-12-03T05:00:00Z'};
   const later={...first,status:'CANC',home_score:999,source_url:'https://example.org/later'};
   const observations=[{...first,id:-9876543},first,later];const before=JSON.stringify(observations);
   const actual=getLnrCalendarData(competition,observations)!.matches.find(m=>m.id===fixture.id)!;
   for(const field of ['status','minute','home_score','away_score','source_url','updated_at'] as const)assert.equal(actual[field],first[field]);
   assert.equal(JSON.stringify(observations),before);assert.equal(actual.match_date,fixture.match_date);assert.equal(actual.home_team.id,fixture.home_team.id);assert.equal(actual.away_team.id,fixture.away_team.id);
  }
 }
});

test('World Cup observation indexes retain first reading and current-call isolation',()=>{
 const base=worldCup2027Matches();const fixture=base.find(m=>m.id>0);assert.ok(fixture,'At least one existing World Cup identity is required for this fixture');
 const first={id:fixture.id,status:'LIVE',minute:18,home_score:8,away_score:3};
 const observed=worldCup2027Matches([first,{...first,status:'FT',home_score:99}]).find(m=>m.id===fixture.id)!;
 assert.equal(observed.status,'LIVE');assert.equal(observed.home_score,8);assert.deepEqual(worldCup2027Matches(),base);
});
