"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  BellRing,
  CloudRain,
  Leaf,
  Megaphone,
  Recycle,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Truck,
  Users,
  WifiOff
} from "lucide-react";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  DemoBadge,
  InlineNotice,
  PageHeader,
  StatCard
} from "@/components/ui";
import { RouteMap } from "@/components/app/route-map";
import { SdgCards } from "@/components/app/sdg";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { getImpactStats } from "@/lib/impact";
import { incidentTone } from "@/lib/labels";
import { cn, formatDate, formatNumber, relativeTime } from "@/lib/utils";
import type { Role } from "@/lib/types";

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const session = state.session;

  const activeIncidents = useMemo(
    () =>
      state.incidents
        .filter((incident) => !["resuelta", "desactualizada"].includes(incident.status))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [state.incidents]
  );

  const pendingSync = state.messages.filter((message) => message.status === "pendiente").length;
  const unread = state.conversations.reduce((total, conversation) => total + conversation.unread, 0);

  if (!session) return null;

  const role: Role = session.roles[0];
  const myRequests = state.transportRequests.filter((request) => request.company === session.company);
  const completed = state.transportRequests.filter(
    (request) => request.company === session.company && request.status === "entregada"
  ).length;
  const offersReceived = myRequests.reduce((total, request) => total + request.offers.length, 0);
  const openTransports = state.transportRequests.filter((request) =>
    ["abierta", "con_ofertas"].includes(request.status)
  );
  const myDriver = state.drivers.find((driver) => driver.name === session.name);
  const docsPending = state.drivers.reduce(
    (total, driver) => total + driver.docs.filter((doc) => doc.status === "pendiente").length,
    0
  );
  const impact = getImpactStats(state);
  const topProducts = [...state.products]
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 4);

  const kpis =
    role === "transportista"
      ? [
          { label: t("dashboard.kpi.offers"), value: openTransports.length, icon: <Truck className="h-4 w-4" />, tone: "info" as const, hint: t("transport.available") },
          { label: t("stats.km"), value: myDriver?.km.toLocaleString("es-PE") ?? "—", icon: <PackageCheck className="h-4 w-4" />, tone: "brand" as const, hint: t("providers.km") },
          { label: t("transport.level"), value: myDriver ? `N${myDriver.level}` : "N0", icon: <Sparkles className="h-4 w-4" />, tone: "warning" as const, hint: t("providers.reputation") },
          { label: t("transport.rating"), value: myDriver?.rating.toFixed(1) ?? "—", icon: <ShieldCheck className="h-4 w-4" />, tone: "success" as const, hint: t("stats.measured") }
        ]
      : role === "admin"
        ? [
            { label: t("dashboard.kpi.alerts"), value: activeIncidents.length, icon: <TriangleAlert className="h-4 w-4" />, tone: "danger" as const, hint: t("incidents.title") },
            { label: t("admin.users"), value: state.users.length, icon: <Users className="h-4 w-4" />, tone: "brand" as const, hint: t("admin.subtitle") },
            { label: t("admin.docs"), value: docsPending + state.providers.filter((p) => !p.verified).length, icon: <PackageCheck className="h-4 w-4" />, tone: "warning" as const, hint: t("admin.docPending") },
            { label: t("admin.disputes"), value: state.disputes.filter((d) => d.status !== "resuelta").length, icon: <ShieldCheck className="h-4 w-4" />, tone: "info" as const, hint: t("admin.subtitle") }
          ]
        : [
            { label: t("dashboard.kpi.alerts"), value: state.weather.length + activeIncidents.length, icon: <BellRing className="h-4 w-4" />, tone: "danger" as const, hint: t("dashboard.alertsPanel") },
            { label: t("dashboard.kpi.transports"), value: myRequests.length, icon: <Truck className="h-4 w-4" />, tone: "brand" as const, hint: t("transport.offersCount", { count: offersReceived }) },
            { label: t("dashboard.kpi.providers"), value: state.providers.filter((provider) => provider.verified).length, icon: <Users className="h-4 w-4" />, tone: "info" as const, hint: t("providers.verifiedOnly") },
            { label: t("dashboard.kpi.deliveries"), value: completed, icon: <PackageCheck className="h-4 w-4" />, tone: "success" as const, hint: t("transport.status.entregada") }
          ];

  const quickActions =
    role === "transportista"
      ? [
          { href: "/app/transporte", label: t("transport.available"), icon: Truck },
          { href: "/app/incidencias?nueva=1", label: t("dashboard.quick.report"), icon: TriangleAlert },
          { href: "/app/mapa", label: t("nav.map"), icon: CloudRain },
          { href: "/app/configuracion", label: t("providers.reputation"), icon: ShieldCheck }
        ]
      : [
          { href: "/app/incidencias?nueva=1", label: t("dashboard.quick.report"), icon: TriangleAlert },
          { href: "/app/transporte?nueva=1", label: t("dashboard.quick.request"), icon: Truck },
          { href: "/app/proveedores", label: t("dashboard.quick.provider"), icon: Users },
          { href: "/app/marketing", label: t("dashboard.quick.marketing"), icon: Megaphone }
        ];

  const opportunities = state.commercialRequests.filter((request) => request.status !== "cerrada").slice(0, 3);
  const marketingLeads = state.marketingRequests.slice(0, 3);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("dashboard.title")}
        subtitle={t("dashboard.subtitle")}
        eyebrow={
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{t("role." + role)}</Badge>
            <DemoBadge />
            <span className="text-[0.65rem] text-muted dark:text-slate-400">
              {formatDate(new Date(), locale === "en" ? "en-PE" : "es-PE")}
            </span>
          </div>
        }
        actions={
          <ButtonLink href="/app/mapa" variant="secondary" size="sm">
            {t("dashboard.viewMap")}
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </ButtonLink>
        }
      />

      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink dark:text-white">
            {t("dashboard.greeting", { name: session.name.split(" ")[0] })}
          </h2>
          <p className="text-xs text-muted dark:text-slate-400">{t("dashboard.greetingRole")}</p>
        </div>
        <p className="text-[0.68rem] text-muted dark:text-slate-400">{t("dashboard.roleHint", { role: t("role." + role) })}</p>
      </div>

      <Card className="relative overflow-hidden border-brand-800 bg-brand-950 p-5 text-white">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
                <Recycle aria-hidden="true" className="h-5 w-5" />
              </span>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-cyan-300/80">
                {t("impact.title")}
              </p>
              <Badge tone="info">{t("common.demo")}</Badge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-brand-100/70">{t("impact.subtitle")}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-2xl font-bold tabular-nums">{formatNumber(impact.services)}</p>
                <p className="text-[0.6rem] text-brand-200/60">{t("impact.services")}</p>
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{formatNumber(impact.mypes)}</p>
                <p className="text-[0.6rem] text-brand-200/60">{t("impact.mypes")}</p>
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {formatNumber(impact.kgRecovered)} <span className="text-xs font-medium">kg</span>
                </p>
                <p className="text-[0.6rem] text-brand-200/60">{t("impact.kg")}</p>
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {formatNumber(impact.co2Kg)} <span className="text-xs font-medium">kg</span>
                </p>
                <p className="text-[0.6rem] text-brand-200/60">{t("impact.co2")}</p>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col lg:items-end">
            <p className="text-[0.62rem] text-brand-200/60">
              {formatNumber(impact.circularRoutes)} {t("impact.circularRoutes")} · {formatNumber(impact.kmShared)} km
            </p>
            <ButtonLink href="/app/transporte" variant="secondary" size="sm" className="border-white/20 bg-white/10 text-white hover:bg-white/20 dark:border-white/20 dark:text-white">
              <Leaf aria-hidden="true" className="h-3.5 w-3.5" />
              {t("impact.viewCircular")}
            </ButtonLink>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <StatCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            icon={kpi.icon}
            tone={kpi.tone}
            hint={kpi.hint}
          />
        ))}
      </div>

      {pendingSync > 0 ? (
        <InlineNotice
          tone="warning"
          title={t("dashboard.pendingSync")}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                actions.setConnectivity("online");
                actions.syncPending();
              }}
            >
              <WifiOff aria-hidden="true" className="h-3.5 w-3.5" />
              {t("action.sync")}
            </Button>
          }
        >
          {t("comms.offlineQueue", { count: pendingSync })}
        </InlineNotice>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title={t("dashboard.mapTitle")}
            hint={t("dashboard.mapSubtitle")}
            action={
              <Link
                href="/app/mapa"
                className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                {t("action.seeDetails")}
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </Link>
            }
          />
          <div className="p-4 pt-3">
            <RouteMap
              incidents={state.incidents}
              weather={state.weather}
              drivers={state.drivers}
              height="h-[300px] sm:h-[340px]"
              compact
            />
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.66rem] text-muted dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#16A34A]" /> {t("incidents.status.resuelta")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#EAB308]" /> {t("incidents.status.confirmada")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> {t("incidents.severity.alta")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#94A3B8]" /> {t("incidents.status.pendiente")}
              </span>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title={t("incidents.title")}
            hint={t("dashboard.incidentsHint")}
            action={<Badge tone="warning">{activeIncidents.length}</Badge>}
          />
          <ul className="mt-2 flex-1 divide-y divide-line px-4 dark:divide-white/10">
            {activeIncidents.slice(0, 5).map((incident) => (
              <li key={incident.id}>
                <Link
                  href={`/app/incidencias?incident=${incident.id}`}
                  className=" flex items-start gap-2.5 py-3 transition hover:opacity-80"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white dark:ring-navy-850",
                      incident.status === "pendiente" && "bg-[#94A3B8]",
                      incident.status === "comunidad" && "bg-[#EAB308]",
                      incident.status === "confirmada" && "bg-[#EAB308]",
                      incident.status === "validada" && "bg-[#DC2626]",
                      incident.status === "resuelta" && "bg-[#16A34A]"
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-ink dark:text-white">
                      {incident.title}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone={incidentTone(incident.status)} dot>
                        {t("incidents.status." + incident.status)}
                      </Badge>
                      <span className="text-[0.62rem] text-muted dark:text-slate-400">
                        {relativeTime(incident.createdAt, locale)}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-line p-3 dark:border-white/10">
            <ButtonLink href="/app/incidencias" variant="secondary" size="sm" block>
              {t("action.viewAll")}
            </ButtonLink>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-4 xl:col-span-1">
          <CardHeader className="px-0 pt-0" title={t("dashboard.quick")} />
          <div className="mt-3 grid grid-cols-2 gap-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href + action.label}
                  href={action.href}
                  className="flex flex-col gap-2 rounded-xl border border-line bg-slate-50/60 p-3 text-xs font-semibold text-ink transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/10"
                >
                  <Icon aria-hidden="true" className="h-5 w-5 text-brand-700 dark:text-brand-300" />
                  <span className="leading-snug">{action.label}</span>
                </Link>
              );
            })}
          </div>
          {unread > 0 ? (
            <Link
              href="/app/comunicacion"
              className="mt-3 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-900 dark:border-satellite/30 dark:bg-satellite/10 dark:text-blue-200"
            >
              {t("nav.comms")}
              <Badge tone="info">{unread}</Badge>
            </Link>
          ) : null}
        </Card>

        <Card className="xl:col-span-1">
          <CardHeader
            title={role === "marketing" ? t("marketing.requests") : t("market.opportunities")}
            hint={role === "marketing" ? t("marketing.subtitle") : t("market.subtitle")}
            action={
              <Link href={role === "marketing" ? "/app/marketing" : "/app/mercado"} className="text-[0.68rem] font-semibold text-brand-700 hover:underline dark:text-brand-300">
                {t("action.viewAll")}
              </Link>
            }
          />
          <ul className="mt-2 divide-y divide-line px-4 dark:divide-white/10">
            {(role === "marketing" ? marketingLeads : opportunities).slice(0, 3).map((item) => (
              <li key={item.id} className="py-3">
                <p className="truncate text-xs font-semibold text-ink dark:text-white">
                  {"title" in item ? item.title : item.need}
                </p>
                <p className="mt-0.5 truncate text-[0.65rem] text-muted dark:text-slate-400">
                  {"buyer" in item
                    ? `${item.buyer} · S/ ${item.budget.toLocaleString("es-PE")}`
                    : `${item.company} · S/ ${item.budget.toLocaleString("es-PE")}`}
                </p>
                <Badge tone="brand" className="mt-1.5">
                  {"quantity" in item ? item.quantity : t("marketing.requests")}
                </Badge>
              </li>
            ))}
          </ul>
          {opportunities.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-muted dark:text-slate-400">{t("state.empty")}</p>
          ) : null}
        </Card>

        <Card className="xl:col-span-1">
          <CardHeader title={t("dashboard.alertsPanel")} hint={t("map.sources")} action={<Badge tone="warning">{state.weather.length}</Badge>} />
          <ul className="mt-2 divide-y divide-line px-4 dark:divide-white/10">
            {state.weather.map((alert) => (
              <li key={alert.id} className="flex items-start gap-2.5 py-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-warning/10 dark:text-amber-300">
                  <CloudRain aria-hidden="true" className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink dark:text-white">{alert.title}</p>
                  <p className="mt-0.5 truncate text-[0.63rem] text-muted dark:text-slate-400">
                    {alert.area} · {alert.source}
                  </p>
                </div>
                <Badge tone={alert.level === "rojo" ? "danger" : alert.level === "naranja" ? "warning" : "neutral"}>
                  {t("map.level." + alert.level)}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={t("circular.title")}
            hint={t("circular.subtitle")}
            action={<Badge tone="success">{t("state.demoData")}</Badge>}
          />
          <div className="grid gap-3 p-4 pt-2 sm:grid-cols-3">
            {[
              { label: t("circular.services"), value: formatNumber(impact.circularRoutes), icon: Recycle },
              { label: t("circular.kg"), value: `${formatNumber(impact.kgRecovered)} kg`, icon: Leaf },
              { label: t("circular.mypes"), value: formatNumber(impact.mypes), icon: Users }
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                <item.icon aria-hidden="true" className="h-4 w-4 text-brand-700 dark:text-brand-300" />
                <p className="mt-2 text-lg font-bold tabular-nums text-ink dark:text-white">{item.value}</p>
                <p className="text-[0.6rem] text-muted dark:text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 px-4 pb-4">
            <Badge tone="brand">
              <Recycle aria-hidden="true" className="h-3 w-3" />
              {t("circular.reverse")}
            </Badge>
            <Badge tone="info">{t("circular.shared")}</Badge>
            <ButtonLink href="/app/transporte" variant="ghost" size="sm" className="ml-auto">
              {t("circular.link")}
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </ButtonLink>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t("dashboard.topProducts")}
            hint={t("dashboard.topProductsHint")}
            action={
              <Link href="/app/mercado" className="text-[0.68rem] font-semibold text-brand-700 hover:underline dark:text-brand-300">
                {t("action.viewAll")}
              </Link>
            }
          />
          <ul className="mt-2 divide-y divide-line px-4 dark:divide-white/10">
            {topProducts.map((product) => (
              <li key={product.id} className="flex items-center gap-2.5 py-2.5">
                <span aria-hidden="true" className="text-lg">{product.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.68rem] font-semibold text-ink dark:text-white">{product.title}</p>
                  <p className="truncate text-[0.6rem] text-muted dark:text-slate-400">{product.producer}</p>
                </div>
                <div className="text-right">
                  <p className="text-[0.65rem] font-bold text-ink dark:text-slate-100">
                    {product.quantity.toLocaleString("es-PE")}
                  </p>
                  <p className="text-[0.58rem] text-muted dark:text-slate-400">{product.unit}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <SdgCards />

      <Card className="flex flex-col items-start justify-between gap-4 border-brand-200 bg-brand-50 p-5 dark:border-brand-500/20 dark:bg-brand-500/10 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-white">
            <Megaphone aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-brand-950 dark:text-white">{t("dashboard.growthTitle")}</p>
            <p className="mt-0.5 text-xs text-brand-900/70 dark:text-brand-100/80">{t("dashboard.growthText")}</p>
          </div>
        </div>
        <ButtonLink href="/app/marketing">
          {t("action.explore")}
          <Search aria-hidden="true" className="h-4 w-4" />
        </ButtonLink>
      </Card>

      <p className="text-center text-[0.62rem] leading-relaxed text-muted dark:text-slate-500">
        {t("state.demoNotice")}
      </p>
    </div>
  );
}
