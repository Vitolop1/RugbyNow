// Prompt: prompts/smart-highlights.prompt.md

import type {DailyEntry} from './dailyAgenda';
export const CRITERIA=['rivalry','stakes','leaders','international','sevens','form','history','favorites'] as const;
export type Criterion=typeof CRITERIA[number];
export type ReasonCode='rivalry'|'final'|'semi'|'title'|'promotion'|'relegation'|'qualification'|'leaders'|'history'|'rematch'|'form'|'national'|'international'|'sevens'|'favorite-team'|'favorite-competition'|'favorite-country'|'editorial';
export type HighlightFact={identity:string;code:ReasonCode;sourceUrl:string;observedAt:string;expiresAt:string;action?:'include'|'exclude'};
export type HighlightState={version:1;enabled:Criterion[];countries:string[];overrides:Record<string,boolean>};
export type Reason={code:ReasonCode;scope:'general'|'personal';sourceUrl?:string};
export type HighlightDecision={general:boolean;automatic:boolean;selected:boolean;score:number;generalScore:number;origin:'manual'|'personal'|'automatic';reasons:Reason[]};
export const DEFAULT_HIGHLIGHTS:HighlightState={version:1,enabled:[...CRITERIA],countries:[],overrides:{}};
export const WEIGHTS:Record<ReasonCode,number>={rivalry:60,final:70,semi:50,title:60,promotion:60,relegation:60,qualification:60,leaders:35,history:30,rematch:30,form:30,national:25,international:20,sevens:20,'favorite-team':30,'favorite-competition':30,'favorite-country':25,editorial:60};
const criterion:Record<ReasonCode,Criterion>={rivalry:'rivalry',final:'stakes',semi:'stakes',title:'stakes',promotion:'stakes',relegation:'stakes',qualification:'stakes',leaders:'leaders',history:'history',rematch:'history',form:'form',national:'international',international:'international',sevens:'sevens','favorite-team':'favorites','favorite-competition':'favorites','favorite-country':'favorites',editorial:'stakes'};
const national=new Set(['int-world-cup','int-six-nations','int-nations-championship','int-rugby-championship']);
const international=new Set(['eu-champions-cup','eu-challenge-cup','int-super-rugby-pacific','int-united-rugby-championship']);
export function highlightIdentity(e:Pick<DailyEntry,'id'|'competitionSlug'|'season'|'homeSlug'|'awaySlug'|'startsAt'>){return JSON.stringify([e.competitionSlug??null,e.season??null,e.id,e.homeSlug??null,e.awaySlug??null,e.startsAt]);}
export function safeEvidenceUrl(value:unknown):value is string{if(typeof value!=='string')return false;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
export function parseHighlightState(value:unknown):HighlightState{
 const fresh=():HighlightState=>({version:1,enabled:[...CRITERIA],countries:[],overrides:{}});
 if(!value||typeof value!=='object'||Array.isArray(value))return fresh();
 const v=value as Record<string,unknown>;if(v.version!==1)return fresh();
 const overrides:Record<string,boolean>=Object.create(null);
 if(v.overrides&&typeof v.overrides==='object'&&!Array.isArray(v.overrides))for(const [key,on] of Object.entries(v.overrides)){if(typeof on==='boolean'&&key.startsWith('[')&&key.length<2000)overrides[key]=on;}
 return {version:1,enabled:Array.isArray(v.enabled)?[...new Set(v.enabled.filter((x):x is Criterion=>typeof x==='string'&&CRITERIA.includes(x as Criterion)))]:[...CRITERIA],countries:Array.isArray(v.countries)?[...new Set(v.countries.filter((x):x is string=>typeof x==='string'&&/^[A-Z]{2}$/.test(x)))]:[],overrides};
}
export function setHighlightOverride(state:HighlightState,key:string,value:boolean|null):HighlightState{const overrides={...state.overrides};if(value===null)delete overrides[key];else overrides[key]=value;return {...state,overrides};}
export function evaluateHighlight(e:DailyEntry,{now,state=DEFAULT_HIGHLIGHTS,facts=[],rivalries=[],prefs={leagues:[],clubs:[]},country}:{now:number;state?:HighlightState;facts?:readonly HighlightFact[];rivalries?:readonly {teams:readonly string[];competitions:readonly string[];sourceUrl:string}[];prefs?:{leagues:string[];clubs:string[]};country?:string}):HighlightDecision{
 const identity=highlightIdentity(e);const reasons:Reason[]=[];
 const add=(code:ReasonCode,scope:Reason['scope'],sourceUrl?:string)=>{if(!reasons.some(r=>r.code===code&&r.scope===scope))reasons.push({code,scope,...(sourceUrl?{sourceUrl}:{})});};
 const validFacts=facts.filter(f=>f&&f.identity===identity&&Object.hasOwn(WEIGHTS,f.code)&&!f.code.startsWith('favorite-')&&(f.action===undefined||f.action==='include'||f.action==='exclude')&&safeEvidenceUrl(f.sourceUrl)&&Number.isFinite(Date.parse(f.observedAt))&&Number.isFinite(Date.parse(f.expiresAt))&&Date.parse(f.observedAt)<=now&&now<=Date.parse(f.expiresAt)&&Date.parse(f.expiresAt)>=Date.parse(f.observedAt)&&!!e.competitionSlug&&!!e.season&&!!e.homeSlug&&!!e.awaySlug&&!!e.startsAt&&Number.isFinite(Date.parse(e.startsAt)));
 const excluded=validFacts.some(f=>f.action==='exclude');
 if(e.kind==='match'&&e.status!=='CANC'&&!excluded){
  const slug=e.competitionSlug||'';
  if(national.has(slug))add('national','general','https://www.world.rugby/tournaments');
  if(international.has(slug))add('international','general');
  if(slug.startsWith('svns-'))add('sevens','general','https://www.svns.com/');
  for(const r of rivalries)if(r.teams.length===2&&e.homeSlug&&e.awaySlug&&e.homeSlug!==e.awaySlug&&r.teams.includes(e.homeSlug)&&r.teams.includes(e.awaySlug)&&r.competitions.includes(slug)&&safeEvidenceUrl(r.sourceUrl))add('rivalry','general',r.sourceUrl);
  for(const f of validFacts)if(f.action!=='exclude')add(f.code,'general',f.sourceUrl);
 }
 if(e.kind==='match'){
  if(prefs.clubs.includes(e.homeSlug||'')||prefs.clubs.includes(e.awaySlug||''))add('favorite-team','personal');
  if(prefs.leagues.includes(e.competitionSlug||''))add('favorite-competition','personal');
  if(country&&state.countries.includes(country))add('favorite-country','personal');
 }
 const generalScore=reasons.filter(r=>r.scope==='general').reduce((s,r)=>s+WEIGHTS[r.code],0);
 const selectedReasons=reasons.filter(r=>state.enabled.includes(criterion[r.code]));const score=selectedReasons.reduce((s,r)=>s+WEIGHTS[r.code],0);const automatic=score>=20;
 const override=Object.hasOwn(state.overrides,identity)?state.overrides[identity]:undefined;
 return {general:generalScore>=20,automatic,selected:e.kind==='match'&&(override??automatic),score,generalScore,origin:override===true?'manual':selectedReasons.some(r=>r.scope==='personal')?'personal':'automatic',reasons};
}
