import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_HIGHLIGHTS,CRITERIA,evaluateHighlight,highlightIdentity,parseHighlightState,setHighlightOverride,type HighlightFact} from '../lib/matchHighlights';
import {buildHighlightFacts} from '../lib/highlightFacts';
import type {DailyEntry} from '../lib/dailyAgenda';
const now=Date.parse('2026-12-02T12:00:00Z');
const entry:DailyEntry={id:'test-fixture-1',kind:'match',matchId:1,date:'2026-12-04',startsAt:'2026-12-04T15:00:00Z',competition:'Verified test second division',competitionSlug:'test-division',season:'2026',home:'Test Home',away:'Test Away',homeSlug:'test-home',awaySlug:'test-away',region:'international',status:'NS',minute:null,homeScore:null,awayScore:null,providers:[],transmissionPending:true};
const fact:HighlightFact={identity:highlightIdentity(entry),code:'final',sourceUrl:'https://official.example.test/final',observedAt:'2026-12-01T12:00:00Z',expiresAt:'2026-12-05T12:00:00Z'};
test('regional evidenced final outranks a popular competition without inventing unknown facts',()=>{
 const regional=evaluateHighlight(entry,{now,facts:[fact]});const popular=evaluateHighlight({...entry,competitionSlug:'int-six-nations'},{now});
 assert.equal(regional.general,true);assert.ok(regional.generalScore>popular.generalScore);assert.deepEqual(regional.reasons,[{code:'final',scope:'general',sourceUrl:fact.sourceUrl}]);
 assert.equal(evaluateHighlight(entry,{now}).selected,false);
});
test('bounded fact identity, validity and URL grid rejects every wrong scope and expired claim',()=>{
 for(const key of ['competitionSlug','season','id','homeSlug','awaySlug','startsAt'] as const){const changed={...entry,[key]:entry[key]+'-changed'};assert.equal(evaluateHighlight(changed,{now,facts:[fact]}).general,false,key);}
 for(const patch of [{expiresAt:'2026-12-01T00:00:00Z'},{observedAt:'2026-12-03T00:00:00Z'},{sourceUrl:'javascript:alert(1)'},{sourceUrl:'https://secret:password@example.test'},{observedAt:'invalid'}])assert.equal(evaluateHighlight(entry,{now,facts:[{...fact,...patch}]}).selected,false);
 assert.equal(evaluateHighlight({...entry,homeSlug:undefined},{now,facts:[fact]}).selected,false);
});
test('rivalry requires exact two teams and explicit competition scope; it is orientation symmetric',()=>{
 const rivalry={teams:['test-home','test-away'],competitions:['test-division'],sourceUrl:'https://official.example.test/rivalry'};
 assert.equal(evaluateHighlight(entry,{now,rivalries:[rivalry]}).general,true);
 assert.equal(evaluateHighlight({...entry,homeSlug:'test-away',awaySlug:'test-home'},{now,rivalries:[rivalry]}).general,true);
 for(const changed of [{...entry,homeSlug:'other'},{...entry,competitionSlug:'youth'},{...entry,awaySlug:'test-home'}])assert.equal(evaluateHighlight(changed,{now,rivalries:[rivalry]}).general,false);
});
test('manual include/exclude/reset remain personal and never mutate defaults or another user',()=>{
 const key=highlightIdentity(entry);const first=setHighlightOverride(DEFAULT_HIGHLIGHTS,key,false);const hidden=evaluateHighlight(entry,{now,facts:[fact],state:first});
 assert.equal(hidden.general,true);assert.equal(hidden.selected,false);assert.equal(evaluateHighlight(entry,{now,facts:[fact]}).selected,true);
 const reset=setHighlightOverride(first,key,null);assert.equal(evaluateHighlight(entry,{now,facts:[fact],state:reset}).selected,true);assert.deepEqual(DEFAULT_HIGHLIGHTS.overrides,{});
 const manual=setHighlightOverride(DEFAULT_HIGHLIGHTS,key,true);assert.equal(evaluateHighlight(entry,{now,state:manual}).origin,'manual');assert.equal(evaluateHighlight(entry,{now,state:manual}).general,false);
});
test('criteria finite grid leaves general reasons unchanged and highlights an unlimited set',()=>{
 for(let mask=0;mask<256;mask++){
  const state={...DEFAULT_HIGHLIGHTS,enabled:CRITERIA.filter((_,i)=>Boolean(mask&(1<<i)))};
  const result=evaluateHighlight(entry,{now,state,facts:[fact],prefs:{leagues:['test-division'],clubs:[]}});
  assert.equal(result.general,true);assert.equal(result.selected,state.enabled.includes('stakes')||state.enabled.includes('favorites'));
 }
 const fixtures=Array.from({length:12},(_,i)=>({...entry,id:'test-'+i,competitionSlug:'svns-test'}));assert.equal(fixtures.filter(e=>evaluateHighlight(e,{now}).selected).length,12);
});
test('country and team preferences need exact known metadata; malformed storage cannot install general facts',()=>{
 const state=parseHighlightState({version:1,enabled:['favorites','bad'],countries:['FR','xx','UNKNOWN'],overrides:{bad:true},facts:[fact]});
 assert.deepEqual(state.enabled,['favorites']);assert.deepEqual(state.countries,['FR']);assert.equal('facts' in state,false);
 assert.equal(evaluateHighlight(entry,{now,state,country:'FR'}).origin,'personal');assert.equal(evaluateHighlight(entry,{now,state}).selected,false);
 for(const input of [null,[],true,{version:2},{version:1,enabled:null,countries:{}}])assert.equal(parseHighlightState(input).version,1);
});
test('admin reviewed exclusion is global only; personal inclusion still works',()=>{
 const exclusion={...fact,code:'editorial' as const,action:'exclude' as const};
 assert.equal(evaluateHighlight(entry,{now,facts:[fact,exclusion]}).general,false);
 const state=setHighlightOverride(DEFAULT_HIGHLIGHTS,highlightIdentity(entry),true);assert.equal(evaluateHighlight(entry,{now,facts:[exclusion],state}).selected,true);
});
test('table adapter rejects stale rounds, editions, duplicate identities and distant fixtures',()=>{
 const table={competitionSlug:'test-division',season:'2026',sourceUrl:'https://official.example.test/table',checkedAt:'2026-12-01T12:00:00Z',roundDate:'2026-11-30',phase:'regular',rows:[{slug:'test-home',position:1},{slug:'test-away',position:4}]};
 const schedule={competitionSlug:'int-world-cup',season:'2027',sourceUrl:'https://official.example.test/schedule',checkedAt:'2026-12-01',matches:[]};
 assert.equal(buildHighlightFacts([entry],[table],schedule,now).length,1);
 for(const patch of [{checkedAt:'2026-10-01'},{roundDate:'2026-10-01'},{season:'2025'},{rows:[...table.rows,table.rows[0]]},{phase:'pool'},{phase:'knockout'},{phase:undefined},{rows:[{slug:'test-home',position:1},{slug:'test-away',position:5}]}])assert.equal(buildHighlightFacts([entry],[{...table,...patch}],schedule,now).length,0);
 assert.equal(buildHighlightFacts([{...entry,startsAt:'2027-01-01T00:00:00Z'}],[table],schedule,now).length,0);
});

