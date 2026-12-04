// Prompt: prompts/agenda-context.prompt.md

import {rugbyDiscipline, type RugbyDiscipline} from "./headToHead";

export const AGENDA_CREST_SIZE = 38;
export type CompetitionGroup = 'selections'|'cups'|'argentina'|'europe'|'americas'|'oceania'|'seven'|'other';
export type CompetitionIdentity = {slug?:string;name:string;country_code?:string|null;region?:string|null};
export const COMPETITION_GROUPS:CompetitionGroup[]=['selections','cups','argentina','europe','americas','oceania','seven','other'];
const national=new Set(['int-six-nations','int-world-cup','int-nations-championship','int-rugby-championship','int-autumn-nations-series']);
const european=new Set(['fr-top14','fr-pro-d2','en-premiership-rugby','it-serie-a-elite','int-united-rugby-championship']);
export function classifyCompetition(c:CompetitionIdentity):{group:CompetitionGroup;type:'national'|'cup'|'league'|'seven'|'competition'}{
 const slug=c.slug||'';
 if(slug.startsWith('svns-'))return {group:'seven',type:'seven'};
 if(national.has(slug))return {group:'selections',type:'national'};
 if(['eu-champions-cup','eu-challenge-cup'].includes(slug))return {group:'cups',type:'cup'};
 if(slug==='sra'||slug==='us-mlr')return {group:'americas',type:'league'};
 if(slug==='int-super-rugby-pacific')return {group:'oceania',type:'league'};
 if(european.has(slug))return {group:'europe',type:'league'};
 if(['ar-urba-top14','ar-liga-norte-grande'].includes(slug)||c.country_code==='AR')return {group:'argentina',type:'competition'};
 if(['FR','IT','GB','IE','ES','PT'].includes(c.country_code||''))return {group:'europe',type:'competition'};
 if(['US','CA','UY','CL','BR'].includes(c.country_code||''))return {group:'americas',type:'competition'};
 if(['NZ','AU','FJ'].includes(c.country_code||''))return {group:'oceania',type:'competition'};
 return {group:'other',type:'competition'};
}
export function matchesCompetition(entry:{competitionSlug?:string},selected:string){
 return !selected||entry.competitionSlug===selected;
}
type ScheduledCompetition = {
  competition: string;
  competitionSlug?: string;
  season?: string;
  discipline?: RugbyDiscipline;
  startsAt?: string | null;
};

export function competitionGroupKey(entry: ScheduledCompetition) {
  const identity = entry.competitionSlug ? ["catalogue", entry.competitionSlug] : ["source", entry.competition];
  const discipline = entry.discipline ?? (entry.competitionSlug ? rugbyDiscipline(entry.competitionSlug) : null);
  return JSON.stringify([...identity, entry.season ?? null, discipline]);
}

export function competitionRuns<T extends ScheduledCompetition>(entries: readonly T[], preferredSlugs: readonly string[] = []): T[][] {
  const ordered = entries.map(entry => {
    const kickoff = Date.parse(entry.startsAt ?? "");
    return { entry, kickoff: Number.isFinite(kickoff) ? kickoff : Infinity };
  }).sort((a, b) => a.kickoff - b.kickoff);
  const groups = new Map<string, T[]>();
  for (const { entry } of ordered) {
    const key = competitionGroupKey(entry);
    const group = groups.get(key);
    if (group) group.push(entry);
    else groups.set(key, [entry]);
  }
  const buckets = [...groups.values()];
  const priority = (group: T[]) => {
    const rank = preferredSlugs.indexOf(group[0].competitionSlug ?? "");
    return rank < 0 ? Infinity : rank;
  };
  return preferredSlugs.length ? buckets.sort((a,b) => priority(a) - priority(b)) : buckets;
}
export const AGENDA_CONTEXT_COPY={
 es:{selections:'Selecciones',cups:'Copas internacionales',argentina:'Argentina',europe:'Europa',americas:'América',oceania:'Oceanía',seven:'Seven',other:'Otras competiciones',national:'Selecciones · Rugby XV',cup:'Copa de clubes',league:'Liga de clubes',competition:'Competición',explore:'Explorar rugby',title:'Competiciones',all:'Todos los partidos',featured:'Destacadas',following:'Mis equipos y ligas',emptyFollowing:'Seguí equipos y ligas desde Configuración o con la estrella.',settings:'Personalizar mi agenda',follow:'Seguir liga',unfollow:'Dejar de seguir liga',fixture:'partido',fixtures:'partidos',hub:'Calendario y tabla',context:'Competición',home:'Local',away:'Visitante'},
 en:{selections:'National teams',cups:'International cups',argentina:'Argentina',europe:'Europe',americas:'Americas',oceania:'Oceania',seven:'Sevens',other:'Other competitions',national:'National teams · Rugby XV',cup:'Club cup',league:'Club league',competition:'Competition',explore:'Explore rugby',title:'Competitions',all:'All matches',featured:'Featured',following:'My teams and leagues',emptyFollowing:'Follow teams and leagues in Settings or with the star.',settings:'Customize my schedule',follow:'Follow league',unfollow:'Unfollow league',fixture:'match',fixtures:'matches',hub:'Fixtures and standings',context:'Competition',home:'Home',away:'Away'},
 fr:{selections:'Sélections',cups:'Coupes internationales',argentina:'Argentine',europe:'Europe',americas:'Amériques',oceania:'Océanie',seven:'Rugby à 7',other:'Autres compétitions',national:'Sélections · Rugby XV',cup:'Coupe de clubs',league:'Championnat de clubs',competition:'Compétition',explore:'Explorer le rugby',title:'Compétitions',all:'Tous les matchs',featured:'À la une',following:'Mes équipes et ligues',emptyFollowing:'Suivez les équipes et ligues dans les paramètres ou avec l’étoile.',settings:'Personnaliser mon agenda',follow:'Suivre la ligue',unfollow:'Ne plus suivre',fixture:'match',fixtures:'matchs',hub:'Calendrier et classement',context:'Compétition',home:'Domicile',away:'Extérieur'},
 it:{selections:'Nazionali',cups:'Coppe internazionali',argentina:'Argentina',europe:'Europa',americas:'Americhe',oceania:'Oceania',seven:'Rugby a 7',other:'Altre competizioni',national:'Nazionali · Rugby XV',cup:'Coppa per club',league:'Campionato per club',competition:'Competizione',explore:'Esplora il rugby',title:'Competizioni',all:'Tutte le partite',featured:'In evidenza',following:'Le mie squadre e leghe',emptyFollowing:'Segui squadre e leghe nelle impostazioni o con la stella.',settings:'Personalizza l’agenda',follow:'Segui la lega',unfollow:'Non seguire più',fixture:'partita',fixtures:'partite',hub:'Calendario e classifica',context:'Competizione',home:'Casa',away:'Trasferta'},
};
