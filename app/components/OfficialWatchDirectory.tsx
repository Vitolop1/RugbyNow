"use client";

import { getOfficialWatchDirectory } from "@/lib/officialWatchDirectory";
import { BROADCAST_COUNTRIES, broadcastCountryLabel, useBroadcastCountry, type BroadcastCountry } from "@/lib/useBroadcastCountry";
import { usePrefs, type Lang } from "@/lib/usePrefs";
import { getDateLocale } from "@/lib/dateLocale";

const copy = {
  es: { title: "Plataformas y guías oficiales", country: "País para consultar", note: "Enlaces de los propios proveedores y organizadores. Este directorio no confirma que transmitan un partido ni su disponibilidad en tu país. Consultá su programación y condiciones.", platform: "Plataforma oficial", directory: "Guía oficial", international: "Fuente internacional", unverified: "Partido sin verificar", source: "Fuente", reviewed: "Fuente revisada" },
  en: { title: "Official platforms and guides", country: "Country to browse", note: "Links from providers and organizers themselves. This directory does not confirm a particular match or availability in your country. Check their schedules and terms.", platform: "Official platform", directory: "Official guide", international: "International source", unverified: "Match unverified", source: "Source", reviewed: "Source reviewed" },
  fr: { title: "Plateformes et guides officiels", country: "Pays à consulter", note: "Liens des diffuseurs et organisateurs eux-mêmes. Cet annuaire ne confirme ni la diffusion d’un match ni sa disponibilité dans votre pays. Consultez leurs programmes et conditions.", platform: "Plateforme officielle", directory: "Guide officiel", international: "Source internationale", unverified: "Match non vérifié", source: "Source", reviewed: "Source consultée" },
  it: { title: "Piattaforme e guide ufficiali", country: "Paese da consultare", note: "Link degli stessi fornitori e organizzatori. Questo elenco non conferma la trasmissione di una partita né la disponibilità nel tuo paese. Consulta i loro programmi e condizioni.", platform: "Piattaforma ufficiale", directory: "Guida ufficiale", international: "Fonte internazionale", unverified: "Partita non verificata", source: "Fonte", reviewed: "Fonte consultata" },
};

// Controlled rendering also exercises the real HTML in offline verification.
export function OfficialWatchDirectoryContent({ lang, country, onCountryChange }: {
  lang: Lang; country: BroadcastCountry; onCountryChange: (country: BroadcastCountry) => void;
}) {
  const c = copy[lang];
  return <section className="rn-panel rn-watch-directory" aria-labelledby="official-watch-title">
    <h2 id="official-watch-title">{c.title}</h2>
    <p className="rn-notice">{c.note}</p>
    <div className="rn-directory-row"><label className="rn-broadcast-country"><span>{c.country}</span>
      <select aria-label={c.country} value={country} onChange={event => onCountryChange(event.target.value as BroadcastCountry)}>
        {BROADCAST_COUNTRIES.map(value => <option key={value} value={value}>{broadcastCountryLabel(value, lang)}</option>)}
      </select>
    </label></div>
    {getOfficialWatchDirectory(country).map(entry => <div className="rn-directory-row" key={entry.id}>
      <span><a href={entry.href} target="_blank" rel="noopener noreferrer"><strong>{entry.name} ↗</strong></a>
        <small>{entry.kind === "platform" ? c.platform : c.directory}{entry.countries.length === 0 ? ` · ${c.international}` : ""}</small>
        <small><a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">{c.source} ↗</a> · {c.reviewed} <time dateTime={entry.checkedAt}>{new Intl.DateTimeFormat(getDateLocale(lang), { dateStyle: "medium", timeZone: "UTC" }).format(new Date(entry.checkedAt))}</time></small>
      </span><small className="rn-status rn-status-warning">{c.unverified}</small>
    </div>)}
  </section>;
}

export default function OfficialWatchDirectory() {
  const { lang } = usePrefs();
  const { country, setCountry } = useBroadcastCountry();
  return <OfficialWatchDirectoryContent lang={lang} country={country} onCountryChange={setCountry} />;
}
