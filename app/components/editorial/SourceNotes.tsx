"use client";
// Prompt: prompts/insights-editorial.prompt.md

import Link from "next/link";
import PortalShell from "@/app/components/PortalShell";
import { usePrefs } from "@/lib/usePrefs";
import CoverageInventory from "@/app/sources/CoverageInventory";
import type { CoverageRow } from "@/lib/coverage";
import { trustCopy } from "./trustCopy";
import s from "./editorial.module.css";

type Props = {
  rows: CoverageRow[];
  scoresGenerated: string;
  newsGenerated: string;
  matches: number;
  competitions: number;
  newsSources: { id: string; name: string; url: string; language: string }[];
};

export default function SourceNotes({ rows, scoresGenerated, newsGenerated, matches, competitions, newsSources }: Props) {
  const { lang } = usePrefs();
  const c = trustCopy[lang];
  const number = new Intl.NumberFormat(lang);
  const timestamp = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" });
  const languages = new Intl.DisplayNames(lang, { type: "language" });
  const date = (iso: string) => <time dateTime={iso}>{timestamp.format(new Date(iso))}</time>;

  return <PortalShell title={c.sources} subtitle={c.sourcesIntro} advertising={false}>
    <div className={s.stack} data-trust-page="sources">
      <section className={s.panel}>
        <h2>{c.scores}</h2>
        <p>{c.scoreDetail.replace("{matches}", number.format(matches)).replace("{competitions}", number.format(competitions))}</p>
        <p>{c.snapshotDate} {date(scoresGenerated)}</p>
        <p className={s.footerLinks}>
          <a href="https://www.flashscore.com/rugby-union/">{c.flashscore}</a>
          <a href="https://github.com/Vitolop1/RugbyNow/actions/workflows/sync-scores.yml">{c.importLog}</a>
          <Link href="/api/live-monitor" prefetch={false}>{c.monitor}</Link>
        </p>
      </section>
      <CoverageInventory rows={rows} />
      <section className={s.panel}>
        <h2>{c.news}</h2>
        <p>{c.newsDetail}</p>
        <p>{c.newsDate} {date(newsGenerated)} · <Link href="/news">{c.newsLink}</Link></p>
        <ul className={s.sourceList}>
          {newsSources.map(source => <li key={source.id}>
            <a href={source.url}>{source.name}</a><small>{languages.of(source.language)}</small>
          </li>)}
        </ul>
      </section>
      <p className={s.footerLinks}><Link href="/editorial">{c.editorial}</Link><Link href="/insights">RugbyNow Insights</Link></p>
    </div>
  </PortalShell>;
}
