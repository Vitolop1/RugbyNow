import assert from 'node:assert/strict';
import test from 'node:test';
import {buildFixtureTimeline,type TimelineEntry} from '../lib/fixtureTimeline';
test('finite timezone/status grid preserves eligible IDs and chronological local days',()=>{
 for(const timeZone of ['America/Argentina/Buenos_Aires','Pacific/Auckland','Pacific/Honolulu','Europe/Paris'])for(const status of ['NS','FT','CANC','LIVE','HT','unknown'])for(const hour of [0,1,12,23]){
  const startsAt=`2026-12-02T${String(hour).padStart(2,'0')}:00:00Z`;
  const row:TimelineEntry={id:'source',date:'2026-12-02',startsAt,status};
  const before=JSON.stringify(row);const day=new Intl.DateTimeFormat('en-CA',{timeZone}).format(new Date(startsAt));
  const result=buildFixtureTimeline({entries:[row],fromDate:'2026-12-01',timeZone,includeFromDate:false});
  const eligible=day>'2026-12-01'&&!['FT','CANC'].includes(status);
  assert.equal(result.total,eligible?1:0);if(eligible)assert.equal(result.groups[0].date,day);assert.equal(JSON.stringify(row),before);
 }
});
