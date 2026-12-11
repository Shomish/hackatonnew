"use client";

import { LogoMark } from "@/components/brand/logo";
import { useI18n } from "@/lib/i18n";
import { Radio, MapPinned, TrendingUp, WifiOff, Satellite, Users } from "lucide-react";

export function AuthAside() {
  const { t } = useI18n();
  return (
    <aside className="relative hidden overflow-hidden bg-brand-900 p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px)",
          backgroundSize: "44px 44px"
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 640 520"
        className="pointer-events-none absolute -right-24 top-10 h-[70%] w-[92%] text-brand-300/40"
        fill="none"
      >
        <path d="M40 430 C 150 330, 170 220, 300 240 S 440 160, 600 80" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 9" />
        <path d="M20 330 C 140 300, 220 360, 330 300 S 480 310, 620 230" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
        <circle cx="300" cy="240" r="7" fill="#D1FAE5" />
        <circle cx="440" cy="160" r="5" fill="#EAB308" />
        <circle cx="170" cy="240" r="5" fill="#DC2626" />
      </svg>

      <div className="relative">
        <div className="flex items-center gap-3">
          <LogoMark size={46} plate={false} />
          <div>
            <p className="text-lg font-bold tracking-tight text-white">
              Ainy<span className="font-semibold">red</span>
            </p>
            <p className="text-[0.62rem] font-medium uppercase tracking-[0.2em] text-brand-200/80">
              Cusco · Perú
            </p>
          </div>
        </div>

        <h1 className="mt-14 max-w-md text-3xl font-bold leading-tight text-white xl:text-[2.35rem]">
          {t("auth.heroTitle")}
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100/85">
          {t("auth.subtitle")} {t("auth.heroIntro")}
        </p>

        <ul className="mt-10 space-y-4 text-sm text-brand-100/90">
          <li className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <Radio aria-hidden="true" className="h-4 w-4" />
            </span>
            <span>
              <strong className="block font-semibold text-white">{t("auth.heroAlert")}</strong>
              {t("auth.heroAlertHint")}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <MapPinned aria-hidden="true" className="h-4 w-4" />
            </span>
            <span>
              <strong className="block font-semibold text-white">{t("auth.heroLogistics")}</strong>
              {t("auth.heroLogisticsHint")}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <TrendingUp aria-hidden="true" className="h-4 w-4" />
            </span>
            <span>
              <strong className="block font-semibold text-white">{t("auth.heroGrowth")}</strong>
              {t("auth.heroGrowthHint")}
            </span>
          </li>
        </ul>
      </div>

      <div className="relative mt-12">
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Users, label: t("auth.statSectors"), value: "MYPE" },
            { icon: Satellite, label: t("auth.statConnectivity"), value: t("auth.statConnectivityValue") },
            { icon: WifiOff, label: t("auth.statOffline"), value: t("auth.statOfflineValue") }
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <item.icon aria-hidden="true" className="h-4 w-4 text-brand-200" />
              <p className="mt-2 text-sm font-bold text-white">{item.value}</p>
              <p className="text-[0.65rem] uppercase tracking-wide text-brand-200/70">{item.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-md text-[0.68rem] leading-relaxed text-brand-200/60">
          {t("auth.heroNote")}
        </p>
      </div>
    </aside>
  );
}
