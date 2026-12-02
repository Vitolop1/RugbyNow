import assert from 'node:assert/strict';
import test from 'node:test';
import {getSnapshotLeagueData} from '../lib/supabaseSnapshot';
test('calendar preserves the resolved assignment of all Six Nations round-one fixtures',()=>{
 const all=getSnapshotLeagueData('int-six-nations','2026-12-01',null,true)!;
 const first=getSnapshotLeagueData('int-six-nations','2026-12-01',1,false)!;
 assert.equal(first.matches.length,3);
 const selected=all.matches.filter(m=>('resolvedRound' in m?m.resolvedRound:undefined)===1);
 assert.deepEqual(selected.map(m=>m.id).sort(),first.matches.map(m=>m.id).sort());
 assert.ok(selected.some(m=>m.round!==1),'raw source rounds differ and must not truncate the resolved group');
});
