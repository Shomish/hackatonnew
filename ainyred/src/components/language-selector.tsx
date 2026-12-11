"use client";

import { Globe } from "lucide-react";
import { LOCALES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageSelector({
  compact = false,
  tone = "light",
  className,
  label
}: {
  compact?: boolean;
  tone?: "light" | "dark";
  className?: string;
  label?: string;
}) {
  const { locale, setLocale, t } = useI18n();
  return (
    <label
      className={cn(
        "relative inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition focus-within:ring-2 focus-within:ring-brand-500",
        tone === "dark"
          ? "border-white/15 bg-white/10 text-white"
          : "border-line bg-white text-ink dark:border-white/15 dark:bg-navy-850 dark:text-white",
        className
      )}
    >
      <Globe aria-hidden="true" className="h-4 w-4 shrink-0 opacity-70" />
      <span className="sr-only">{label ?? t("header.language")}</span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as typeof locale)}
        aria-label={label ?? t("header.language")}
        className="cursor-pointer appearance-none bg-transparent pr-4 text-xs font-semibold outline-none"
      >
        {LOCALES.map((item) => (
          <option key={item.id} value={item.id} className="text-ink">
            {compact ? item.short : item.label}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute right-2 text-[0.55rem] opacity-60">
        ▾
      </span>
    </label>
  );
}
