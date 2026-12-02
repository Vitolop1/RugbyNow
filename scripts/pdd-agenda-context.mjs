// Prompt: prompts/agenda-context.prompt.md

import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {toggleSlug}=require('../lib/competitionPrefs.ts');
const {AGENDA_CREST_SIZE,classifyCompetition,competitionRuns,matchesCompetition}=require('../lib/agendaCompetition.ts');
try {
 const input=JSON.parse(readFileSync(0,'utf8')||'{}');
 const following=input.surface==='selection'?toggleSlug([],input.selected):[];
 const result=input.surface==='selection'?{selected:input.entries.filter(e=>matchesCompetition(e,input.selected)).map(e=>e.id),reset:input.entries.filter(e=>matchesCompetition(e,'')).map(e=>e.id),following,unfollowed:toggleSlug(following,input.selected)}:input.surface==='classify'?classifyCompetition(input.competition):input.surface==='crest'?AGENDA_CREST_SIZE:competitionRuns(input.entries).map(group=>group.map(entry=>entry.id));
 const pointers=process.argv.slice(2);const values=pointers.map(pointer=>pointer.split('/').slice(1).reduce((v,k)=>v?.[k],result)??null);
 console.log(JSON.stringify(!pointers.length?result:pointers.length===1?values[0]:values));
}catch(error){console.error(error.message);process.exitCode=1;}