test('official phase adapter requires unique exact schedule identity and resolved source teams',()=>{
 const fixture={...entry,competitionSlug:'int-world-cup',season:'2027',matchId:-20270052};
 const row={number:52,startsAt:entry.startsAt!,homeSlug:'test-home',awaySlug:'test-away'};
 const schedule={competitionSlug:'int-world-cup',season:'2027',sourceUrl:'https://official.example.test/schedule',checkedAt:'2026-12-01',matches:[row]};
 assert.equal(buildHighlightFacts([fixture],[],schedule,now).length,1);
 for(const matches of [[{...row,homeSlug:null,awaySlug:null}],[{...row,homeSlug:'wrong'}],[{...row,awaySlug:'wrong'}],[row,row]])assert.equal(buildHighlightFacts([fixture],[],{...schedule,matches},now).length,0,'unresolved, mismatched or ambiguous official teams cannot establish a phase fact');
});

test('malformed fixture time and duplicated official number cannot authorize sports facts',()=>{
 const table={competitionSlug:'test-division',season:'2026',sourceUrl:'https://official.example.test/table',checkedAt:'2026-12-01T12:00:00Z',roundDate:'2026-11-30',phase:'regular',rows:[{slug:'test-home',position:1},{slug:'test-away',position:2}]};
 const schedule={competitionSlug:'int-world-cup',season:'2027',sourceUrl:'https://official.example.test/schedule',checkedAt:'2026-12-01T00:00:00Z',matches:[{number:52,startsAt:entry.startsAt!,homeSlug:'test-home',awaySlug:'test-away'},{number:52,startsAt:'2026-12-06T00:00:00Z',homeSlug:'test-home',awaySlug:'test-away'}]};
 assert.deepEqual(buildHighlightFacts([{...entry,startsAt:'invalid'}],[table],schedule,now),[]);
 assert.deepEqual(buildHighlightFacts([{...entry,competitionSlug:'int-world-cup',season:'2027',matchId:-20270052}],[],schedule,now),[]);
});
test('general fact input rejects personal reason codes and unknown administrative actions',()=>{
 for(const code of ['favorite-team','favorite-competition','favorite-country'] as const)assert.equal(evaluateHighlight(entry,{now,facts:[{...fact,code}]}).general,false);
 assert.equal(evaluateHighlight(entry,{now,facts:[{...fact,action:'unknown' as never}]}).general,false);
});

test('table evidence expires at the round-age boundary without reloading source data',()=>{
 const round='2026-11-19T12:00:00Z';const boundary=Date.parse(round)+14*86400000;
 const table={competitionSlug:'test-division',season:'2026',sourceUrl:'https://official.example.test/table',checkedAt:'2026-12-01T12:00:00Z',roundDate:round,phase:'regular',rows:[{slug:'test-home',position:1},{slug:'test-away',position:2}]};
 const schedule={competitionSlug:'other',season:'2027',sourceUrl:'https://official.example.test/schedule',checkedAt:'2026-12-01',matches:[]};
 const facts=buildHighlightFacts([entry],[table],schedule,now);assert.equal(facts.length,1);assert.equal(Date.parse(facts[0].expiresAt),boundary);
 assert.equal(evaluateHighlight(entry,{now:boundary+1,facts}).general,false);
});
test('direct include and exclude corrections cannot authorize an invalid kickoff',()=>{
 const invalid={...entry,startsAt:'invalid'};assert.equal(evaluateHighlight(invalid,{now,facts:[{...fact,identity:highlightIdentity(invalid),action:'include'}]}).general,false);
 const national={...invalid,competitionSlug:'int-world-cup'};assert.equal(evaluateHighlight(national,{now,facts:[{...fact,identity:highlightIdentity(national),action:'exclude'}]}).general,true);
});
