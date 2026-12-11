"use client";

import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  CreditCard,
  MessageCircle,
  Phone,
  Satellite,
  ShieldAlert,
  Wifi,
  Wrench
} from "lucide-react";
import {
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  DemoBadge,
  InlineNotice,
  PageHeader
} from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

const FAQ_KEYS = [
  { q: "help.faq1", a: "help.faq1a" },
  { q: "help.faq2", a: "help.faq2a" },
  { q: "help.faq3", a: "help.faq3a" },
  { q: "help.faq4", a: "help.faq4a" },
  { q: "help.faq5", a: "help.faq5a" }
];

const GUIDE_KEYS = [
  { title: "help.guide1", body: "help.guideContent1" },
  { title: "help.guide2", body: "help.guideContent2" },
  { title: "help.guide3", body: "help.guideContent3" },
  { title: "help.guide4", body: "help.guideContent4" }
];

export default function HelpPage() {
  const { t } = useI18n();
  const { state } = useStore();
  const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("help.title")}
        subtitle={t("help.subtitle")}
        actions={<DemoBadge label={t("help.version")} />}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-danger/30 bg-red-50/60 p-4 dark:border-danger/30 dark:bg-danger/10 lg:col-span-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-danger text-white">
              <ShieldAlert aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="text-sm font-bold text-danger-ink dark:text-red-200">{t("help.emergency")}</h2>
          </div>
          <ol className="mt-3 space-y-2 text-xs leading-relaxed text-danger-ink/90 dark:text-red-200/90">
            {["help.emergency1", "help.emergency2", "help.emergency3", "help.emergency4"].map((key, index) => (
              <li key={key} className="flex gap-2">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-danger text-[0.6rem] font-bold text-white">
                  {index + 1}
                </span>
                {t(key)}
              </li>
            ))}
          </ol>
          <p className="mt-3 rounded-lg bg-white/70 p-2 text-[0.65rem] font-semibold text-danger-ink dark:bg-black/20 dark:text-red-200">
            <Phone aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />
            {t("help.emergencyNumbers")}
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={t("help.guides")} hint={t("help.subtitle")} />
          <div className="grid gap-2 p-4 pt-2 sm:grid-cols-2">
            {GUIDE_KEYS.map((guide) => (
              <details
                key={guide.title}
                className="group rounded-xl border border-line p-3 [&_summary::-webkit-details-marker]:hidden dark:border-white/10"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-ink dark:text-slate-100">
                  {t(guide.title)}
                  <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-[0.68rem] leading-relaxed text-muted dark:text-slate-400">{t(guide.body)}</p>
              </details>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t("help.faq")} />
          <div className="divide-y divide-line px-4 dark:divide-white/10">
            {FAQ_KEYS.map((item) => (
              <details key={item.q} className="group py-3 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-ink dark:text-slate-100">
                  {t(item.q)}
                  <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" />
                </summary>
                <p className="mt-1.5 text-[0.68rem] leading-relaxed text-muted dark:text-slate-400">{t(item.a)}</p>
              </details>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t("help.status")} hint={t("help.pendingValidation")} />
            <ul className="space-y-2 p-4 pt-2">
              {[
                {
                  icon: MessageCircle,
                  label: t("help.whatsapp"),
                  ok: state.settings.whatsappConnected,
                  note: state.settings.whatsappConnected ? t("help.configured") : t("help.notConfigured")
                },
                {
                  icon: Satellite,
                  label: t("help.satellite"),
                  ok: state.settings.satelliteTestMode === "validado",
                  note:
                    state.settings.satelliteTestMode === "validado"
                      ? t("help.configured")
                      : t("help.pendingValidation")
                },
                {
                  icon: Wifi,
                  label: t("help.maplibre"),
                  ok: true,
                  note: styleUrl ? t("help.configured") : t("map.satelliteReferenceShort")
                },
                {
                  icon: CreditCard,
                  label: t("help.payments"),
                  ok: false,
                  note: t("help.notConfigured")
                }
              ].map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2 dark:border-white/10"
                >
                  <item.icon aria-hidden="true" className="h-4 w-4 shrink-0 text-muted dark:text-slate-400" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-ink dark:text-slate-100">{item.label}</span>
                    <span className="text-[0.6rem] text-muted dark:text-slate-400">{item.note}</span>
                  </span>
                  <Badge tone={item.ok ? "success" : "warning"} dot>
                    {item.ok ? t("help.configured") : t("help.notConfigured")}
                  </Badge>
                </li>
              ))}
            </ul>
            <div className="border-t border-line p-3 dark:border-white/10">
              <InlineNotice tone="info">{t("help.pwa")}</InlineNotice>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("help.satellitePlan")} hint={t("help.satellite")} />
            <div className="p-4 pt-2">
              <p className="text-[0.68rem] leading-relaxed text-muted dark:text-slate-300">
                {t("help.satellitePlanText")}
              </p>
              <ul className="mt-3 space-y-1.5">
                {["help.step1", "help.step2", "help.step3", "help.step4"].map((key) => (
                  <li key={key} className="flex items-center gap-1.5 text-[0.65rem] text-muted dark:text-slate-400">
                    <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-warning" />
                    {t(key)}
                  </li>
                ))}
              </ul>
              <Link
                href="/app/mapa"
                className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                {t("nav.map")}
                <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <Card className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
            <Phone aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink dark:text-white">{t("help.contact")}</p>
            <p className="text-[0.68rem] text-muted dark:text-slate-400">{t("help.contactHint")}</p>
          </div>
        </div>
        <ButtonLink href="/app/comunicacion" variant="secondary" size="sm">
          {t("nav.comms")}
        </ButtonLink>
      </Card>

      <p className="text-center text-[0.62rem] leading-relaxed text-muted dark:text-slate-500">
        {t("state.demoNotice")}
      </p>
    </div>
  );
}
