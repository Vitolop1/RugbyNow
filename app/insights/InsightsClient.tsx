"use client";
// Prompt: prompts/insights-editorial.prompt.md

import Link from "next/link";
import { useState } from "react";
import PortalShell from "@/app/components/PortalShell";
import { insightsMatchPath, type InsightsData, type InsightsTeam } from "@/lib/insightsResults";
import { usePrefs } from "@/lib/usePrefs";
import { insightsCopy } from "./copy";
import s from "@/app/components/editorial/editorial.module.css";

const metrics = [
  "played", "won", "drawn", "lost", "pointsFor", "pointsAgainst", "difference",
  "pointsForAverage", "pointsAgainstAverage", "differenceAverage",
] as const;

export default function InsightsClient({ data }: { data: InsightsData }) {
  const { lang } = usePrefs();
  const c = insightsCopy[lang];
  const [scope, setScope] = useState({ competition: "", edition: 0 });
  const [pick, setPick] = useState({ first: 0, second: undefined as number | undefined });
  const competition = data.competitions.find(item => item.slug === scope.competition) ?? data.competitions[0];
  const edition = competition?.editions.find(item => item.id === scope.edition) ?? competition?.editions[0];
  const teams = edition?.teams ?? [];
  const first = teams.find(team => team.id === pick.first) ?? teams[0];
  const second = pick.second === undefined ? teams[1] : teams.find(team => team.id === pick.second);
  const selected = [first, second].filter((team): team is InsightsTeam => !!team);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });
  const timestamp = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" });
  const integer = new Intl.NumberFormat(lang);
  const signedInteger = new Intl.NumberFormat(lang, { signDisplay: "exceptZero" });
  const average = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const signedAverage = new Intl.NumberFormat(lang, { signDisplay: "exceptZero", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const formatDate = (day: string) => date.format(new Date(day + "T00:00:00Z"));

  const formatters: Partial<Record<typeof metrics[number], Intl.NumberFormat>> = {
    difference: signedInteger, differenceAverage: signedAverage, pointsForAverage: average, pointsAgainstAverage: average,
  };

  return <PortalShell title="RugbyNow Insights" subtitle={c.introduction} advertising={false}>
    <div className={s.stack} data-insights>
      {competition && edition && first ? <>
        <section className={s.panel} aria-labelledby="insights-comparison-title">
          <h2 id="insights-comparison-title">{c.comparisonTitle}</h2>
          <div className={s.controls}>
            <label>{c.competition}
              <select value={competition.slug} onChange={event => {
                setScope({ competition: event.target.value, edition: 0 });
                setPick({ first: 0, second: undefined });
              }}>
                {data.competitions.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
              </select>
            </label>
            <label>{c.edition}
              <select value={edition.id} onChange={event => {
                setScope({ competition: competition.slug, edition: Number(event.target.value) });
                setPick({ first: 0, second: undefined });
              }}>
                {competition.editions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>{c.team}
              <select value={first.id} onChange={event => setPick({ first: Number(event.target.value), second: second?.id ?? 0 })}>
                {teams.filter(team => team.id !== second?.id).map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            </label>
            <label>{c.comparison}
              <select value={second?.id ?? 0} onChange={event => setPick({ first: first.id, second: Number(event.target.value) })}>
                <option value={0}>{c.noComparison}</option>
                {teams.filter(team => team.id !== first.id).map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            </label>
          </div>
          <table className={s.comparison} aria-labelledby="insights-comparison-title">
            <thead>
              <tr>
                <th scope="col">{c.metric}</th>
                {selected.map(team => <th key={team.id} scope="col">{team.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric, index) => {
                const formatter = formatters[metric] ?? integer;
                return <tr key={metric} data-insights-metric={metric}>
                  <th scope="row">{c.labels[index]}</th>
                  {selected.map(team => <td key={team.id}>{formatter.format(team[metric])}</td>)}
                </tr>;
              })}
            </tbody>
          </table>
          {second && first.played !== second.played && <p className={s.notice} role="status">{c.unequal}</p>}
        </section>
        <div className={s.recentGrid}>
          {selected.map(team => <section className={s.panel} key={team.id} data-insights-recent>
            <h2>{team.name}<span className={s.recentSubtitle}>{c.recent}</span></h2>
            <ol className={s.recentList}>
              {team.recent.map(match => <li key={match.id}>
                <Link href={insightsMatchPath(competition.slug, match.id)} prefetch={false} className={s.matchLink}>
                  <time dateTime={match.day}>{formatDate(match.day)}</time>
                  <span data-outcome={match.outcome}>{c.outcomes[match.outcome]}</span>
                  <strong>{match.home} {match.homeScore}–{match.awayScore} {match.away}</strong>
                </Link>
              </li>)}
            </ol>
          </section>)}
        </div>
      </> : <section className={s.panel}><p>{c.none}</p></section>}
      <section className={s.panel} aria-labelledby="insights-coverage">
        <h2 id="insights-coverage">{c.scope}</h2>
        {competition && edition && <>
          <p className={s.scope}><strong>{competition.name} · {edition.name}</strong> · {c.disciplines[competition.discipline]}</p>
          <p>{c.admitted} <strong data-insights-count>{integer.format(edition.matches)}</strong> · <time dateTime={edition.firstDay}>{formatDate(edition.firstDay)}</time> – <time dateTime={edition.lastDay}>{formatDate(edition.lastDay)}</time></p>
        </>}
        <p>{c.partial}</p>
        <p>{c.source} · <Link href="/sources">{c.sources}</Link></p>
        {data.generatedAt && <p>{c.generated} <time data-insights-generated dateTime={data.generatedAt}>{timestamp.format(new Date(data.generatedAt))}</time></p>}
        {data.conflictingIds > 0 && <p role="status">{c.conflicts} <strong>{integer.format(data.conflictingIds)}</strong></p>}
        <p>{c.method}</p>
        <p>{c.limits} {competition && <Link href={"/leagues/" + competition.slug + (edition ? "?season=" + encodeURIComponent(edition.name) : "")}>{competition.name}</Link>}</p>
      </section>
      <section className={s.panel} aria-labelledby="insights-guides">
        <h2 id="insights-guides">{c.help}<span className={s.recentSubtitle}>RugbyNow</span></h2>
        {c.guides.map(guide => <div className={s.guide} key={guide.title}>
          <h3>{guide.title}</h3>
          <p>{guide.text}</p>
        </div>)}
        <p><Link href="/editorial">{c.editorial}</Link></p>
      </section>
    </div>
  </PortalShell>;
}
