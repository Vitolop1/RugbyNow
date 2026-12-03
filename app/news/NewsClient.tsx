"use client";
// Prompt: prompts/news-editorial.prompt.md

import { useRef, useState } from "react";
import PlayerUpdates from "@/app/components/PlayerUpdates";
import PortalShell from "@/app/components/PortalShell";
import type { NewsData, NewsItem } from "@/lib/news";
import { NEWS_DIRECTORIES, NEWS_MARKETS, NEWS_SOURCES } from "@/lib/newsSources";
import { getPlayerUpdates } from "@/lib/playerUpdates";
import { usePrefs } from "@/lib/usePrefs";
import { headlineText, relativeAge } from "./articleText";
import styles from "./news.module.css";
import NewsRail from "./NewsRail";
import {useHeadlineTranslation} from "./useHeadlineTranslation";
import type {Lang} from "@/lib/usePrefs";

const copy = {
  es: {
    justNow: "hace menos de un minuto", title: "Noticias de rugby", lead: "Noticia principal", more: "Más titulares", search: "Buscar noticias",
    market: "Mercado de la fuente", allMarkets: "Todos los mercados", allSources: "Todas las fuentes",
    originalLanguage: "Idioma original", directory: "Fuentes internacionales", direct: "Sitio original · sin feed comprobado",
    health: "Estado de las fuentes", degraded: (count: number) => `${count} sin actualizar`, fresh: "Consultada",
    fallback: "No se pudo actualizar · titulares conservados", empty: "Consultada · sin novedades",
    unavailable: "No se pudo actualizar · sin titulares disponibles", success: "Última consulta exitosa",
    unknown: "Sin consulta exitosa registrada", noMatch: "No hay titulares con estos filtros.",
    noNews: "No hay titulares recientes disponibles. Podés consultar los medios directamente.", eng: "Inglaterra", world: "Internacional",
  },
  en: {
    justNow: "less than a minute ago", title: "Rugby news", lead: "Lead story", more: "More headlines", search: "Search news",
    market: "Source market", allMarkets: "All markets", allSources: "All sources",
    originalLanguage: "Original language", directory: "International sources", direct: "Original website · no verified feed",
    health: "Source status", degraded: (count: number) => `${count} could not be updated`, fresh: "Checked",
    fallback: "Could not update · previous headlines retained", empty: "Checked · no new headlines",
    unavailable: "Could not update · no available headlines", success: "Last successful check",
    unknown: "No successful check recorded", noMatch: "No headlines match these filters.",
    noNews: "No recent headlines available. Visit the sources directly.", eng: "England", world: "International",
  },
  fr: {
    justNow: "il y a moins d’une minute", title: "Actualités rugby", lead: "À la une", more: "Autres titres", search: "Rechercher des actualités",
    market: "Marché de la source", allMarkets: "Tous les marchés", allSources: "Toutes les sources",
    originalLanguage: "Langue originale", directory: "Sources internationales", direct: "Site original · aucun flux vérifié",
    health: "État des sources", degraded: (count: number) => `${count} sans mise à jour`, fresh: "Consultée",
    fallback: "Actualisation impossible · titres précédents conservés", empty: "Consultée · aucun nouveau titre",
    unavailable: "Actualisation impossible · aucun titre disponible", success: "Dernière consultation réussie",
    unknown: "Aucune consultation réussie enregistrée", noMatch: "Aucun titre avec ces filtres.",
    noNews: "Aucun titre récent. Consultez les médias directement.", eng: "Angleterre", world: "International",
  },
  it: {
    justNow: "meno di un minuto fa", title: "Notizie di rugby", lead: "In primo piano", more: "Altri titoli", search: "Cerca notizie",
    market: "Mercato della fonte", allMarkets: "Tutti i mercati", allSources: "Tutte le fonti",
    originalLanguage: "Lingua originale", directory: "Fonti internazionali", direct: "Sito originale · nessun feed verificato",
    health: "Stato delle fonti", degraded: (count: number) => `${count} senza aggiornamento`, fresh: "Consultata",
    fallback: "Aggiornamento non riuscito · titoli precedenti conservati", empty: "Consultata · nessuna novità",
    unavailable: "Aggiornamento non riuscito · nessun titolo disponibile", success: "Ultima consultazione riuscita",
    unknown: "Nessuna consultazione riuscita registrata", noMatch: "Nessun titolo con questi filtri.",
    noNews: "Nessuna notizia recente. Consulta direttamente le fonti.", eng: "Inghilterra", world: "Internazionale",
  },
};

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function NewsPhoto({ image, lead }: { image?: string; lead: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={styles.photo} aria-hidden="true">
      {image && !failed ? (
        <img
          src={image}
          alt=""
          loading={lead ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          ref={node => {
            if (node?.complete && !node.naturalWidth) setFailed(true);
          }}
        />
      ) : (
        <img className={styles.placeholder} src="/icons/rugby-ball.svg" alt="" width={34} height={34} />
      )}
    </span>
  );
}

function ArticleCard({ item, date, age, languageLabel, leadLabel,lang }: {
  item: NewsItem;
  date: string;
  age: string | null;
  languageLabel: string;
  leadLabel?: string;
  lang:Lang;
}) {
  const translation=useHeadlineTranslation(item.href,item.title,item.language,lang);
  const Heading = leadLabel ? "h2" : "h3";
  return (
    <article className={leadLabel ? styles.lead : styles.card}>
      <a href={item.href} target="_blank" rel="noopener noreferrer">
        <NewsPhoto key={item.image} image={item.image} lead={Boolean(leadLabel)} />
        <div className={styles.articleBody}>
          {leadLabel && <p className={styles.eyebrow}>{leadLabel}</p>}
          <div className={styles.byline}>
            <span>{item.sourceName}</span>
            <span className={styles.language}>
              <span className={styles.srOnly}>{languageLabel} </span>{item.language.toUpperCase()}
            </span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </div>
          <Heading lang={translation.language}>{translation.text}</Heading>
          <time className={styles.date} dateTime={item.publishedAt}>{age && `${age} · `}{date}</time>
        </div>
      </a>
      {translation.controls}
    </article>
  );
}

export default function NewsClient({ data, viewedAt }: { data: NewsData; viewedAt: string }) {
  const { lang, timeZone, mounted } = usePrefs();
  const labels = copy[lang];
  const [market, setMarket] = useState("");
  const [source, setSource] = useState("");
  const [query, setQuery] = useState("");
  const coverage = useRef<HTMLDetailsElement>(null);
  const coverageSummary = useRef<HTMLElement>(null);

  const directory = NEWS_DIRECTORIES.filter(item => !market || item.market === market);
  const marketSourceIds = new Set(directory.map(item => item.id));
  const queryKey = normalizeSearch(query);
  const [lead, ...otherItems] = data.items
    .filter(item => marketSourceIds.has(item.sourceId) && (!source || item.sourceId === source))
    .map(item => ({ ...item, title: headlineText(item.title) }))
    .filter(item => normalizeSearch(item.title).includes(queryKey));

  const regionNames = new Intl.DisplayNames([lang], { type: "region" });
  const marketName = (value: string) =>
    value === "global" ? labels.world : value === "ENG" ? labels.eng : regionNames.of(value) || value;
  const dateFormatter = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short", timeZone });
  const ageFormatter = new Intl.RelativeTimeFormat(lang);
  const formatDate = (value: string) => dateFormatter.format(new Date(value));
  const failedCount = data.feeds.filter(feed => !feed.ok).length;
  const renderCard = (item: NewsItem, leadLabel?: string) => (
    <ArticleCard
      key={item.id}
      lang={lang}
      item={item}
      date={formatDate(item.publishedAt)}
      age={relativeAge(ageFormatter, item.publishedAt, viewedAt, labels.justNow)}
      languageLabel={labels.originalLanguage}
      leadLabel={leadLabel}
    />
  );

  return (
    <PortalShell title={labels.title}>
      <div className={styles.screen} data-news-ready={mounted?"true":"false"}>
        <div className={styles.controls} role="search" aria-label={labels.search}>
          <select
            disabled={!mounted}
            value={market}
            onChange={event => { setMarket(event.target.value); setSource(""); }}
            aria-label={labels.market}
          >
            <option value="">{labels.allMarkets}</option>
            {NEWS_MARKETS.map(value => <option key={value} value={value}>{marketName(value)}</option>)}
          </select>
          <select disabled={!mounted} value={source} onChange={event => setSource(event.target.value)} aria-label={labels.allSources}>
            <option value="">{labels.allSources}</option>
            {NEWS_SOURCES.filter(item => marketSourceIds.has(item.id)).map(item => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
          <input
            type="search"
            disabled={!mounted}
            value={query}
            onChange={event => setQuery(event.target.value)}
            aria-label={labels.search}
            placeholder={labels.search}
          />
        </div>
        <button
          type="button"
          className={styles.coverageControl}
          disabled={!mounted}
          aria-controls="news-coverage"
          onClick={() => {
            const panel = coverage.current;
            if (!panel) return;
            panel.open = true;
            panel.scrollIntoView({ block: "start" });
            coverageSummary.current?.focus({ preventScroll: true });
          }}
        >
          {labels.health}{failedCount > 0 && <span> · {labels.degraded(failedCount)}</span>}
        </button>

        {lead ? (
          <>
            {renderCard(lead, labels.lead)}
            {otherItems.length > 0 && (
              <section className={styles.latest} aria-labelledby="news-more">
                <h2 id="news-more">{labels.more}</h2>
                <NewsRail lang={lang}>{otherItems.slice(0,6).map(item=>renderCard(item))}</NewsRail><div className={styles.grid}>{otherItems.slice(6).map(item => renderCard(item))}</div>
              </section>
            )}
          </>
        ) : (
          <p className={styles.empty} role="status">{data.items.length ? labels.noMatch : labels.noNews}</p>
        )}

        <div className={styles.resources}>
          <details className={styles.disclosure}><summary>{({es:'Idioma de los titulares',en:'Headline language',fr:'Langue des titres',it:'Lingua dei titoli'})[lang]}</summary><p className={styles.translationNote}>{({es:'Los titulares conservan su idioma original. En navegadores compatibles podés traducirlos en tu dispositivo, sin enviar el texto a un servicio externo. Si no aparece la opción, conservamos el original y su fuente.',en:'Headlines retain their original language. Compatible browsers can translate them on your device without sending text to an external service. When unavailable, the original and its source remain visible.',fr:'Les titres conservent leur langue originale. Les navigateurs compatibles peuvent les traduire sur votre appareil sans envoyer le texte à un service externe. Sinon, l’original et sa source restent disponibles.',it:'I titoli mantengono la lingua originale. I browser compatibili possono tradurli sul dispositivo senza inviare il testo a servizi esterni. Altrimenti restano disponibili originale e fonte.'})[lang]}</p></details>
          <details id="news-coverage" className={`rn-news-health ${styles.disclosure}`} ref={coverage}>
            <summary ref={coverageSummary}>{labels.health}</summary>
            <ul>
              {data.feeds.map(feed => {
                const name = NEWS_SOURCES.find(item => item.id === feed.sourceId)?.name || feed.sourceId;
                const status = feed.status || (feed.ok ? "fresh" : feed.count ? "fallback" : "unavailable");
                const lastSuccess = feed.lastSuccessAt === undefined && feed.ok ? feed.checkedAt : feed.lastSuccessAt;
                return (
                  <li key={feed.sourceId}>
                    <strong>{name}</strong> · {labels[status]}
                    <small>
                      {lastSuccess && Number.isFinite(Date.parse(lastSuccess)) ? (
                        <>{labels.success} · <time dateTime={lastSuccess}>{formatDate(lastSuccess)}</time></>
                      ) : labels.unknown}
                    </small>
                  </li>
                );
              })}
            </ul>
          </details>
          <details className={styles.disclosure}>
            <summary>{labels.directory}</summary>
            <ul className={styles.directory}>
              {directory.map(item => (
                <li key={item.id}>
                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                    <strong>{item.name}</strong> · {marketName(item.market)} <span aria-hidden="true">↗</span>
                    {item.kind === "directory" && <small>{labels.direct}</small>}
                  </a>
                </li>
              ))}
            </ul>
          </details>
          <PlayerUpdates updates={getPlayerUpdates()} />
        </div>
      </div>
    </PortalShell>
  );
}
