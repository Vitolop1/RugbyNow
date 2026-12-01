import assert from 'node:assert/strict';
import test from 'node:test';
import {parseMatchId} from '../lib/operationalHealth';
import {createInternationalBroadcastIndex} from '../lib/internationalBroadcasts';
import type {ConfirmedMatchBroadcast} from '../lib/matchBroadcasts';
import {isDiscoverableFixture} from '../lib/matchDiscovery';

test('finite ID grid rejects partial, fractional and unsafe identities before lookup',()=>{
 for(let n=-128;n<=128;n++){
  const value=String(n);
  assert.equal(parseMatchId(value),n===0?null:n);
  for(const suffix of ['oops','.5','e2','/1',' '])assert.equal(parseMatchId(value+suffix),null);
 }
 for(const value of ['9007199254740992','-9007199254740992',true,1,null,{},[]])assert.equal(parseMatchId(value),null);
});

test('finite TV grid never spreads confirmation across identities, editions or kickoff instants',()=>{
 const source:ConfirmedMatchBroadcast={id:'formal-source',competitionSlug:'fr-pro-d2',season:'2026-2027',home:'Montauban',away:'Oyonnax',startsAt:'2026-10-22T19:00:00Z',country:'FR',providerIds:['canal-plus-sport'],sourceName:'LNR',sourceUrl:'https://prod2.lnr.fr/feuille-de-match/2026-2027/j8/12068-montauban-oyonnax',checkedAt:'2026-10-20T12:00:00Z'};
 const lookup=createInternationalBroadcastIndex([source]);
 for(const season of ['2026-2027','2025-2026','2026-2029'])for(const home of ['Montauban','Oyonnax','Montauban reserves'])for(const competitionSlug of ['fr-pro-d2','fr-top14'])for(const seconds of [-1,0,1]){
  const query={...source,season,home,competitionSlug,startsAt:new Date(Date.parse(source.startsAt)+seconds*1000).toISOString()};
  assert.equal(lookup(query).length,season===source.season&&home===source.home&&competitionSlug===source.competitionSlug&&seconds===0?1:0);
 }
});

test('bounded discovery accepts only identified scheduled fixtures in the permitted UTC horizon',()=>{
 const now=Date.parse('2026-12-01T12:00:00Z');
 for(const status of ['NS','LIVE','HT','FT','CANC'])for(const sourceId of [null,'source-1'])for(let offset=-2;offset<=17;offset++){
  const matchDate=new Date(now+offset*86400000).toISOString().slice(0,10);
  assert.equal(isDiscoverableFixture({status,sourceId,matchDate},now),status==='NS'&&sourceId!==null&&offset>=0&&offset<=14);
 }
});
