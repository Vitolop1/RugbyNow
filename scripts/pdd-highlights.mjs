// Prompt: prompts/smart-highlights.prompt.md

import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {evaluateHighlight,parseHighlightState,setHighlightOverride,highlightIdentity}=require('../lib/matchHighlights.ts');
try{
 const input=JSON.parse(readFileSync(0,'utf8')||'{}');
 let result;
 if(input.action==='state'){
  let state=parseHighlightState(input.state);if(input.entry&&input.override!==undefined)state=setHighlightOverride(state,highlightIdentity(input.entry),input.override);result=state;
 }else result=evaluateHighlight(input.entry,{...input.options,state:parseHighlightState(input.options?.state)});
 const pointers=process.argv.slice(2);const values=pointers.map(p=>p.split('/').slice(1).reduce((v,k)=>v?.[k],result)??null);
 console.log(JSON.stringify(!pointers.length?result:pointers.length===1?values[0]:values));
}catch(error){console.error(error.message);process.exitCode=1;}
