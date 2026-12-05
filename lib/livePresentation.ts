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

type AgendaObservation={kind:string;matchId?:number;competitionSlug?:string;homeSlug?:string;awaySlug?:string;status:string;minute:number|null;homeScore:number|null;awayScore:number|null;updatedAt?:string|null;sourceUrl?:string|null};
export function overlayAgendaObservation<T extends {id:number;status:string;source_url?:string|null;updated_at?:string|null;home_team?:{slug:string|null}|null;away_team?:{slug:string|null}|null}>(row:T,entries:readonly AgendaObservation[],competitionSlug:string|undefined):T{
 if(!competitionSlug)return row;
 const entry=entries.find(e=>e.kind==='match'&&e.matchId===row.id&&e.competitionSlug===competitionSlug);
 if(!entry||!['NS','LIVE','HT','FT','CANC'].includes(entry.status))return row;
 if((row.home_team?.slug&&entry.homeSlug!==row.home_team.slug)||(row.away_team?.slug&&entry.awaySlug!==row.away_team.slug))return row;
 return observedMatchReading(row,{...row,status:entry.status,minute:entry.minute,home_score:entry.homeScore,away_score:entry.awayScore,updated_at:entry.updatedAt,source_url:entry.sourceUrl} as T);
}
