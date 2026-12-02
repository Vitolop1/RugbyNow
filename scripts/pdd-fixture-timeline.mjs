// Offline adapter: actual production modules; no AI or external services.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
// CSS layout is verified in a real browser, never inferred from server markup.
require.extensions['.css']=(module)=>{module.exports={__esModule:true,default:new Proxy({}, {get:(_,key)=>String(key)})};};
const {buildFixtureTimeline,agendaSurfaceState}=require('../lib/fixtureTimeline.ts');
const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');
const FixtureDayList=require('../app/components/FixtureDayList.tsx').default;
const {default:RugbyBall}=require('../app/components/RugbyBall.tsx');
try{
 const input=JSON.parse(readFileSync(0,'utf8')||'{}');let result;
 if(process.argv[2]==='timeline')result=input.surface==='state'?agendaSurfaceState(input):buildFixtureTimeline(input);
 else if(process.argv[2]==='state')result=agendaSurfaceState(input);
 else if(process.argv[2]==='ball')result={html:renderToStaticMarkup(React.createElement(RugbyBall,input))};
 else if(process.argv[2]==='screen'){
  const state={...input.state,visibleDays:input.state?.visibleDays??5};
  if(input.event?.kind==='more')state.visibleDays+=5;
  const html=renderToStaticMarkup(React.createElement(FixtureDayList,{groups:state.groups,lang:state.lang||'es',initialDays:state.visibleDays,renderFixture:id=>React.createElement('div',{key:id,'data-fixture-id':id},id)}));
  result={state,html,visibleIds:[...html.matchAll(/data-fixture-id="([^"]+)"/g)].map(x=>x[1]),dates:[...html.matchAll(/datetime="([^"]+)"/g)].map(x=>x[1]),hasMore:html.includes('<button')};
 }else throw Error('Unknown fixture adapter');
 const pointers=process.argv.slice(3);const values=pointers.map(pointer=>pointer.split('/').slice(1).reduce((value,key)=>value?.[key.replace(/~1/g,'/').replace(/~0/g,'~')],result)??null);
 console.log(JSON.stringify(!pointers.length?result:pointers.length===1?values[0]:values));
}catch(error){console.error(error.message);process.exitCode=1;}
