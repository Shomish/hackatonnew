"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Filter,
  Leaf,
  MapPin,
  MessageSquare,
  Recycle,
  Search,
  ShieldCheck,
  Star,
  Truck
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  InlineNotice,
  Input,
  LevelBadge,
  Modal,
  PageHeader,
  Progress,
  Rating,
  Select,
  Switch,
  Tabs
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore, driverLevelLabel } from "@/lib/store";
import { getImpactStats } from "@/lib/impact";
import { SdgBadges } from "@/components/app/sdg";
import { formatNumber, formatPEN, relativeTime } from "@/lib/utils";
import type { Driver, Provider, SectorId } from "@/lib/types";

type Selection = { kind: "driver" | "provider"; id: string } | null;
type SortKey = "rating" | "completed" | "km";

export default function ProvidersPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const router = useRouter();

  const [tab, setTab] = useState<"drivers" | "providers">("drivers");
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState<"all" | SectorId>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("rating");
  const [selection, setSelection] = useState<Selection>(null);
  const impact = getImpactStats(state);

  const selectedDriver =
    selection?.kind === "driver" ? state.drivers.find((driver) => driver.id === selection.id) ?? null : null;
  const selectedProvider =
    selection?.kind === "provider" ? state.providers.find((provider) => provider.id === selection.id) ?? null : null;

  const drivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.drivers
      .filter((driver) => (sector === "all" ? true : driver.sector === sector))
      .filter((driver) => (verifiedOnly ? driver.verified : true))
      .filter((driver) => (availableOnly ? driver.available : true))
      .filter(
        (driver) =>
          !q ||
          driver.name.toLowerCase().includes(q) ||
          driver.company.toLowerCase().includes(q) ||
          driver.base.toLowerCase().includes(q) ||
          driver.vehicle.plate.toLowerCase().includes(q)
      )
      .sort((a, b) => (sort === "km" ? b.km - a.km : sort === "completed" ? b.trips - a.trips : b.rating - a.rating));
  }, [state.drivers, search, sector, verifiedOnly, availableOnly, sort]);

  const providers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.providers
      .filter((provider) => (sector === "all" ? true : provider.sector === sector))
      .filter((provider) => (verifiedOnly ? provider.verified : true))
      .filter((provider) => (availableOnly ? provider.available : true))
      .filter(
        (provider) =>
          !q ||
          provider.name.toLowerCase().includes(q) ||
          provider.specialty.toLowerCase().includes(q) ||
          provider.location.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        sort === "km" ? b.servicesCompleted - a.servicesCompleted : sort === "completed" ? b.servicesCompleted - a.servicesCompleted : b.rating - a.rating
      );
  }, [state.providers, search, sector, verifiedOnly, availableOnly, sort]);

  const total = tab === "drivers" ? drivers.length : providers.length;

  function contact(name: string, subtitle: string) {
    const existing = state.conversations.find(
      (conversation) => conversation.type === "direct" && conversation.title === name
    );
    const conversation =
      existing ??
      actions.addConversation({ title: name, subtitle, type: "direct" });
    setSelection(null);
    toast({ title: t("providers.contactStarted"), description: name, tone: "info" });
    router.push(`/app/comunicacion?c=${conversation.id}`);
  }

  const levelMeta = state.settings.reputation;
  const nextLevel = selectedDriver
    ? [...levelMeta].sort((a, b) => a.level - b.level).find((level) => level.km > selectedDriver.km)
    : undefined;
  const currentLevel = selectedDriver
    ? [...levelMeta].sort((a, b) => a.level - b.level).filter((level) => level.km <= selectedDriver.km).pop()
    : undefined;
  const levelProgress = selectedDriver
    ? nextLevel
      ? Math.min(100, Math.round(((selectedDriver.km - (currentLevel?.km ?? 0)) / (nextLevel.km - (currentLevel?.km ?? 0))) * 100))
      : 100
    : 0;

  const docTone = (status: "aprobado" | "pendiente" | "rechazado") =>
    status === "aprobado" ? "success" : status === "pendiente" ? "warning" : "danger";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("providers.title")}
        subtitle={t("providers.subtitle")}
        actions={<Badge tone="brand">{t("state.demoData")}</Badge>}
      />

      <Card className="border-cyan-200 bg-cyan-50/50 p-4 dark:border-cyan-400/20 dark:bg-cyan-400/5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
                <Recycle aria-hidden="true" className="h-5 w-5" />
              </span>
              <h2 className="text-sm font-bold text-ink dark:text-white">{t("circular.title")}</h2>
              <Badge tone="success">{t("state.demoData")}</Badge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted dark:text-slate-300">
              {t("circular.subtitle")}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="brand">
                <Recycle aria-hidden="true" className="h-3 w-3" />
                {t("circular.reverse")}
              </Badge>
              <Badge tone="info">{t("circular.shared")}</Badge>
              <SdgBadges />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 lg:min-w-[330px]">
            <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-white/10">
              <p className="text-lg font-bold tabular-nums text-ink dark:text-white">
                {formatNumber(impact.services)}
              </p>
              <p className="text-[0.58rem] text-muted dark:text-slate-400">{t("impact.services")}</p>
            </div>
            <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-white/10">
              <p className="text-lg font-bold tabular-nums text-ink dark:text-white">
                {formatNumber(impact.kgRecovered)}
              </p>
              <p className="text-[0.58rem] text-muted dark:text-slate-400">{t("impact.kg")}</p>
            </div>
            <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-white/10">
              <p className="text-lg font-bold tabular-nums text-ink dark:text-white">
                {formatNumber(impact.mypes)}
              </p>
              <p className="text-[0.58rem] text-muted dark:text-slate-400">{t("impact.mypes")}</p>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-cyan-200/60 pt-3 dark:border-cyan-400/10">
          <p className="text-[0.65rem] text-muted dark:text-slate-400">
            {t("circular.reverseHint")} {t("circular.note")}
          </p>
          <ButtonLink href="/app/transporte" variant="secondary" size="sm" className="ml-auto">
            <Leaf aria-hidden="true" className="h-3.5 w-3.5" />
            {t("circular.link")}
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </ButtonLink>
        </div>
      </Card>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            { value: "drivers", label: t("providers.drivers"), count: state.drivers.length },
            { value: "providers", label: t("providers.business"), count: state.providers.length }
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("providers.search")}
              aria-label={t("action.search")}
              className="w-full pl-9 sm:w-72"
            />
          </div>
          <Select
            value={sector}
            onChange={(event) => setSector(event.target.value as "all" | SectorId)}
            aria-label={t("providers.filterSector")}
            className="w-auto min-w-36"
          >
            <option value="all">{t("sector.all")}</option>
            <option value="turismo">{t("sector.turismo")}</option>
            <option value="agroindustria">{t("sector.agroindustria")}</option>
            <option value="textil">{t("sector.textil")}</option>
          </Select>
          <Select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            aria-label={t("providers.sort")}
            className="w-auto min-w-40"
          >
            <option value="rating">{t("providers.sortRating")}</option>
            <option value="completed">{t("providers.sortCompleted")}</option>
            <option value="km">{t("providers.sortKm")}</option>
          </Select>
        </div>
      </div>

      <Card className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <Filter aria-hidden="true" className="hidden h-4 w-4 text-muted sm:block" />
          <Switch checked={verifiedOnly} onChange={setVerifiedOnly} label={t("providers.verifiedOnly")} />
          <Switch checked={availableOnly} onChange={setAvailableOnly} label={t("providers.availableOnly")} />
        </div>
        <span className="text-[0.68rem] text-muted dark:text-slate-400">
          {t("common.results", { count: total })} · {t("state.demoData")}
        </span>
      </Card>

      <InlineNotice tone="info">{t("providers.levelHint")}</InlineNotice>

      {(tab === "drivers" ? drivers : providers).length === 0 ? (
        <EmptyState
          icon={<Filter aria-hidden="true" className="h-5 w-5" />}
          title={t("providers.noResults")}
          hint={t("state.emptyHint")}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch("");
                setSector("all");
                setVerifiedOnly(false);
                setAvailableOnly(false);
              }}
            >
              {t("action.clearFilters")}
            </Button>
          }
        />
      ) : tab === "drivers" ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {drivers.map((driver) => (
            <Card key={driver.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar name={driver.name} tone={driver.id.length % 6} size="lg" src={driver.photoUrl} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink dark:text-white">{driver.name}</p>
                    <p className="truncate text-[0.65rem] text-muted dark:text-slate-400">{driver.company}</p>
                  </div>
                </div>
                <Badge tone={driver.available ? "success" : "unverified"} dot>
                  {driver.available ? t("marketing.available") : t("marketing.notAvailable")}
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <LevelBadge level={driver.level} label={driverLevelLabel(driver.level)} />
                <Badge tone={driver.verified ? "info" : "unverified"}>
                  <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                  {driver.verified ? t("providers.verifiedOnly") : t("providers.docPending")}
                </Badge>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <Rating value={driver.rating} count={driver.reviews} />
                <span className="text-[0.65rem] text-muted dark:text-slate-400">
                  {driver.km.toLocaleString("es-PE")} {t("providers.km")} · {driver.trips} {t("providers.trips")}
                </span>
              </div>

              <div className="mt-3 rounded-xl bg-slate-50 p-2.5 text-[0.68rem] text-muted dark:bg-white/5 dark:text-slate-400">
                <p className="flex items-center gap-1.5">
                  <Truck aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span className="capitalize">{driver.vehicle.type}</span> · {driver.vehicle.plate} ·{" "}
                  {driver.vehicle.capacityKg.toLocaleString("es-PE")} kg
                  {driver.vehicle.refrigerated ? ` · ${t("providers.refrigerated")}` : ""}
                </p>
                <p className="mt-1 flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  {t("providers.base")}: {driver.base} · {t("state.lastUpdate")}: {relativeTime(driver.lastSeen, locale)}
                </p>
              </div>

              <div className="mt-3 flex gap-2 border-t border-line pt-3 dark:border-white/10">
                <Button
                  variant="secondary"
                  size="sm"
                  block
                  onClick={() => setSelection({ kind: "driver", id: driver.id })}
                >
                  {t("providers.viewProfile")}
                </Button>
                <Button
                  size="sm"
                  block
                  onClick={() =>
                    contact(
                      driver.name,
                      `${driverLevelLabel(driver.level)} · ${driver.vehicle.type.toUpperCase()} ${driver.vehicle.plate}`
                    )
                  }
                >
                  <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("action.contact")}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {providers.map((provider) => (
            <Card key={provider.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                    <Building2 aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink dark:text-white">{provider.name}</p>
                    <p className="truncate text-[0.65rem] text-muted dark:text-slate-400">{provider.specialty}</p>
                  </div>
                </div>
                {provider.sponsored ? <Badge tone="premium">{t("providers.sponsored")}</Badge> : null}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Badge tone="brand">{t("sector." + provider.sector)}</Badge>
                <LevelBadge level={provider.level} label={driverLevelLabel(provider.level)} />
                <Badge tone={provider.verified ? "info" : "unverified"}>
                  <ShieldCheck aria-hidden="true" className="h-3 w-3" />
                  {provider.verified ? t("providers.verifiedOnly") : t("providers.docPending")}
                </Badge>
                <Badge tone={provider.available ? "success" : "unverified"}>
                  {provider.available ? t("marketing.available") : t("marketing.notAvailable")}
                </Badge>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <Rating value={provider.rating} count={provider.reviews} />
                <span className="text-[0.65rem] text-muted dark:text-slate-400">
                  {provider.servicesCompleted} {t("providers.completed")}
                </span>
              </div>

              <p className="mt-2 flex items-center gap-1.5 text-[0.68rem] text-muted dark:text-slate-400">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                {provider.location} · {t("providers.years", { count: provider.years })}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 dark:border-white/10">
                <span className="text-xs font-semibold text-ink dark:text-white">
                  {t("providers.priceFrom", { price: formatPEN(provider.priceFrom) })}
                  <span className="ml-1 text-[0.6rem] font-normal text-muted dark:text-slate-400">
                    {provider.priceUnit}
                  </span>
                </span>
                <div className="flex gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelection({ kind: "provider", id: provider.id })}
                  >
                    {t("providers.viewProfile")}
                  </Button>
                  <Button size="sm" onClick={() => contact(provider.name, provider.specialty)}>
                    {t("action.contact")}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selectedDriver)}
        onClose={() => setSelection(null)}
        title={selectedDriver?.name ?? ""}
        description={selectedDriver ? `${selectedDriver.company} · ${selectedDriver.base}` : undefined}
        size="lg"
        footer={
          selectedDriver ? (
            <>
              {state.session?.roles.includes("transportista") && state.session.name === selectedDriver.name ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => actions.toggleDriverAvailability(selectedDriver.id)}
                >
                  {selectedDriver.available ? t("transport.availabilityOff") : t("transport.availabilityOn")}
                </Button>
              ) : null}
              <Button
                size="sm"
                onClick={() =>
                  contact(
                    selectedDriver.name,
                    `${driverLevelLabel(selectedDriver.level)} · ${selectedDriver.vehicle.type.toUpperCase()}`
                  )
                }
              >
                <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                {t("providers.contact")}
              </Button>
            </>
          ) : null
        }
      >
        {selectedDriver ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <LevelBadge level={selectedDriver.level} label={driverLevelLabel(selectedDriver.level)} />
              <Badge tone={selectedDriver.available ? "success" : "unverified"} dot>
                {selectedDriver.available ? t("marketing.available") : t("marketing.notAvailable")}
              </Badge>
              <Badge tone={selectedDriver.verified ? "info" : "warning"}>
                {selectedDriver.verified ? t("providers.verification") : t("providers.docPending")}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t("providers.rating"), value: `★ ${selectedDriver.rating.toFixed(1)}` },
                { label: t("providers.kmVerified"), value: selectedDriver.km.toLocaleString("es-PE") },
                { label: t("providers.completed"), value: selectedDriver.trips }
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 p-2.5 text-center dark:bg-white/5">
                  <p className="text-sm font-bold text-ink dark:text-white">{item.value}</p>
                  <p className="text-[0.6rem] text-muted dark:text-slate-400">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-line p-3 dark:border-white/10">
              <div className="flex items-center justify-between gap-2 text-[0.68rem] font-semibold text-muted dark:text-slate-400">
                <span>{t("providers.levelProgress")}</span>
                <span>{nextLevel ? t("providers.nextLevel", { name: nextLevel.name, km: nextLevel.km.toLocaleString("es-PE") }) : t("providers.topLevel")}</span>
              </div>
              <div className="mt-2">
                <Progress value={levelProgress} label={t("providers.levelProgress")} />
              </div>
            </div>

            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div>
                <dt className="text-muted dark:text-slate-400">{t("transport.vehicle")}</dt>
                <dd className="font-medium capitalize text-ink dark:text-slate-100">
                  {selectedDriver.vehicle.type} · {selectedDriver.vehicle.plate}
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("providers.capacityKg")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  {selectedDriver.vehicle.capacityKg.toLocaleString("es-PE")} kg
                  {selectedDriver.vehicle.refrigerated ? ` · ${t("providers.refrigerated")}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("providers.base")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selectedDriver.base}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("state.lastUpdate")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{relativeTime(selectedDriver.lastSeen, locale)}</dd>
              </div>
            </dl>

            <div>
              <p className="mb-2 text-xs font-bold text-ink dark:text-white">{t("providers.docs")}</p>
              <ul className="space-y-1.5">
                {selectedDriver.docs.map((doc) => (
                  <li
                    key={doc.name}
                    className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[0.68rem] dark:border-white/10"
                  >
                    <span className="text-ink dark:text-slate-200">{doc.name}</span>
                    <Badge tone={docTone(doc.status)}>
                      {doc.status === "aprobado"
                        ? t("providers.docApproved")
                        : doc.status === "pendiente"
                          ? t("providers.docPending")
                          : t("providers.docRejected")}
                    </Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[0.62rem] text-muted dark:text-slate-400">{t("providers.docsHint")}</p>
            </div>

            <InlineNotice tone="warning">{t("providers.levelHint")}</InlineNotice>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(selectedProvider)}
        onClose={() => setSelection(null)}
        title={selectedProvider?.name ?? ""}
        description={selectedProvider?.specialty}
        size="lg"
        footer={
          selectedProvider ? (
            <Button
              size="sm"
              onClick={() => contact(selectedProvider.name, selectedProvider.specialty)}
            >
              <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
              {t("providers.contact")}
            </Button>
          ) : null
        }
      >
        {selectedProvider ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{t("sector." + selectedProvider.sector)}</Badge>
              <Badge tone={selectedProvider.verified ? "info" : "warning"}>
                {selectedProvider.verified ? t("providers.verifiedOnly") : t("providers.docPending")}
              </Badge>
              {selectedProvider.sponsored ? <Badge tone="premium">{t("providers.sponsored")}</Badge> : null}
              <Badge tone={selectedProvider.available ? "success" : "unverified"} dot>
                {selectedProvider.available ? t("marketing.available") : t("marketing.notAvailable")}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t("providers.rating"), value: `★ ${selectedProvider.rating.toFixed(1)}` },
                { label: t("providers.completed"), value: selectedProvider.servicesCompleted },
                { label: t("providers.experience"), value: t("providers.years", { count: selectedProvider.years }) }
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 p-2.5 text-center dark:bg-white/5">
                  <p className="text-sm font-bold text-ink dark:text-white">{item.value}</p>
                  <p className="text-[0.6rem] text-muted dark:text-slate-400">{item.label}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-bold text-ink dark:text-white">{t("providers.services")}</p>
              <ul className="space-y-1">
                {selectedProvider.services.map((service) => (
                  <li key={service} className="flex items-start gap-2 text-xs text-muted dark:text-slate-300">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    {service}
                  </li>
                ))}
              </ul>
            </div>

            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.location")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selectedProvider.location}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("providers.priceFrom")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  {formatPEN(selectedProvider.priceFrom)} · {selectedProvider.priceUnit}
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("providers.reviews", { count: selectedProvider.reviews })}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  <Star aria-hidden="true" className="mr-1 inline h-3.5 w-3.5 fill-premium text-premium" />
                  {selectedProvider.rating.toFixed(1)} / 5
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("providers.verification")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  {selectedProvider.verified ? t("providers.docApproved") : t("providers.docPending")}
                </dd>
              </div>
            </dl>

            <div className="flex items-start gap-2 rounded-xl border border-line p-3 text-xs dark:border-white/10">
              <CalendarCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-300" />
              <div>
                <p className="font-semibold text-ink dark:text-white">{t("providers.contactHint")}</p>
                <p className="mt-0.5 text-muted dark:text-slate-400">{t("market.contactHint")}</p>
              </div>
            </div>

            <InlineNotice tone="warning">{t("providers.levelHint")}</InlineNotice>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
