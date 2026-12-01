"use client";

import { useEffect, useState } from "react";
import { DEFAULT_TZ, detectBrowserTimeZone, isValidTimeZone } from "@/lib/timeZones";

export type Lang = "en" | "es" | "fr" | "it";
export type ThemeMode = "rugby" | "light" | "dark";

const DEFAULT_LANG: Lang = "en";
const DEFAULT_THEME: ThemeMode = "rugby";

type PreferenceKey = "lang" | "theme" | "tz";

// Shared by client components and retained across client-side navigation.
const lastKnown = new Map<PreferenceKey, string>();
const unsaved = new Set<PreferenceKey>();

function readPreference(key: PreferenceKey) {
  if (unsaved.has(key)) return lastKnown.get(key);
  try {
    const value = window.localStorage.getItem(key);
    if (value === null) lastKnown.delete(key);
    else lastKnown.set(key, value);
    return value;
  } catch {
    return lastKnown.get(key);
  }
}

function writePreference(key: PreferenceKey, value: string) {
  lastKnown.set(key, value);
  try {
    window.localStorage.setItem(key, value);
    unsaved.delete(key);
  } catch {
    unsaved.add(key);
  }
}

function readLang(): Lang {
  const v = readPreference("lang");
  return v === "en" || v === "es" || v === "fr" || v === "it" ? v : DEFAULT_LANG;
}

function resolveTZ(v: string | null | undefined): string {
  if (v && isValidTimeZone(v)) return v;
  return detectBrowserTimeZone() ?? DEFAULT_TZ;
}

function readTheme(): ThemeMode {
  const v = readPreference("theme");
  return v === "rugby" || v === "light" || v === "dark" ? v : DEFAULT_THEME;
}

function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  root.classList.remove("theme-rugby", "theme-light", "theme-dark", "dark");
  root.classList.add(`theme-${theme}`);
  if (theme === "dark") root.classList.add("dark");
}

export function usePrefs() {
  const [mounted, setMounted] = useState(false);
  const [timeZone, setTimeZone] = useState<string>(DEFAULT_TZ);
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  const [theme, setTheme] = useState<ThemeMode>(DEFAULT_THEME);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const mountId = window.requestAnimationFrame(() => setMounted(true));

    const syncPrefs = () => {
      const savedTZ = readPreference("tz");
      const nextTZ = resolveTZ(savedTZ);
      if (savedTZ !== undefined && !isValidTimeZone(savedTZ)) {
        writePreference("tz", nextTZ);
      }
      const nextLang = readLang();
      const nextTheme = readTheme();
      setTimeZone(nextTZ);
      setLang(nextLang);
      setTheme(nextTheme);
      applyTheme(nextTheme);
    };

    const syncId = window.setTimeout(syncPrefs, 0);

    const onTZ = () => setTimeZone(resolveTZ(readPreference("tz")));
    const onLang = () => setLang(readLang());
    const onTheme = () => {
      const nextTheme = readTheme();
      setTheme(nextTheme);
      applyTheme(nextTheme);
    };

    const onStorage = (e: StorageEvent) => {
      const keys: PreferenceKey[] = e.key === null ? ["tz", "lang", "theme"]
        : e.key === "tz" || e.key === "lang" || e.key === "theme" ? [e.key] : [];
      try {
        // A real change from another tab supersedes the failed local write.
        // Re-read current storage rather than replaying a possibly older event.
        if (e.storageArea !== window.localStorage) return;
        for (const key of keys) {
          const value = window.localStorage.getItem(key);
          if (value === null) lastKnown.delete(key);
          else lastKnown.set(key, value);
          unsaved.delete(key);
        }
      } catch { return; } // Unavailable storage retains this tab's usable state.
      if (keys.includes("tz")) onTZ();
      if (keys.includes("lang")) onLang();
      if (keys.includes("theme")) onTheme();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("tz-change", onTZ);
    window.addEventListener("lang-change", onLang);
    window.addEventListener("theme-change", onTheme);

    return () => {
      window.cancelAnimationFrame(mountId);
      window.clearTimeout(syncId);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tz-change", onTZ);
      window.removeEventListener("lang-change", onLang);
      window.removeEventListener("theme-change", onTheme);
    };
  }, []);

  const setTZEverywhere = (tz: string) => {
    const nextTZ = isValidTimeZone(tz) ? tz : detectBrowserTimeZone() ?? DEFAULT_TZ;
    writePreference("tz", nextTZ);
    setTimeZone(nextTZ);
    window.dispatchEvent(new Event("tz-change"));
  };

  const setLangEverywhere = (nextLang: Lang) => {
    writePreference("lang", nextLang);
    setLang(nextLang);
    window.dispatchEvent(new Event("lang-change"));
  };

  const setThemeEverywhere = (nextTheme: ThemeMode) => {
    writePreference("theme", nextTheme);
    setTheme(nextTheme);
    applyTheme(nextTheme);
    window.dispatchEvent(new Event("theme-change"));
  };

  return {
    mounted,
    timeZone,
    setTZEverywhere,
    lang,
    setLangEverywhere,
    theme,
    dark: theme === "dark",
    setThemeEverywhere,
  };
}
