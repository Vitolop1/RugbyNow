import assert from 'node:assert/strict';
import test from 'node:test';
import {agendaSurfaceState,buildFixtureTimeline,type TimelineEntry} from '../lib/fixtureTimeline';
const item=(id:string,date='2026-12-03',startsAt:string|null=date+'T18:00:00Z',status='NS'):TimelineEntry=>({id,date,startsAt,status});
const timeline=(entries:TimelineEntry[],extra={})=>buildFixtureTimeline({entries,fromDate:'2026-12-01',timeZone:'America/Argentina/Buenos_Aires',...extra});
test('future days are explicit, sorted and complete, excluding completed/cancelled entries and shows',()=>{
 const entries=[item('later','2027-10-04'),item('early','2026-12-03','2026-12-03T12:00:00Z'),item('late'),item('done','2026-12-03',null,'FT'),item('cancel','2026-12-03',null,'CANC'),{...item('show'),kind:'show' as const}];
 assert.deepEqual(timeline(entries),{groups:[{date:'2026-12-03',ids:['early','late']},{date:'2027-10-04',ids:['later']}],total:3});
});
test('known kickoff determines local day; unknown time is never shifted or invented',()=>{
 const rows=[item('utc-cross','2026-12-02','2026-12-02T01:00:00Z'),item('unknown','2026-12-02',null)];
 assert.deepEqual(timeline(rows,{includeFromDate:false}),{groups:[{date:'2026-12-02',ids:['unknown']}],total:1});
 assert.deepEqual(timeline(rows,{timeZone:'Asia/Tokyo',includeFromDate:false}),{groups:[{date:'2026-12-02',ids:['utc-cross','unknown']}],total:2});
});
test('unknown kickoff sorts last, ties are stable, and only repeated IDs deduplicate',()=>{
 const rows=[item('z','2026-12-03',null),item('b'),item('a'),item('a','2026-12-10')];
 const before=JSON.stringify(rows);assert.deepEqual(timeline(rows).groups,[{date:'2026-12-03',ids:['a','b','z']}]);assert.equal(JSON.stringify(rows),before);
});
test('calendar and results modes retain recorded source states without inferring a final from time',()=>{
 const rows=[item('pending','2026-11-29'),item('future'),item('result','2026-11-29',null,'FT'),item('live','2026-12-03',null,'LIVE')];
 assert.equal(timeline(rows,{mode:'all'}).total,4);
 assert.deepEqual(timeline(rows,{mode:'results'}).groups,[{date:'2026-11-29',ids:['result']}]);
 assert.equal(rows[0].status,'NS');
});
test('invalid dates/instants are excluded; invalid browsing context fails explicitly',()=>{
 assert.equal(timeline([item('date','2026-02-30'),item('time','2026-12-03','garbage')]).total,0);
 assert.throws(()=>timeline([],{fromDate:'2026-02-30'}),RangeError);
 assert.throws(()=>timeline([],{timeZone:'Not/AZone'}),RangeError);
});
test('every recorded future ID remains reachable with no six-row or15day cutoff',()=>{
 const rows=Array.from({length:1000},(_,i)=>item('fixture-'+i,'2027-10-04'));
 const result=timeline(rows);assert.equal(result.total,1000);assert.equal(new Set(result.groups.flatMap(g=>g.ids)).size,1000);
});
test('empty/filtered/loading/error finite grid never converts failed reads into an empty day',()=>{
 for(const visible of [0,1])for(const busy of [false,true])for(const error of [false,true])for(const filtered of [false,true]){
  assert.equal(agendaSurfaceState({visible,busy,error,filtered}),visible>0?'ready':error?'error':busy?'loading':filtered?'filtered':'empty');
 }
});
