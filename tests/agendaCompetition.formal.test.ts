import test from 'node:test';
import assert from 'node:assert/strict';
import {AGENDA_CREST_SIZE,AGENDA_CONTEXT_COPY,classifyCompetition,competitionRuns,COMPETITION_GROUPS,matchesCompetition} from '../lib/agendaCompetition';
test('known competitions distinguish national rugby, cups, Americas, leagues and Sevens without inventing unknown categories',()=>{
 assert.deepEqual(classifyCompetition({slug:'sra',name:'Super Rugby Américas'}),{group:'americas',type:'league'});
 assert.deepEqual(classifyCompetition({slug:'int-six-nations',name:'Six Nations'}),{group:'selections',type:'national'});
 assert.equal(classifyCompetition({slug:'eu-champions-cup',name:'Champions Cup'}).group,'cups');
 assert.equal(classifyCompetition({slug:'svns-dubai',name:'SVNS Dubai'}).group,'seven');
 assert.equal(classifyCompetition({slug:'fr-pro-d2',name:'Pro D2'}).group,'europe');
 for(const name of ['Women Under 20 Seven World Cup','Argentina','Club de Europa','International Cup'])assert.deepEqual(classifyCompetition({slug:'unknown',name}),{group:'other',type:'competition'});
 for(const country_code of ['AR','FR','US','NZ'])assert.notEqual(classifyCompetition({name:'Known country only',country_code}).group,'other');
 assert.ok(AGENDA_CREST_SIZE>=38);
});
test('729 whole-day worlds preserve all identities, first kickoff ordering and immutability',()=>{
 for(let n=0;n<729;n++){
  let value=n;
  const entries=Array.from({length:6},(_,i)=>{
   const v=value%3;value=Math.floor(value/3);
   return {id:String(i),competition:'Source '+v,competitionSlug:v===2?undefined:'competition-'+v,
     season:i%2?'2027':'2026',startsAt:i===0?null:`2026-10-22T1${i}:00:00Z`};
  }).reverse();
  const before=JSON.stringify(entries);
  const key=(e:typeof entries[number])=>JSON.stringify([e.competitionSlug,e.competition,e.season]);
  const order=(e:typeof entries[number])=>e.startsAt?Date.parse(e.startsAt):Infinity;
  const baseline=[...entries].sort((a,b)=>order(a)-order(b));
  const orderedKeys=[...new Set(baseline.map(key))];
  const groups=competitionRuns(entries);
  assert.deepEqual(groups,orderedKeys.map(identity=>baseline.filter(entry=>key(entry)===identity)));
  assert.deepEqual(groups.flat().map(e=>e.id).sort(),entries.map(e=>e.id).sort());
  assert.equal(JSON.stringify(entries),before);
 }
 assert.deepEqual(competitionRuns([]),[]);
});
test('interleaved Pro D2 is one group per edition and modality; slugs trump conflicting source labels',()=>{
 const a={id:'first',competition:'Pro D2',competitionSlug:'fr-pro-d2',season:'2026/2027',startsAt:'2026-10-22T11:00:00Z'};
 const b={...a,id:'second',competition:'Top 14',competitionSlug:'fr-top14',startsAt:'2026-10-22T12:00:00Z'};
 const c={...a,id:'third',competition:'Pro D2 · France',startsAt:'2026-10-22T13:00:00Z'};
 const d={...a,id:'other-edition',season:'2025/2026',startsAt:'2026-10-22T14:00:00Z'};
 const e={...a,id:'other-discipline',discipline:'rugby-sevens' as const,startsAt:'2026-10-22T15:00:00Z'};
 const f={...a,id:'no-catalogue',competition:'fr-pro-d2',competitionSlug:undefined,startsAt:null};
 assert.deepEqual(competitionRuns([f,d,a,b,c,e]).map(g=>g.map(x=>x.id)),[['first','third'],['second'],['other-edition'],['other-discipline'],['no-catalogue']]);
 assert.deepEqual(competitionRuns([f,d,a,b,c,e],['fr-top14']).map(g=>g.map(x=>x.id)),[['second'],['first','third'],['other-edition'],['other-discipline'],['no-catalogue']]);
});
test('four language dictionaries cover every category and context control',()=>{
 for(const lang of ['es','en','fr','it'] as const){const c=AGENDA_CONTEXT_COPY[lang];for(const key of [...COMPETITION_GROUPS,'national','cup','league','competition','all','explore','following','hub'] as const)assert.ok(c[key].trim());}
});

test('identity boundaries and unknown regional slugs stay honest',()=>{
 assert.deepEqual(classifyCompetition({slug:'ar-unverified',name:'Unknown'}),{group:'other',type:'competition'});
 const a={id:'one',competitionSlug:'known',competition:'Source A',season:'2026'};
 assert.deepEqual(competitionRuns([{...a,competitionSlug:undefined},{...a,id:'two',competitionSlug:undefined,competition:'Source B'}]).map(g=>g.map(e=>e.id)),[['one'],['two']]);
});

test('exact selection excludes all other competitions and reset retains every identity',()=>{
 const entries=[{id:'a',competitionSlug:'fr-pro-d2'},{id:'b',competitionSlug:'fr-top14'},{id:'c'}];
 for(const selected of ['', 'fr-pro-d2','fr-top14','unknown']){
  const expected=selected===''?['a','b','c']:selected==='fr-pro-d2'?['a']:selected==='fr-top14'?['b']:[];
  assert.deepEqual(entries.filter(e=>matchesCompetition(e,selected)).map(e=>e.id),expected);
 }
});
