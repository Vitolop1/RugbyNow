// Prompt: prompts/match-center.prompt.md

import Link from "next/link";
import { getDateLocale } from "@/lib/dateLocale";
import type { Lang } from "@/lib/usePrefs";
import type { MatchCenterFormData } from "@/lib/matchCenterForm";
import { MATCH_CENTER_COPY } from "./MatchCenterTabs";
import styles from "./matchCenter.module.css";

export default function MatchCenterForm({ data, home, away, lang, timeZone }: {
  data: MatchCenterFormData; home: string; away: string; lang: Lang; timeZone: string;
}) {
  const copy = MATCH_CENTER_COPY[lang];
  const dateOptions = { day: "numeric", month: "short", year: "numeric" } as const;
  const localDate = new Intl.DateTimeFormat(getDateLocale(lang), { ...dateOptions, timeZone });
  const utcDate = new Intl.DateTimeFormat(getDateLocale(lang), { ...dateOptions, timeZone: "UTC" });
  return (
    <section className={styles.form}>
      <h2>{copy.form}</h2>
      <p>{copy.formNote}</p>
      <div className={styles.formGrid}>
        {[{ side: "home", name: home, games: data.home }, { side: "away", name: away, games: data.away }].map(({ side, name, games }) => (
          <div key={side}>
            <h3>{name}</h3>
            {games.length ? (
              <ul>
                {games.map(game => (
                  <li key={game.id}>
                    <Link className={styles.result} href={`/matches/${game.competitionSlug}/${game.id}`}>
                      <span>{game.opponent.name}</span>
                      <strong>{game.scoreFor} – {game.scoreAgainst}</strong>
                      <small>{copy.result[game.result]}</small>
                    </Link>
                    <div className={styles.resultMeta}>
                      <time dateTime={game.startsAt ?? game.matchDate}>
                        {game.startsAt ? localDate.format(new Date(game.startsAt)) : utcDate.format(new Date(`${game.matchDate}T12:00:00Z`))}
                      </time>
                      <span>{game.seasonName}</span>
                      {game.sourceUrl ? (
                        <a href={game.sourceUrl} target="_blank" rel="noopener noreferrer">{copy.source} ↗</a>
                      ) : <span>{copy[game.source]}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p>{copy.formEmpty}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
