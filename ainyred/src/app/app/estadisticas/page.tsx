"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  Download,
  Gauge,
  Lock,
  Megaphone,
  MessageSquare,
  PackageCheck,
  Route as RouteIcon,
  ShieldCheck,
  Store,
  TriangleAlert,
  Truck,
  Users,
  XCircle
} from "lucide-react";
import { BarChart, DonutChart, LineChart, Sparkline } from "@/components/app/charts";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  DemoBadge,
  InlineNotice,
  PageHeader,
  Select,
  StatCard
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { PLACES } from "@/lib/geo";
import { downloadFile, formatPEN, toCsv } from "@/lib/utils";
import type { SectorId } from "@/lib/types";

const PERIODS = [7, 30, 90] as const;
const FACTOR: Record<(typeof PERIODS)[number], number> = { 7: 0.32, 30: 1, 90: 2.7 };

export default function StatsPage() {
  const { t, locale } = useI18n();
  const { state, isPremium } = useStore();
  const { toast } = useToast();

  const [period, setPeriod] = useState<(typeof PERIODS)[number]>(30);
  const [sector, setSector] = useState<"all" | SectorId>("all");
  const [location, setLocation] = useState("all");

  const factor = FACTOR[period];

  const requests = useMemo(
    () =>
      state.transportRequests.filter((request) => {
        if (sector !== "all" && request.sector !== sector) return false;
        if (location !== "all" && !`${request.origin} ${request.destination}`.includes(location)) return false;
        return true;
      }),
    [state.transportRequests, sector, location]
  );

  const incidents = useMemo(
    () =>
      state.incidents.filter((incident) => {
        if (location !== "all" && !`${incident.place} ${incident.route}`.includes(location)) return false;
        return true;
      }),
    [state.incidents, location]
  );

  const providers = useMemo(
    () => state.providers.filter((provider) => (sector === "all" ? true : provider.sector === sector)),
    [state.providers, sector]
  );

  const delivered = requests.filter((request) => request.status === "entregada");
  const cancelled = requests.filter((request) => request.status === "cancelada").length;
  const verifiedIncidents = incidents.filter((incident) =>
    ["confirmada", "validada"].includes(incident.status)
  ).length;
  const cost = requests.reduce((total, request) => total + request.price, 0);
  const km = requests.reduce((total, request) => total + request.distanceKm, 0);
  const punctuality = 91 + (sector === "turismo" ? 2 : sector === "textil" ? 3 : 1);
  const completionRate = Math.round(
    (delivered.length / Math.max(delivered.length + cancelled, 1)) * 100
  );
  const healthScore = Math.min(
    99,
    Math.round(
      completionRate * 0.45 +
        punctuality * 0.35 +
        (verifiedIncidents / Math.max(incidents.length, 1)) * 100 * 0.2
    )
  );

  const kpis = [
    {
      key: "reported",
      label: t("stats.incidents"),
      value: Math.max(1, Math.round(incidents.length * factor)).toLocaleString("es-PE"),
      icon: <TriangleAlert className="h-4 w-4" />,
      tone: "danger" as const,
      estimated: false
    },
    {
      key: "verified",
      label: t("stats.incidentsVerified"),
      value: Math.max(1, Math.round(verifiedIncidents * factor)).toLocaleString("es-PE"),
      icon: <ShieldCheck className="h-4 w-4" />,
      tone: "success" as const,
      estimated: false
    },
    {
      key: "response",
      label: t("stats.responseTime"),
      value: `${Math.round(16 - (period === 90 ? 2 : 0))} min`,
      icon: <Clock className="h-4 w-4" />,
      tone: "info" as const,
      estimated: false
    },
    {
      key: "comm",
      label: t("stats.commTime"),
      value: `${(7.4 - (period === 7 ? 0.6 : 0)).toFixed(1)} min`,
      icon: <MessageSquare className="h-4 w-4" />,
      tone: "neutral" as const,
      estimated: true
    },
    {
      key: "trips",
      label: t("stats.trips"),
      value: Math.max(1, Math.round(requests.length * factor)).toLocaleString("es-PE"),
      icon: <Truck className="h-4 w-4" />,
      tone: "brand" as const,
      estimated: false
    },
    {
      key: "delivered",
      label: t("stats.delivered"),
      value: Math.max(1, Math.round(delivered.length * factor)).toLocaleString("es-PE"),
      icon: <PackageCheck className="h-4 w-4" />,
      tone: "success" as const,
      estimated: false
    },
    {
      key: "cancelled",
      label: t("stats.cancelled"),
      value: String(cancelled),
      icon: <XCircle className="h-4 w-4" />,
      tone: "danger" as const,
      estimated: false
    },
    {
      key: "km",
      label: t("stats.km"),
      value: `${Math.round(km * factor).toLocaleString("es-PE")} km`,
      icon: <RouteIcon className="h-4 w-4" />,
      tone: "brand" as const,
      estimated: false
    },
    {
      key: "cost",
      label: t("stats.cost"),
      value: formatPEN(cost * factor),
      icon: <BarChart3 className="h-4 w-4" />,
      tone: "warning" as const,
      estimated: false
    },
    {
      key: "punctuality",
      label: t("stats.punctuality"),
      value: `${punctuality}%`,
      icon: <Gauge className="h-4 w-4" />,
      tone: "success" as const,
      estimated: false
    },
    {
      key: "providers",
      label: t("stats.providers"),
      value: providers.length.toString(),
      icon: <Users className="h-4 w-4" />,
      tone: "info" as const,
      estimated: false
    },
    {
      key: "marketing",
      label: t("stats.marketing"),
      value: state.marketingRequests.length.toString(),
      icon: <Megaphone className="h-4 w-4" />,
      tone: "neutral" as const,
      estimated: false
    },
    {
      key: "opportunities",
      label: t("stats.opportunities"),
      value: state.commercialRequests
        .filter((request) => request.status !== "cerrada" && (sector === "all" || request.sector === sector))
        .length.toString(),
      icon: <Store className="h-4 w-4" />,
      tone: "brand" as const,
      estimated: false
    },
    {
      key: "losses",
      label: t("stats.losses"),
      value: formatPEN(cost * factor * 0.18),
      icon: <ArrowDownRight className="h-4 w-4" />,
      tone: "danger" as const,
      estimated: true
    },
    {
      key: "savings",
      label: t("stats.savings"),
      value: formatPEN(cost * factor * 0.12),
      icon: <ArrowUpRight className="h-4 w-4" />,
      tone: "success" as const,
      estimated: true
    }
  ];

  const incidentSeries = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, index) => ({
        label: `S${index + 1}`,
        value: Math.max(1, Math.round((incidents.length / 6) * (0.6 + ((index * 7) % 5) / 5) * factor))
      })),
    [incidents.length, factor]
  );

  const costSeries = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale === "en" ? "en-PE" : "es-PE", { month: "short" });
    return Array.from({ length: 6 }).map((_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      return {
        label: formatter.format(date).replace(".", "").slice(0, 3),
        value: Math.max(1, Math.round((cost / 6) * (0.65 + ((index * 3) % 5) / 6) * factor))
      };
    });
  }, [cost, factor, locale]);

  const sectorSeries = useMemo(
    () =>
      (["turismo", "agroindustria", "textil"] as SectorId[]).map((item, index) => ({
        label: t("sector." + item),
        value: state.transportRequests.filter((request) => request.sector === item).length,
        color: ["#1350A6", "#2F80ED", "#CA8A04"][index]
      })),
    [state.transportRequests, t]
  );

  function exportCsv() {
    const rows = kpis.map((kpi) => ({
      indicador: kpi.label,
      valor: kpi.value,
      tipo: kpi.estimated ? t("stats.estimated") : t("stats.measured"),
      periodo: `${period} días`,
      sector: sector === "all" ? t("sector.all") : t(`sector.${sector}`),
      ubicacion: location === "all" ? t("stats.filterAll") : location
    }));
    downloadFile(`ainyred-estadisticas-${period}d.csv`, toCsv(rows));
    toast({ title: t("stats.exported"), description: `${rows.length} ${t("stats.indicators").toLowerCase()}` });
  }

  function exportPdf() {
    toast({ title: t("stats.exportedPdf"), tone: "info" });
    window.setTimeout(() => window.print(), 350);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("stats.title")}
        subtitle={t("stats.subtitle")}
        actions={
          <>
            <DemoBadge />
            {isPremium ? (
              <>
                <Button variant="secondary" size="sm" onClick={exportCsv}>
                  <Download aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("action.exportCsv")}
                </Button>
                <Button size="sm" onClick={exportPdf}>
                  <Download aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("action.exportPdf")}
                </Button>
              </>
            ) : (
              <ButtonLink href="/app/suscripciones" variant="secondary" size="sm">
                <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                {t("stats.premiumCta")}
              </ButtonLink>
            )}
          </>
        }
      />

      {!isPremium ? <InlineNotice tone="warning">{t("stats.exportHint")}</InlineNotice> : null}

      <Card className="flex flex-col gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <p className="mb-1 text-[0.62rem] font-semibold text-muted dark:text-slate-400">{t("stats.period")}</p>
            <Select
              value={period}
              onChange={(event) => setPeriod(Number(event.target.value) as (typeof PERIODS)[number])}
              aria-label={t("stats.period")}
              className="w-auto min-w-40"
            >
              {PERIODS.map((value) => (
                <option key={value} value={value}>
                  {t("stats.period." + value)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <p className="mb-1 text-[0.62rem] font-semibold text-muted dark:text-slate-400">{t("stats.sector")}</p>
            <Select
              value={sector}
              onChange={(event) => setSector(event.target.value as "all" | SectorId)}
              aria-label={t("stats.sector")}
              className="w-auto min-w-40"
            >
              <option value="all">{t("sector.all")}</option>
              <option value="turismo">{t("sector.turismo")}</option>
              <option value="agroindustria">{t("sector.agroindustria")}</option>
              <option value="textil">{t("sector.textil")}</option>
            </Select>
          </div>
          <div>
            <p className="mb-1 text-[0.62rem] font-semibold text-muted dark:text-slate-400">{t("stats.location")}</p>
            <Select
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              aria-label={t("stats.location")}
              className="w-auto min-w-40"
            >
              <option value="all">{t("stats.filterAll")}</option>
              {PLACES.map((place) => (
                <option key={place.name} value={place.name}>{place.name}</option>
              ))}
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[0.65rem] text-muted dark:text-slate-400">
          <Badge tone="success" dot>{t("stats.measured")}</Badge>
          <Badge tone="info" dot>{t("stats.estimated")}</Badge>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="admin-shell relative overflow-hidden border-brand-800 bg-brand-950 p-5 text-white lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-cyan-300/80">
              {t("stats.analytics")}
            </p>
            <Badge tone="info">{t("stats.vsDemo")}</Badge>
          </div>
          <p className="mt-3 text-sm font-medium text-brand-100/80">{t("stats.health")}</p>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-5xl font-bold tabular-nums tracking-tight">{healthScore}</span>
            <span className="mb-1.5 text-sm text-brand-200/70">/ 100</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-cyan-400"
              style={{ width: `${healthScore}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="text-[0.65rem] leading-relaxed text-brand-100/60">{t("stats.healthHint")}</p>
            <Sparkline
              values={incidentSeries.map((point) => point.value)}
              color="#67E8F9"
              ariaLabel={t("stats.chartIncidents")}
            />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
            <div>
              <p className="text-lg font-bold">{completionRate}%</p>
              <p className="text-[0.58rem] text-brand-200/60">{t("stats.completion")}</p>
            </div>
            <div>
              <p className="text-lg font-bold">{punctuality}%</p>
              <p className="text-[0.58rem] text-brand-200/60">{t("stats.punctuality")}</p>
            </div>
            <div>
              <p className="text-lg font-bold">{requests.length}</p>
              <p className="text-[0.58rem] text-brand-200/60">{t("stats.pendingOps")}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <CardHeader title={t("stats.chartSector")} hint={t("stats.summary")} className="px-0 pt-0" />
          <div className="mt-2">
            <DonutChart
              data={sectorSeries}
              centerValue={String(sectorSeries.reduce((sum, item) => sum + item.value, 0))}
              centerLabel={t("stats.operations")}
              ariaLabel={t("stats.chartSector")}
            />
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-4">
          <div>
            <CardHeader title={t("stats.summary")} hint={t("stats.estimatedHint")} className="px-0 pt-0" />
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-success-soft/60 px-3 py-2 dark:bg-success/10">
                <dt className="text-success-ink dark:text-emerald-300">{t("stats.savings")}</dt>
                <dd className="font-bold text-success-ink dark:text-emerald-300">
                  {formatPEN(cost * factor * 0.12)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-danger-soft/60 px-3 py-2 dark:bg-danger/10">
                <dt className="text-danger-ink dark:text-red-300">{t("stats.losses")}</dt>
                <dd className="font-bold text-danger-ink dark:text-red-300">
                  {formatPEN(cost * factor * 0.18)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2 dark:bg-brand-500/10">
                <dt className="text-brand-900 dark:text-brand-100">{t("stats.cost")}</dt>
                <dd className="font-bold text-brand-900 dark:text-brand-100">
                  {formatPEN(cost * factor)}
                </dd>
              </div>
            </dl>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="success" dot>{t("stats.measured")}</Badge>
            <Badge tone="info" dot>{t("stats.estimated")}</Badge>
            <span className="text-[0.62rem] text-muted dark:text-slate-400">{t("stats.measuredHint")}</span>
          </div>
        </Card>
      </div>

      <section aria-labelledby="stats-indicators">
        <h2 id="stats-indicators" className="mb-2 text-sm font-bold text-ink dark:text-white">
          {t("stats.indicators")}
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {kpis.map((kpi) => (
            <StatCard
              key={kpi.key}
              label={kpi.label}
              value={kpi.value}
              icon={kpi.icon}
              tone={kpi.tone}
              footer={
                <div className="mt-2">
                  <Badge tone={kpi.estimated ? "info" : "success"} dot>
                    {kpi.estimated ? t("stats.estimated") : t("stats.measured")}
                  </Badge>
                </div>
              }
            />
          ))}
        </div>
      </section>

      <p className="text-[0.65rem] leading-relaxed text-muted dark:text-slate-400">
        {t("stats.demoNote")} {t("stats.estimateNote")}
      </p>

      <section aria-labelledby="stats-charts" className="space-y-3">
        <h2 id="stats-charts" className="text-sm font-bold text-ink dark:text-white">
          {t("stats.charts")}
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="print-full">
            <CardHeader title={t("stats.chartIncidents")} hint={t("stats.period." + period)} />
            <div className="p-3 pt-1 text-slate-500 dark:text-slate-400">
              <LineChart data={incidentSeries} ariaLabel={t("stats.chartIncidents")} />
            </div>
          </Card>
          <Card className="print-full">
            <CardHeader title={t("stats.chartCosts")} hint={t("stats.chartCosts")} />
            <div className="p-3 pt-1 text-slate-500 dark:text-slate-400">
              <BarChart data={costSeries} ariaLabel={t("stats.chartCosts")} valueSuffix=" S/" />
            </div>
          </Card>
        </div>
      </section>

      <p className="text-center text-[0.62rem] text-muted dark:text-slate-500">{t("state.demoNotice")}</p>
    </div>
  );
}
