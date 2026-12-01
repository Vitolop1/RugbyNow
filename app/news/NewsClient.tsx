"use client";
import {useState} from "react";
import PlayerUpdates from "@/app/components/PlayerUpdates";
import {getPlayerUpdates} from "@/lib/playerUpdates";
import PortalShell from "@/app/components/PortalShell";
import {usePrefs} from "@/lib/usePrefs";
import {NEWS_SOURCES,type NewsData} from "@/lib/news";
import {NEWS_DIRECTORIES,NEWS_MARKETS} from "@/lib/newsSources";
const copy={es:["Noticias de rugby","Titulares de las fuentes originales. Abrí cada nota para leerla completa.","Todas las fuentes","No hay titulares recientes disponibles. Podés consultar los medios directamente.","Algunas fuentes no respondieron. Se conservan titulares anteriores con su fecha original.","Idioma original"],en:["Rugby news","Headlines from original sources. Open each story to read the full article.","All sources","No recent headlines available. Visit the sources directly.","Some sources did not respond. Previous headlines retain their original publication dates.","Original language"],fr:["Actualités rugby","Titres des sources originales. Ouvrez chaque article pour le lire.","Toutes les sources","Aucun titre récent. Consultez les médias directement.","Certaines sources ne répondent pas. Les titres précédents conservent leur date originale.","Langue originale"],it:["Notizie di rugby","Titoli dalle fonti originali. Apri ogni articolo per leggerlo.","Tutte le fonti","Nessuna notizia recente. Consulta direttamente le fonti.","Alcune fonti non rispondono. I titoli precedenti conservano la data originale.","Lingua originale"]};
function NewsThumbnail({image,title}:{image?:string;title:string}){const [failed,setFailed]=useState(false);return <span className="rn-news-photo">{image&&!failed?<img src={image} alt="" width={160} height={160} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<span className="rn-news-photo-fallback"><img src="/icons/rugby-ball.svg" alt="" width={35} height={35}/><b>RUGBYNOW</b></span>}</span>;}

const labelsByLang = {
 es:{market:"Mercado de la fuente",allMarkets:"Todos los mercados",directory:"Fuentes internacionales",direct:"Sitio original · sin feed comprobado",health:"Estado de las fuentes",fresh:"Consultada",fallback:"No se pudo actualizar · titulares conservados",empty:"Consultada · sin novedades",unavailable:"No se pudo actualizar · sin titulares disponibles",success:"Última consulta exitosa",unknown:"Sin consulta exitosa registrada",search:"Buscar noticias",noMatch:"No hay titulares con estos filtros.",eng:"Inglaterra",world:"Internacional"},
 en:{market:"Source market",allMarkets:"All markets",directory:"International sources",direct:"Original website · no verified feed",health:"Source status",fresh:"Checked",fallback:"Could not update · previous headlines retained",empty:"Checked · no new headlines",unavailable:"Could not update · no available headlines",success:"Last successful check",unknown:"No successful check recorded",search:"Search news",noMatch:"No headlines match these filters.",eng:"England",world:"International"},
 fr:{market:"Marché de la source",allMarkets:"Tous les marchés",directory:"Sources internationales",direct:"Site original · aucun flux vérifié",health:"État des sources",fresh:"Consultée",fallback:"Actualisation impossible · titres précédents conservés",empty:"Consultée · aucun nouveau titre",unavailable:"Actualisation impossible · aucun titre disponible",success:"Dernière consultation réussie",unknown:"Aucune consultation réussie enregistrée",search:"Rechercher des actualités",noMatch:"Aucun titre avec ces filtres.",eng:"Angleterre",world:"International"},
 it:{market:"Mercato della fonte",allMarkets:"Tutti i mercati",directory:"Fonti internazionali",direct:"Sito originale · nessun feed verificato",health:"Stato delle fonti",fresh:"Consultata",fallback:"Aggiornamento non riuscito · titoli precedenti conservati",empty:"Consultata · nessuna novità",unavailable:"Aggiornamento non riuscito · nessun titolo disponibile",success:"Ultima consultazione riuscita",unknown:"Nessuna consultazione riuscita registrata",search:"Cerca notizie",noMatch:"Nessun titolo con questi filtri.",eng:"Inghilterra",world:"Internazionale"},
};
export default function NewsClient({data}:{data:NewsData}) {
 const {lang,timeZone}=usePrefs(); const c=copy[lang], labels=labelsByLang[lang];
 const [source,setSource]=useState(""),[query,setQuery]=useState(""),[market,setMarket]=useState("");
 const inMarket=(id:string)=>!market||NEWS_DIRECTORIES.some(item=>item.id===id&&item.market===market);
 const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
 const items=data.items.filter(item=>(!source||item.sourceId===source)&&inMarket(item.sourceId)&&normalize(item.title).includes(normalize(query)));
 const regionNames=new Intl.DisplayNames([lang],{type:"region"});
 const marketName=(value:string)=>value==="global"?labels.world:value==="ENG"?labels.eng:regionNames.of(value)||value;
 const formatDate=(value:string)=>new Intl.DateTimeFormat(lang,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone}).format(new Date(value));
 return <PortalShell title={c[0]} subtitle={c[1]}>
    <div className="rn-search rn-news-controls">
   <select value={market} onChange={e=>{setMarket(e.target.value);setSource("");}} aria-label={labels.market}>
    <option value="">{labels.allMarkets}</option>{NEWS_MARKETS.map(value=><option key={value} value={value}>{marketName(value)}</option>)}
   </select>
   <select value={source} onChange={e=>setSource(e.target.value)} aria-label={c[2]}>
    <option value="">{c[2]}</option>{NEWS_SOURCES.filter(item=>inMarket(item.id)).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
   </select>
   <input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label={labels.search} placeholder={labels.search}/>
  </div>
  <details className="rn-panel rn-news-directory"><summary>{labels.directory}</summary><div className="rn-source-links">
   {NEWS_DIRECTORIES.filter(item=>!market||item.market===market).map(item=><a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer">
    {item.name} · {marketName(item.market)}{item.kind==="directory"&&<small> · {labels.direct}</small>} ↗
   </a>)}
  </div></details>
  <details className="rn-panel rn-news-health" open={data.feeds.some(feed=>!feed.ok)}><summary>{labels.health}</summary><ul>
   {data.feeds.map(feed=>{
    const name=NEWS_SOURCES.find(item=>item.id===feed.sourceId)?.name||feed.sourceId;
    const status=feed.status||(feed.ok?"fresh":"fallback");
    const lastSuccess=feed.lastSuccessAt??(feed.ok?feed.checkedAt:null);
    return <li key={feed.sourceId}><strong>{name}</strong> · {labels[status]}
     <small> · {lastSuccess&&Number.isFinite(Date.parse(lastSuccess))?<>{labels.success}: <time dateTime={lastSuccess}>{formatDate(lastSuccess)}</time></>:labels.unknown}</small>
    </li>;
   })}
  </ul></details>
  <PlayerUpdates updates={getPlayerUpdates()}/>
  <section className="rn-news-grid" aria-label={c[0]}>{items.length?items.map(item=><a className="rn-news-card" key={item.id} href={item.href} target="_blank" rel="noopener noreferrer">
   <NewsThumbnail image={item.image} title={item.title}/><div className="rn-news-card-body">
    <span className="rn-news-source">{item.sourceName}<span>↗</span></span>
    <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time><strong>{item.title}</strong><small>{c[5]}: {item.language.toUpperCase()}</small>
   </div>
  </a>):<p>{data.items.length?labels.noMatch:c[3]}</p>}</section>
 </PortalShell>;
}
