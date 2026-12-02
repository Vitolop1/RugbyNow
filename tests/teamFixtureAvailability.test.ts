import assert from 'node:assert/strict';
import test from 'node:test';
import {getTeamPageData} from '../lib/teamPageData';
import {getLnrCalendarData} from '../lib/proD2CalendarData';
import {rugbyDiscipline} from '../lib/headToHead';

test('team pending calendar exposes every recorded fixture rather than a hidden six-row cutoff',()=>{
 const team=getTeamPageData('agen')!;assert.ok(team);
 const expected=getLnrCalendarData('fr-pro-d2')!.pending.filter(m=>m.homeSlug==='agen'||m.awaySlug==='agen');
 assert.ok(expected.length>6,'published calendar provides a meaningful regression');
 assert.deepEqual(team.pendingFixtures.map(m=>m.sourceId).sort((a,b)=>a-b),expected.map(m=>m.sourceId).sort((a,b)=>a-b));
});
test('team disciplines preserve exact identity and do not invent Argentina XV',()=>{
 for(const requested of ['rugby-union','rugby-sevens']){
  const team=getTeamPageData('argentina',requested)!;
  for(const competition of team.competitions)assert.equal(rugbyDiscipline(competition.slug),team.discipline.selected);
 }
 assert.notEqual(getTeamPageData('argentina')!.team.id,getTeamPageData('argentina-7s')!.team.id);
 assert.equal(getTeamPageData('argentina-xv'),null);
});
