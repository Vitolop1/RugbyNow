import test from 'node:test';
import assert from 'node:assert/strict';
import snapshot from '../data/supabase-snapshot.json';
import {getLnrCalendarData} from '../lib/proD2CalendarData';
import {worldCup2027Matches} from '../lib/worldCup2027';
import {getUrbaCalendarData} from '../lib/urbaCalendarData';

test('calendar joins visit snapshot identities linearly, preserving fresh observations',()=>{
 const rows=snapshot.matches;const original=rows.find;let visits=0;
 rows.find=function(predicate:Parameters<typeof original>[0],thisArg?:unknown){return original.call(this,(row,index,array)=>{visits++;return predicate.call(thisArg,row,index,array);});};
 try{const lnr=getLnrCalendarData('fr-pro-d2')!;const world=worldCup2027Matches();const urba=getUrbaCalendarData();assert.ok(lnr.matches.length&&world.length===52&&urba.matches.length===182);assert.ok(visits<=rows.length*3,`Repeated fixture scans: ${visits} row visits for ${rows.length} snapshot rows`);}
 finally{rows.find=original;}
});

test('LNR observations are resolved in one pass and retain first-match precedence',()=>{
 const baseline=getLnrCalendarData('fr-pro-d2')!;const id=baseline.matches[0].id;let visits=0;
 const observations:NonNullable<Parameters<typeof getLnrCalendarData>[1]>=Array.from({length:1500},(_,i)=>({get id(){visits++;return -90000000-i;},status:'NS',minute:null,home_score:null,away_score:null}));
 observations.push({get id(){visits++;return id;},status:'LIVE',minute:12,home_score:7,away_score:3},{get id(){visits++;return id;},status:'FT',minute:null,home_score:99,away_score:0});
 const value=getLnrCalendarData('fr-pro-d2',observations)!.matches.find(m=>m.id===id)!;assert.equal(value.status,'LIVE');assert.equal(value.home_score,7);assert.equal(value.minute,12);assert.ok(visits<=observations.length,`Repeated observation scans: ${visits}`);assert.notEqual(getLnrCalendarData('fr-pro-d2')!.matches.find(m=>m.id===id)!.status,'LIVE','No stale caller observations may leak to the default snapshot');
});
