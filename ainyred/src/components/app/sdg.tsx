import { CloudSun, Handshake, Wheat } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SDGS = [
  {
    number: 13,
    labelKey: "sdg.13",
    hintKey: "sdg.13hint",
    color: "#3F7E44",
    soft: "#E8F2E8",
    icon: CloudSun
  },
  {
    number: 17,
    labelKey: "sdg.17",
    hintKey: "sdg.17hint",
    color: "#19486A",
    soft: "#E8EEF4",
    icon: Handshake
  },
  {
    number: 2,
    labelKey: "sdg.2",
    hintKey: "sdg.2hint",
    color: "#D3A029",
    soft: "#FCF4DE",
    icon: Wheat
  }
];

export function SdgBadges({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {SDGS.map((sdg) => (
        <span
          key={sdg.number}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6rem] font-bold text-white"
          style={{ backgroundColor: sdg.color }}
          title={`${t("sdg.title")}: ${t(sdg.labelKey)}`}
        >
          ODS {sdg.number}
        </span>
      ))}
    </div>
  );
}

export function SdgCards() {
  const { t } = useI18n();
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-ink dark:text-white">{t("sdg.title")}</h2>
          <p className="mt-0.5 text-[0.65rem] text-muted dark:text-slate-400">{t("sdg.subtitle")}</p>
        </div>
        <Badge tone="info">{t("state.demoData")}</Badge>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {SDGS.map((sdg) => {
          const Icon = sdg.icon;
          return (
            <div
              key={sdg.number}
              className="rounded-xl border p-3"
              style={{ borderColor: `${sdg.color}40`, backgroundColor: sdg.soft }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: sdg.color }}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-lg font-bold leading-none" style={{ color: sdg.color }}>
                    {sdg.number}
                  </p>
                  <p className="text-[0.62rem] font-semibold text-slate-700">{t(sdg.labelKey)}</p>
                </div>
              </div>
              <p className="mt-2 text-[0.62rem] leading-relaxed text-slate-600">{t(sdg.hintKey)}</p>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[0.6rem] text-muted dark:text-slate-400">{t("sdg.visualNote")}</p>
    </Card>
  );
}
