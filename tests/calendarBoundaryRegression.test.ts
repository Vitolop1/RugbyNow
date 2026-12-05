import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyEntryState,isAgendaDate,type DailyEntry} from '../lib/dailyAgenda';
test('calendar rejects year zero consistently at its existing input guard',()=>{
 assert.equal(isAgendaDate('0000-12-31'),false);
 assert.equal(isAgendaDate('0001-01-01'),true);
});
test('a terminal source qualifier overrides a stale base LIVE state without inventing play',()=>{
 const entry={status:'LIVE',sourceUrl:'https://example.org/fixture',startsAt:'2026-12-04T20:00:00Z'} as DailyEntry;
 for(const qualifier of ['after-extra-time','awarded'])assert.equal(dailyEntryState({...entry,sourceUrl:entry.sourceUrl+'#rn_status='+qualifier},Date.parse('2026-12-04T21:00:00Z')),'FT',qualifier);
 for(const qualifier of ['extra-time','shootout'])assert.equal(dailyEntryState({...entry,sourceUrl:entry.sourceUrl+'#rn_status='+qualifier},Date.parse('2026-12-04T21:00:00Z')),qualifier);
});
