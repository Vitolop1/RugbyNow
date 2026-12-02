// Prompt: prompts/smart-highlights.prompt.md

import type {DailyEntry} from './dailyAgenda';
import {highlightIdentity,safeEvidenceUrl,type HighlightFact} from './matchHighlights';
type Table={competitionSlug:string;season:string;sourceUrl:string;checkedAt:string;roundDate?:string|null;phase?:string;rows:{slug?:string;position?:number}[]};
type Schedule={competitionSlug:string;season:string;sourceUrl:string;checkedAt:string;matches:{number:number;startsAt:string;homeSlug?:string|null;awaySlug?:string|null}[]};
export function buildHighlightFacts(entries:readonly DailyEntry[],tables:readonly Table[],schedule:Schedule,now:number):HighlightFact[]{
 const facts:HighlightFact[]=[];const day=86400000;
 for(const entry of entries){
  if(!entry.startsAt||!entry.season||!entry.homeSlug||!entry.awaySlug)continue;
  const kickoff=Date.parse(entry.startsAt);if(!Number.isFinite(kickoff))continue;
  for(const table of tables){
   const observed=Date.parse(table.checkedAt),round=Date.parse(table.roundDate||'');
   if(table.competitionSlug!==entry.competitionSlug||table.season!==entry.season||table.phase!=='regular'||!safeEvidenceUrl(table.sourceUrl)||!Number.isFinite(observed)||!Number.isFinite(round)||observed>now||now-observed>7*day||round>now||now-round>14*day||kickoff<observed||kickoff>observed+14*day)continue;
   const home=table.rows.filter(row=>row.slug===entry.homeSlug),away=table.rows.filter(row=>row.slug===entry.awaySlug);
   if(home.length!==1||away.length!==1||home[0].slug===away[0].slug)continue;
   if([home[0].position,away[0].position].every(position=>Number.isInteger(position)&&position!>=1&&position!<=4))facts.push({identity:highlightIdentity(entry),code:'leaders',sourceUrl:table.sourceUrl,observedAt:table.checkedAt,expiresAt:new Date(Math.min(observed+7*day,round+14*day,kickoff+day)).toISOString()});
  }
  if(entry.competitionSlug===schedule.competitionSlug&&entry.season===schedule.season&&safeEvidenceUrl(schedule.sourceUrl)){
   const rows=schedule.matches.filter(row=>entry.matchId===-(20270000+row.number));
   const row=rows.length===1&&rows[0].startsAt===entry.startsAt&&rows[0].homeSlug===entry.homeSlug&&rows[0].awaySlug===entry.awaySlug?rows[0]:undefined;
   if(row&&[49,50,52].includes(row.number))facts.push({identity:highlightIdentity(entry),code:row.number===52?'final':'semi',sourceUrl:schedule.sourceUrl,observedAt:schedule.checkedAt,expiresAt:new Date(kickoff+day).toISOString()});
  }
 }
 return facts;
}
