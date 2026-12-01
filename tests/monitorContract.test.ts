import assert from 'node:assert/strict';
import test from 'node:test';
import {lnrCollectionStatus} from '../lib/lnrLiveMonitor';
import {assessLiveMonitor} from '../lib/liveHealth';

test('collector status decisions preserve successful and failed evidence through the real health consumer',()=>{
 const observed={slug:'fr-top14',status:'observed',matches:7,active:1};
 const failed={slug:'fr-pro-d2',status:'failed',matches:0,active:0};
 for(const sources of [[],[observed],[failed],[observed,failed]]){
  const expected=sources.some(s=>s.status==='failed')?'failed':sources.length?'observed':'idle';
  const status=lnrCollectionStatus(sources);
  assert.equal(status,expected,'the producer must retain the established consumer status contract');
  const finishedAt='2026-12-01T12:00:00.000Z';
  const report={status,sources,finishedAt,mode:'shadow',writesResults:false};
  const result=assessLiveMonitor({report,now:Date.parse(finishedAt)});
  assert.equal(result.health.scheduler.state,'healthy');
  assert.equal(result.health.source.state,expected);
  assert.equal(result.health.source.observedSources,sources.filter(s=>s.status==='observed').length);
  assert.equal(result.health.source.failedSources,sources.filter(s=>s.status==='failed').length);
  assert.equal(result.health.source.matches,sources.reduce((n,s)=>n+s.matches,0));
  assert.equal(result.health.production.state,'not-verified');
 }
});
