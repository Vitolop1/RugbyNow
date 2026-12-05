"use client";
// Prompt: prompts/insights-editorial.prompt.md

import Link from "next/link";
import PortalShell from "@/app/components/PortalShell";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/usePrefs";
import { trustCopy } from "./trustCopy";
import s from "./editorial.module.css";

const email = "lopresttivito@gmail.com";

export default function TrustPage({ page }: { page: "about" | "privacy" | "terms" | "editorial" | "archive" }) {
  const { lang } = usePrefs();
  const c = trustCopy[lang];
  const tr = (key: string) => t(lang, key);
  const contact = <a href={"mailto:" + email}>{email}</a>;
  const links = <p className={s.footerLinks}>
    <Link href="/sources">{c.sources}</Link>
    {page !== "editorial" && <Link href="/editorial">{c.editorial}</Link>}
    {page !== "privacy" && <Link href="/privacy">{c.privacy}</Link>}
    {page !== "terms" && <Link href="/terms">{c.terms}</Link>}
  </p>;

  const titles = { about: tr("aboutTitle"), privacy: tr("privacyTitle"), terms: tr("termsTitle"), editorial: c.editorial, archive: c.archive };
  const subtitles = { about: tr("aboutBody"), privacy: "", terms: "", editorial: c.author, archive: "" };

  return <PortalShell title={titles[page]} subtitle={subtitles[page]} advertising={false}>
    <div className={s.stack} data-trust-page={page}>
      {page === "editorial" && <>
        <section className={s.panel}><h2>{c.factsTitle}</h2><p>{c.introduction}</p><p>{c.facts}</p>{links}</section>
        <section className={s.panel}><h2>{c.correctionTitle}</h2><p>{c.correction}</p><p>{contact}</p></section>
        <section className={s.panel}><h2>{c.rightsTitle}</h2><p>{c.rights}</p></section>
      </>}
      {page === "about" && <>
        <section className={s.panel}><h2>{tr("aboutData")}</h2><p>{tr("aboutDataExtra")}</p>{links}</section>
        <section className={s.panel}><h2>{tr("aboutCoverageTitle")}</h2><p>{tr("aboutCoverageBody")}</p></section>
        <section className={s.panel}><h2>{tr("aboutProfilesTitle")}</h2><p>{tr("aboutProfilesBody")}</p></section>
        <section className={s.panel}><h2>{tr("aboutStackTitle")}</h2><p>{tr("aboutStackBody")}</p></section>
        <section className={s.panel}><h2>{tr("aboutContact")}</h2><p>{tr("aboutContactExtra")}</p><p>{contact}</p></section>
      </>}
      {page === "privacy" && <div className={s.panel}>
        <p>{tr("privacyBody1")}</p><p>{c.local}</p><p>{tr("privacyBody2")}</p><p>{c.adsConsent}</p>
        <p>{tr("contact")} · {contact}</p>{links}
      </div>}
      {page === "terms" && <div className={s.panel}>
        <p>{tr("termsBody1")}</p><p>{tr("termsBody2")}</p>
        <p>{tr("contact")} · {contact}</p>{links}
      </div>}
      {page === "archive" && <div className={s.panel}><p>{c.archiveBody}</p><p><Link href="/weekly">{tr("weekly")}</Link></p></div>}
    </div>
  </PortalShell>;
}
