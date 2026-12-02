// Prompt: prompts/fixture-timeline.prompt.md

export type TimelineEntry = {id:string;date:string;startsAt:string|null;status:string;kind?:'match'|'show'};
export type FixtureDay = {date:string;ids:string[]};
function isTimelineDate(value:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const at=new Date(value+'T12:00:00Z');return Number.isFinite(at.getTime())&&at.toISOString().slice(0,10)===value;
}
export function buildFixtureTimeline({entries,fromDate,timeZone,mode='upcoming',includeFromDate=true}:{entries:readonly TimelineEntry[];fromDate:string;timeZone:string;mode?:'upcoming'|'all'|'results';includeFromDate?:boolean}):{groups:FixtureDay[];total:number}{
  if(!isTimelineDate(fromDate))throw new RangeError('Invalid reference date');
  const formatter=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
  const seen=new Set<string>();const rows:{id:string;day:string;instant:number|null}[]=[];
  for(const entry of entries){
    if(entry.kind==='show'||!isTimelineDate(entry.date))continue;
    const instant=entry.startsAt===null?null:Date.parse(entry.startsAt);
    if(instant!==null&&!Number.isFinite(instant))continue;
    const day=instant===null?entry.date:formatter.format(new Date(instant));
    if(seen.has(entry.id))continue;
    if(mode==='upcoming'&&((includeFromDate?day<fromDate:day<=fromDate)||['FT','CANC'].includes(entry.status)))continue;
    if(mode==='results'&&entry.status!=='FT')continue;
    seen.add(entry.id);rows.push({id:entry.id,day,instant});
  }
  rows.sort((a,b)=>a.day.localeCompare(b.day)||(a.instant===null?Infinity:a.instant)-(b.instant===null?Infinity:b.instant)||a.id.localeCompare(b.id));
  const grouped=new Map<string,string[]>();
  for(const row of rows){const ids=grouped.get(row.day)||[];ids.push(row.id);grouped.set(row.day,ids);}
  return {groups:[...grouped].map(([date,ids])=>({date,ids})),total:rows.length};
}
export function agendaSurfaceState({busy,error,visible,filtered}:{busy:boolean;error:boolean;visible:number;filtered:boolean}):'ready'|'error'|'loading'|'filtered'|'empty'{
  return visible>0?'ready':error?'error':busy?'loading':filtered?'filtered':'empty';
}
