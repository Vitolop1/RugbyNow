// Prompt: prompts/live-experience.prompt.md

import {readSourceStatusDetail,sourceStatusLabel} from './sourceStatusDetail';
import {preferNewerReading} from './liveRefresh';
import type {Lang} from './usePrefs';
export function isObservedLive(state:string){return ['LIVE','HT','extra-time','shootout'].includes(state);}
export function observedMatchState(status:string,sourceUrl?:string|null){
 if(status==='FT'||status==='CANC')return status;
 const detail=readSourceStatusDetail(sourceUrl);
 return detail==='after-extra-time'||detail==='awarded'?'FT':detail||status;
}
export function observedSourceLabel(status:string,sourceUrl:string|null|undefined,lang:Lang){
 const detail=readSourceStatusDetail(sourceUrl);
 if((status==='FT'||status==='CANC')&&detail&&isObservedLive(detail))return null;
 return sourceStatusLabel(sourceUrl,lang);
}
export function liveMinuteLabel(label:string,state:string,minute:number|null|undefined){
 return isObservedLive(state)&&minute!==null&&minute!==undefined&&Number.isInteger(minute)&&minute>=0?`${label} ${minute}′`:label;
}

export function observedMatchReading<T extends {status:string;source_url?:string|null;updated_at?:string|null}>(current:T|undefined,incoming:T):T{
 if(!current)return incoming;
 const preferred=preferNewerReading(current,incoming,row=>row.updated_at);
 if(preferred===current)return current;
 const before=observedMatchState(current.status,current.source_url),after=observedMatchState(incoming.status,incoming.source_url);
 if((before==='FT'||before==='CANC')&&isObservedLive(after)){
  const a=Date.parse(current.updated_at||''),b=Date.parse(incoming.updated_at||'');
  if(!Number.isFinite(b)||(Number.isFinite(a)&&b<=a))return current;
 }
 return incoming;
}
