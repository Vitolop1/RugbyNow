// Prompt: prompts/agenda-context.prompt.md

import Link from 'next/link';
import {AGENDA_CONTEXT_COPY,classifyCompetition} from '@/lib/agendaCompetition';
import {getLeagueLogo} from '@/lib/assets';
import type {Lang} from '@/lib/usePrefs';
import s from './agendaContext.module.css';
export default function AgendaCompetitionHeader({name,slug,season,count,lang,linked=true}:{name:string;slug?:string;season?:string;count:number;lang:Lang;linked?:boolean}){
 const c=AGENDA_CONTEXT_COPY[lang];const meta=classifyCompetition({slug,name});
 return <header className={s.competitionHeader} data-agenda-competition={slug||name}>
  <img className={s.logo} src={getLeagueLogo(slug)} alt="" width={36} height={36}/>
  <div className={s.identity}><p className={s.kicker}>{c[meta.group]} <span aria-hidden="true">/</span> {c[meta.type]}</p>
   <h4>{slug&&linked?<Link href={`/leagues/${slug}`}>{name}</Link>:name}</h4>
   {season&&<span className={s.edition}>{season}</span>}
  </div>
  <span className={s.count}>{count} {count===1?c.fixture:c.fixtures}</span>
  {slug&&linked&&<Link className={s.hub} href={`/leagues/${slug}`} aria-label={`${c.hub}: ${name}`}>{c.hub} <span aria-hidden="true">↗</span></Link>}
 </header>;
}
