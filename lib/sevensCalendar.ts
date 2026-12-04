// Prompt: prompts/sevens-calendar.prompt.md

export type CalendarLang = "es" | "en" | "fr" | "it";
export type SevensStop = { id:string; city:string; startsOn:string; endsOn:string; venue:string; season:string; phase:"series"|"championship"; source:string; calendarSource:string; licenseUrl:string; verifiedOn:string };
const day=(value:unknown):value is string=>typeof value==="string"&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)&&Number.isFinite(Date.parse(value+"T12:00:00Z"))&&new Date(value+"T12:00:00Z").toISOString().slice(0,10)===value;
function safe(value:unknown,host:string){try{const u=new URL(String(value));return u.protocol==="https:"&&u.hostname===host&&!u.username&&!u.password;}catch{return false;}}
export function verifiedSevensStops(catalog:unknown):SevensStop[]{
 if(!catalog||typeof catalog!=="object"||!Array.isArray((catalog as {events?:unknown}).events))return [];
 const rows=(catalog as {events:unknown[]}).events, ids=new Set<string>(), hosts=new Set<string>(), editions=new Set<string>(), out:SevensStop[]=[];
 for(const raw of rows){
  if(!raw||typeof raw!=="object")return [];const row=raw as Record<string,unknown>;
  if(!["id","city","venue","season"].every(k=>typeof row[k]==="string"&&String(row[k]).trim().length>0&&String(row[k]).length<200)
   ||!day(row.startsOn)||!day(row.endsOn)||!day(row.verifiedOn)||row.endsOn<row.startsOn
   ||row.discipline!=="rugby-sevens"||!Array.isArray(row.genders)||row.genders.length!==2||!row.genders.includes("men")||!row.genders.includes("women")
   ||!safe(row.source,"www.world.rugby")||!safe(row.licensedCalendarSource,"en.wikipedia.org")
   ||row.license!=="CC-BY-SA-4.0"||row.licenseUrl!=="https://creativecommons.org/licenses/by-sa/4.0/"
   ||!["series","championship"].includes(String(row.phase))||ids.has(String(row.id)))return [];
  const years=String(row.season).match(/^([0-9]{4})\/([0-9]{4})$/);
  if(!years||Number(years[2])!==Number(years[1])+1||row.startsOn.slice(0,4)<years[1]||row.endsOn.slice(0,4)>years[2])return [];
  const hostKey=String(row.season)+"|"+String(row.city).trim().toLowerCase();
  const canonical=[row.competitionSlug,...(Array.isArray(row.competitionAliases)?row.competitionAliases:[])].map(slug=>String(row.season)+"|"+String(slug));
  if(typeof row.competitionSlug!=="string"||hosts.has(hostKey)||canonical.some(key=>editions.has(key)))return [];
  hosts.add(hostKey);canonical.forEach(key=>editions.add(key));
  ids.add(String(row.id));out.push({id:String(row.id),city:String(row.city),startsOn:row.startsOn,endsOn:row.endsOn,venue:String(row.venue),season:String(row.season),phase:row.phase as SevensStop["phase"],source:String(row.source),calendarSource:String(row.licensedCalendarSource),licenseUrl:String(row.licenseUrl),verifiedOn:row.verifiedOn});
 }
 return out.sort((a,b)=>a.startsOn.localeCompare(b.startsOn)||a.id.localeCompare(b.id));
}
const cities:Record<CalendarLang,Record<string,string>>={es:{"Cape Town":"Ciudad del Cabo","New York":"Nueva York",Bordeaux:"Burdeos"},en:{},fr:{"Cape Town":"Le Cap","New York":"New York"},it:{"Cape Town":"Città del Capo","New York":"New York"}};
export const sevensCity=(stop:SevensStop,lang:CalendarLang)=>cities[lang][stop.city]||stop.city;
const normalize=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase();
export function searchSevensStops(stops:readonly SevensStop[],query:string,lang:CalendarLang){const q=normalize(query.trim());return stops.filter(stop=>normalize([stop.city,sevensCity(stop,lang),stop.venue,stop.season].join(" ")).includes(q));}
export function nextSevensStop(stops:readonly SevensStop[],today:string){return day(today)?stops.find(stop=>stop.endsOn>=today):undefined;}
export function sevensDate(value:string,lang:CalendarLang){return new Intl.DateTimeFormat(({es:"es-AR",en:"en-GB",fr:"fr-FR",it:"it-IT"})[lang],{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(value+"T12:00:00Z"));}
export const SEVENS_COPY={
 es:{title:"Seven · Calendario SVNS",intro:"Sedes y fechas verificadas · masculino y femenino",next:"Próxima sede",all:"Ver todas las sedes",note:"Los cruces, horarios, grupos y resultados se incorporan cuando están verificados.",series:"Serie",championship:"Campeonato mundial",official:"Calendario oficial",credit:"Calendario: colaboradores de Wikipedia · CC BY-SA 4.0",empty:"Sin calendario verificado disponible."},
 en:{title:"Sevens · SVNS calendar",intro:"Verified venues and dates · men and women",next:"Next venue",all:"View all venues",note:"Fixtures, kickoffs, pools and results are added when verified.",series:"Series",championship:"World Championship",official:"Official calendar",credit:"Calendar: Wikipedia contributors · CC BY-SA 4.0",empty:"No verified calendar available."},
 fr:{title:"Rugby à 7 · Calendrier SVNS",intro:"Sites et dates vérifiés · hommes et femmes",next:"Prochaine étape",all:"Voir toutes les étapes",note:"Matchs, horaires, poules et résultats sont ajoutés après vérification.",series:"Série",championship:"Championnat du monde",official:"Calendrier officiel",credit:"Calendrier : contributeurs de Wikipédia · CC BY-SA 4.0",empty:"Aucun calendrier vérifié disponible."},
 it:{title:"Rugby a 7 · Calendario SVNS",intro:"Sedi e date verificate · uomini e donne",next:"Prossima tappa",all:"Vedi tutte le tappe",note:"Partite, orari, gironi e risultati vengono aggiunti dopo la verifica.",series:"Serie",championship:"Campionato mondiale",official:"Calendario ufficiale",credit:"Calendario: contributori di Wikipedia · CC BY-SA 4.0",empty:"Nessun calendario verificato disponibile."},
};
