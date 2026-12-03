"use client";
// Prompt: prompts/match-center.prompt.md

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import type { Lang } from "@/lib/usePrefs";
import styles from "./matchCenter.module.css";

export const MATCH_CENTER_COPY = {
  es: { summary: "Resumen", form: "Forma", history: "Enfrentamientos", standings: "Tabla", tv: "TV", tabs: "Ficha del partido",
    formEmpty: "Sin resultados previos verificados en esta edición.", historyEmpty: "Sin enfrentamientos previos verificados.",
    standingsEmpty: "Tabla sin verificar para esta edición y fase.", formNote: "Hasta cinco resultados previos por equipo en esta edición.",
    source: "Fuente", result: { W: "Victoria", D: "Empate", L: "Derrota" }, snapshot: "Archivo de resultados", supabase: "Registro de resultados" },
  en: { summary: "Summary", form: "Form", history: "Head to head", standings: "Table", tv: "TV", tabs: "Match center",
    formEmpty: "No verified prior results in this edition.", historyEmpty: "No verified previous meetings.",
    standingsEmpty: "Standings are unverified for this edition and phase.", formNote: "Up to five prior results per team in this edition.",
    source: "Source", result: { W: "Win", D: "Draw", L: "Loss" }, snapshot: "Results archive", supabase: "Results feed" },
  fr: { summary: "Résumé", form: "Forme", history: "Confrontations", standings: "Classement", tv: "TV", tabs: "Fiche du match",
    formEmpty: "Aucun résultat précédent vérifié dans cette édition.", historyEmpty: "Aucune confrontation précédente vérifiée.",
    standingsEmpty: "Classement non vérifié pour cette édition et cette phase.", formNote: "Jusqu’à cinq résultats précédents par équipe dans cette édition.",
    source: "Source", result: { W: "Victoire", D: "Nul", L: "Défaite" }, snapshot: "Archives des résultats", supabase: "Flux de résultats" },
  it: { summary: "Riepilogo", form: "Forma", history: "Precedenti", standings: "Classifica", tv: "TV", tabs: "Scheda della partita",
    formEmpty: "Nessun risultato precedente verificato in questa edizione.", historyEmpty: "Nessun precedente verificato.",
    standingsEmpty: "Classifica non verificata per questa edizione e fase.", formNote: "Fino a cinque risultati precedenti per squadra in questa edizione.",
    source: "Fonte", result: { W: "Vittoria", D: "Pareggio", L: "Sconfitta" }, snapshot: "Archivio risultati", supabase: "Feed dei risultati" },
};

export type MatchCenterSection = {
  id: "summary" | "form" | "history" | "standings" | "tv";
  label: string;
  content: ReactNode;
};
type SectionId = MatchCenterSection["id"];

export default function MatchCenterTabs({ lang, sections }: { lang: Lang; sections: readonly MatchCenterSection[] }) {
  const id = useId();
  const [selected, setSelected] = useState<SectionId>("summary");
  const focused = useRef<SectionId | null>(null);
  const tabs = useRef<Partial<Record<SectionId, HTMLButtonElement | null>>>({});
  const active = sections.some(section => section.id === selected) ? selected : "summary";
  if (selected !== active) setSelected(active);

  useLayoutEffect(() => {
    if (focused.current && !tabs.current[focused.current] && document.activeElement === document.body) {
      tabs.current.summary?.focus();
    }
  });

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % sections.length; break;
      case "ArrowLeft": next = (index + sections.length - 1) % sections.length; break;
      case "Home": next = 0; break;
      case "End": next = sections.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const nextId = sections[next].id;
    setSelected(nextId);
    tabs.current[nextId]?.focus();
  }

  return (
    <div>
      <div className={styles.tabs} role="tablist" aria-label={MATCH_CENTER_COPY[lang].tabs}>
        {sections.map((section, index) => (
          <button key={section.id} id={`${id}-${section.id}-tab`} type="button" role="tab"
            aria-selected={active === section.id} aria-controls={`${id}-${section.id}-panel`}
            tabIndex={active === section.id ? 0 : -1} onClick={() => setSelected(section.id)}
            onFocus={() => { focused.current = section.id; }}
            onKeyDown={event => handleKey(event, index)}
            ref={button => { tabs.current[section.id] = button; }}>
            {section.label}
          </button>
        ))}
      </div>
      {sections.map(section => (
        <div key={section.id} className={styles.panel} id={`${id}-${section.id}-panel`} role="tabpanel"
          aria-labelledby={`${id}-${section.id}-tab`} hidden={active !== section.id}
          onFocusCapture={() => { focused.current = section.id; }} tabIndex={0}>
          {section.content}
        </div>
      ))}
    </div>
  );
}
