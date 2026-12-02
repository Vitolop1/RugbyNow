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
test('bounded exhaustive competition/edition runs preserve every ordered identity without mutation',()=>{
 for(let n=0;n<729;n++){
  let value=n;const entries=Array.from({length:6},(_,i)=>{const v=value%3;value=Math.floor(value/3);return {id:String(i),competition:'Source '+v,competitionSlug:v===2?undefined:'competition-'+v,season:i%2?'2027':'2026'};});
  const before=JSON.stringify(entries);const groups=competitionRuns(entries);
  assert.deepEqual(groups.flat(),entries);assert.equal(JSON.stringify(entries),before);
  for(const group of groups)assert.ok(group.every(e=>e.season===group[0].season&&(e.competitionSlug||e.competition)===(group[0].competitionSlug||group[0].competition)));
 }
 assert.deepEqual(competitionRuns([]),[]);
 const a={id:'first',competition:'A',season:'2026'}, b={id:'second',competition:'B',season:'2026'};
 assert.deepEqual(competitionRuns([a,b,{...a,id:'third'}]).map(g=>g.map(x=>x.id)),[['first'],['second'],['third']]);
 assert.deepEqual(competitionRuns([a,{...a,id:'another'}]).map(g=>g.length),[2]);
});
test('four language dictionaries cover every category and context control',()=>{
 for(const lang of ['es','en','fr','it'] as const){const c=AGENDA_CONTEXT_COPY[lang];for(const key of [...COMPETITION_GROUPS,'national','cup','league','competition','all','explore','following','hub'] as const)assert.ok(c[key].trim());}
});

test('identity boundaries and unknown regional slugs stay honest',()=>{
 assert.deepEqual(classifyCompetition({slug:'ar-unverified',name:'Unknown'}),{group:'other',type:'competition'});
 const a={id:'one',competitionSlug:'known',competition:'Source A',season:'2026'};
 assert.deepEqual(competitionRuns([a,{...a,id:'two',competition:'Source B'}]).map(g=>g.map(e=>e.id)),[['one'],['two']]);
});

test('exact selection excludes all other competitions and reset retains every identity',()=>{
 const entries=[{id:'a',competitionSlug:'fr-pro-d2'},{id:'b',competitionSlug:'fr-top14'},{id:'c'}];
 for(const selected of ['', 'fr-pro-d2','fr-top14','unknown']){
  const expected=selected===''?['a','b','c']:selected==='fr-pro-d2'?['a']:selected==='fr-top14'?['b']:[];
  assert.deepEqual(entries.filter(e=>matchesCompetition(e,selected)).map(e=>e.id),expected);
 }
});
