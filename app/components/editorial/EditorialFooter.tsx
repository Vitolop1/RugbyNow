"use client";
// Prompt: prompts/insights-editorial.prompt.md

import Link from "next/link";
import type { Lang } from "@/lib/usePrefs";
import { usePrefs } from "@/lib/usePrefs";
import { trustCopy } from "./trustCopy";
import s from "@/app/agenda/daily.module.css";

export function EditorialLinks({ lang }: { lang: Lang }) {
  return <>
    <Link href="/insights">RugbyNow Insights</Link>
    <Link href="/editorial">{trustCopy[lang].editorial}</Link>
  </>;
}

export default function EditorialFooter() {
  const { lang } = usePrefs();
  const c = trustCopy[lang];
  return <footer className={s.footer}>
    <b>RUGBYNOW</b>
    <Link href="/">{({ en: "Schedule", es: "Agenda", fr: "Agenda", it: "Agenda" })[lang]}</Link>
    <EditorialLinks lang={lang} />
    <Link href="/sources">{c.sources}</Link>
    <Link href="/privacy">{c.privacy}</Link>
    <Link href="/advertise">{c.ads}</Link>
  </footer>;
}
