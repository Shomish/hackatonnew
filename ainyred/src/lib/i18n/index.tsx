"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import es, { type Dict } from "./es";
import en from "./en";
import qu from "./qu";
import type { Locale } from "@/lib/types";

const DICTS: Record<Locale, Dict> = { es, en, qu };

export const LOCALES: { id: Locale; label: string; short: string; pending?: boolean }[] = [
  { id: "es", label: "Español", short: "ES" },
  { id: "qu", label: "Quechua Cusco-Collao", short: "QU", pending: true },
  { id: "en", label: "English", short: "EN" }
];

type Vars = Record<string, string | number>;

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Vars) => string;
  dict: Dict;
  hasQuechua: boolean;
}

const I18nContext = createContext<I18nValue | null>(null);

function interpolate(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : match
  );
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("es");

  useEffect(() => {
    const stored = window.localStorage.getItem("ainyred_locale") as Locale | null;
    if (stored && DICTS[stored]) setLocaleState(stored);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem("ainyred_locale", next);
    document.cookie = `ainyred_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = next === "qu" ? "qu" : next;
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: string, vars?: Vars) => {
      const dict = DICTS[locale];
      const raw = dict[key] ?? (locale !== "es" ? DICTS.es[key] : undefined) ?? key;
      return interpolate(raw, vars);
    },
    [locale]
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, dict: DICTS[locale], hasQuechua: locale === "qu" }),
    [locale, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function localeDateCode(locale: Locale) {
  return locale === "en" ? "en-PE" : "es-PE";
}
