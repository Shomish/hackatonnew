"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CloudRain,
  Layers,
  MapPin,
  RefreshCw,
  Satellite,
  ShieldCheck,
  ThumbsUp,
  Truck,
  Waypoints,
  Mountain,
  Route as RouteIcon,
  TriangleAlert
} from "lucide-react";
import { RouteMap, DEFAULT_LAYERS, type MapLayer } from "@/components/app/route-map";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader,
  Select,
  Switch,
  Textarea
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useAccessibility } from "@/lib/accessibility";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { incidentTone, severityTone } from "@/lib/labels";
import { formatDateTime, relativeTime } from "@/lib/utils";
import { PLACES, placeByName } from "@/lib/geo";
import type { Incident, WeatherAlert } from "@/lib/types";

const LAYER_ICONS: Record<MapLayer, typeof Layers> = {
  roads: Waypoints,
  satellite: Satellite,
  rain: CloudRain,
  relief: Mountain,
  slope: TriangleAlert,
  landslide: AlertTriangle,
  incidents: MapPin,
  weather: CloudRain,
  drivers: Truck,
  alternatives: RouteIcon
};

const LAYER_LABEL_KEYS: Record<MapLayer, string> = {
  roads: "map.layer.roads",
  satellite: "map.layer.satellite",
  rain: "map.layer.rain",
  relief: "map.layer.relief",
  slope: "map.layer.slope",
  landslide: "map.layer.landslide",
  incidents: "map.layer.incidents",
  weather: "map.layer.weather",
  drivers: "map.layer.drivers",
  alternatives: "map.layer.alternatives"
};

const SOURCES = [
  { name: "NASA GPM", use: "map.src.precip", updated: "map.updated.gpm" },
  { name: "Sentinel-1", use: "map.src.radar", updated: "map.updated.s1" },
  { name: "Sentinel-2", use: "map.src.multispectral", updated: "map.updated.s2" },
  { name: "NASA SRTM", use: "map.src.relief", updated: "map.updated.srtm" },
  { name: "SENAMHI", use: "map.src.weather", updated: "map.updated.senamhi" },
  { name: "OpenStreetMap", use: "map.src.base", updated: "map.updated.osm" },
  { name: "GPS / GNSS", use: "map.src.gps", updated: "map.updated.gps" },
  { name: "Esri World Imagery", use: "map.src.satellite", updated: "map.updated.reference" }
];

export default function MapPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const { playAlert } = useAccessibility();

  const [layers, setLayers] = useState<Record<MapLayer, boolean>>({
    ...DEFAULT_LAYERS,
    satellite: true
  });
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [lastUpdate, setLastUpdate] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertError, setAlertError] = useState("");
  const [alertForm, setAlertForm] = useState({
    title: "",
    place: PLACES[0].name,
    level: "amarillo" as WeatherAlert["level"]
  });

  const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL;

  useEffect(() => {
    const timer = window.setTimeout(() => setLastUpdate(new Date()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const visibleIncidents = useMemo(
    () =>
      state.incidents.filter((incident) =>
        onlyVerified
          ? ["confirmada", "validada", "resuelta"].includes(incident.status)
          : true
      ),
    [state.incidents, onlyVerified]
  );

  const recent = useMemo(
    () =>
      [...visibleIncidents].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [visibleIncidents]
  );

  const canValidate = state.session?.roles.some((role) => role === "entidad" || role === "admin");

  function toggleLayer(layer: MapLayer) {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  }

  function handleRefresh() {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      setLastUpdate(new Date());
      toast({ title: t("state.success"), description: t("map.dataPolicy"), tone: "info" });
    }, 600);
  }

  function act(status: Parameters<typeof actions.setIncidentStatus>[1], message: string) {
    if (!selected) return;
    actions.setIncidentStatus(selected.id, status);
    setSelected(null);
    toast({ title: t("admin.reviewed"), description: message });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("map.title")}
        subtitle={t("map.subtitle")}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-line px-2.5 py-1.5 text-[0.65rem] text-muted dark:border-white/10 dark:text-slate-400">
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              {t("state.lastUpdate")}: {lastUpdate.toLocaleTimeString(locale === "en" ? "en-PE" : "es-PE", { hour: "2-digit", minute: "2-digit", timeZone: "America/Lima" })}
            </span>
            <Button size="sm" variant="secondary" loading={refreshing} onClick={handleRefresh}>
              {t("action.sync")}
            </Button>
            {canValidate ? (
              <Button
                size="sm"
                onClick={() => {
                  setAlertError("");
                  setAlertOpen(true);
                }}
              >
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                {t("map.newAlert")}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
        <div className="order-2 space-y-4 xl:order-1">
          <Card>
            <CardHeader title={t("map.layers")} hint={t("state.demoData")} />
            <div className="mt-2 space-y-0.5 p-2">
              {(Object.keys(layers) as MapLayer[]).map((layer) => {
                const Icon = LAYER_ICONS[layer];
                return (
                  <label
                    key={layer}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-ink transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <input
                      type="checkbox"
                      checked={layers[layer]}
                      onChange={() => toggleLayer(layer)}
                      className="h-4 w-4 rounded border-line accent-brand-700"
                    />
                    <Icon aria-hidden="true" className="h-4 w-4 text-muted dark:text-slate-400" />
                    <span className="flex-1">{t(LAYER_LABEL_KEYS[layer])}</span>
                  </label>
                );
              })}
            </div>
            <div className="border-t border-line p-3 dark:border-white/10">
              <Switch
                checked={onlyVerified}
                onChange={setOnlyVerified}
                label={t("map.onlyVerified")}
                description={t("incidents.verified")}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title={t("map.legend")} />
            <ul className="space-y-2.5 p-4 pt-2 text-xs text-muted dark:text-slate-400">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8]" /> {t("map.legend.estimated")}
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308]" /> {t("map.legend.reported")}
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> {t("map.legend.verified")}
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> {t("map.legend.official")}
              </li>
            </ul>
            <div className="border-t border-line p-3 dark:border-white/10">
              <InlineNotice tone="info">{t("map.dataPolicy")}</InlineNotice>
            </div>
          </Card>
        </div>

        <div className="order-1 space-y-4 xl:order-2">
          <InlineNotice tone={styleUrl ? "success" : "info"} title="MapLibre">
            {styleUrl ? t("map.maplibreReady") : t("map.satelliteReference")}
          </InlineNotice>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 dark:border-white/10">
              <div>
                <h2 className="text-sm font-semibold text-ink dark:text-white">{t("dashboard.mapTitle")}</h2>
                <p className="text-[0.68rem] text-muted dark:text-slate-400">{t("dashboard.mapSubtitle")}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="danger" dot>
                  {visibleIncidents.filter((i) => i.status === "validada").length} {t("incidents.verified")}
                </Badge>
                <Badge tone="warning" dot>
                  {visibleIncidents.filter((i) => i.status === "pendiente").length} {t("incidents.status.pendiente")}
                </Badge>
                <Badge tone="info" dot>
                  {state.weather.length} {t("map.layer.weather")}
                </Badge>
              </div>
            </div>
            <div className="p-3">
              <RouteMap
                live
                incidents={visibleIncidents}
                weather={state.weather}
                drivers={state.drivers}
                layers={layers}
                height="h-[420px] lg:h-[540px]"
                onIncidentClick={(incident) => setSelected(incident)}
                selectedIncidentId={selected?.id}
              />
            </div>
          </Card>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink dark:text-white">{t("map.recent")}</h2>
              <span className="text-[0.65rem] text-muted dark:text-slate-400">
                {t("common.results", { count: visibleIncidents.length })}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {recent.slice(0, 6).map((incident) => (
                <button
                  key={incident.id}
                  type="button"
                  onClick={() => setSelected(incident)}
                  className="rounded-2xl border border-line bg-white p-3.5 text-left shadow-soft transition hover:border-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-white/10 dark:bg-navy-850 dark:hover:border-brand-500/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Badge tone={incidentTone(incident.status)} dot>
                      {t("incidents.status." + incident.status)}
                    </Badge>
                    <span className="text-[0.6rem] text-muted dark:text-slate-400">
                      {relativeTime(incident.createdAt, locale)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs font-semibold text-ink dark:text-white">
                    {incident.title}
                  </p>
                  <p className="mt-1 flex items-center gap-1 truncate text-[0.65rem] text-muted dark:text-slate-400">
                    <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
                    {incident.place}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Badge tone={severityTone(incident.severity)}>
                      {t("incidents.severity." + incident.severity)}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-[0.6rem] text-muted dark:text-slate-400">
                      <ThumbsUp aria-hidden="true" className="h-3 w-3" />
                      {incident.votes}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t("map.sources")} hint={t("map.dataPolicy")} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead className="border-y border-line bg-slate-50/70 text-[0.62rem] uppercase tracking-wide text-muted dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-2 font-semibold">{t("map.source")}</th>
                  <th scope="col" className="px-4 py-2 font-semibold">{t("map.use")}</th>
                  <th scope="col" className="px-4 py-2 font-semibold">{t("map.updated")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line dark:divide-white/10">
                {SOURCES.map((source) => (
                  <tr key={source.name}>
                    <td className="px-4 py-2.5 font-semibold text-ink dark:text-slate-100">{source.name}</td>
                    <td className="px-4 py-2.5 text-muted dark:text-slate-400">{t(source.use)}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-muted dark:text-slate-400">
                        {t(source.updated)}
                        <Badge tone="info">{t("common.demo")}</Badge>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title={t("map.layer.weather")} hint={`${t("common.demo")} · SENAMHI / NASA GPM`} />
          <ul className="divide-y divide-line px-4 dark:divide-white/10">
            {state.weather.map((alert) => (
              <li key={alert.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink dark:text-white">{alert.title}</p>
                    <p className="mt-0.5 text-[0.65rem] text-muted dark:text-slate-400">
                      {alert.area} · {alert.source}
                    </p>
                    <p className="mt-1 text-[0.6rem] text-muted dark:text-slate-500">
                      {t("map.updated")}: {formatDateTime(alert.updatedAt, locale)} · {t("map.validUntil")}: {formatDateTime(alert.validUntil, locale)}
                    </p>
                  </div>
                  <Badge tone={alert.level === "rojo" ? "danger" : alert.level === "naranja" ? "warning" : "neutral"}>
                    {t("map.level." + alert.level)}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-line p-3 dark:border-white/10">
            <InlineNotice tone="info">{t("map.satelliteHint")}</InlineNotice>
          </div>
        </Card>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? ""}
        description={selected ? `${selected.route} · ${selected.place}` : undefined}
        size="lg"
        footer={
          selected ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  actions.confirmIncident(selected.id);
                  toast({ title: t("incidents.confirm"), description: t("state.saved"), tone: "success" });
                  setSelected(null);
                }}
              >
                <ThumbsUp aria-hidden="true" className="h-3.5 w-3.5" />
                {t("incidents.confirm")}
              </Button>
              <Button
                variant="soft"
                size="sm"
                onClick={() => {
                  setSelected(null);
                  setDisputeReason("");
                  setDisputeOpen(true);
                }}
              >
                {t("incidents.dispute")}
              </Button>
              {canValidate ? (
                <>
                  <Button size="sm" onClick={() => act("validada", t("incidents.status.validada"))}>
                    <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    {t("admin.validate")}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => act("resuelta", t("incidents.status.resuelta"))}>
                    {t("action.resolve")}
                  </Button>
                </>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="map-grid flex h-36 items-center justify-center rounded-xl border border-line text-center dark:border-white/10">
              <div>
                <Satellite aria-hidden="true" className="mx-auto h-8 w-8 text-brand-700/60 dark:text-brand-300/70" />
                <p className="mt-2 text-[0.65rem] font-medium text-muted dark:text-slate-300">
                  {t("incidents.photo")} · {t("incidents.photoHint")}
                </p>
                <p className="text-[0.6rem] text-muted dark:text-slate-400">
                  {t("incidents.compression." + selected.photoCompression)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={incidentTone(selected.status)} dot>
                {t("incidents.status." + selected.status)}
              </Badge>
              <Badge tone={severityTone(selected.severity)}>
                {t("incidents.severity." + selected.severity)}
              </Badge>
              <Badge tone="neutral">{t("incidents.type." + selected.type)}</Badge>
              {selected.official ? <Badge tone="info">{t("incidents.official")}</Badge> : null}
            </div>

            <p className="text-sm leading-relaxed text-ink dark:text-slate-200">{selected.description}</p>

            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-muted dark:text-slate-400">{t("incidents.reporter")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selected.reporter}</dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-muted dark:text-slate-400">{t("incidents.gps")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-muted dark:text-slate-400">{t("incidents.votes")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selected.votes}</dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="text-muted dark:text-slate-400">{t("state.lastUpdate")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{formatDateTime(selected.updatedAt, locale)}</dd>
              </div>
            </dl>

            <InlineNotice tone="warning">{t("incidents.safety")}</InlineNotice>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={alertOpen}
        onClose={() => setAlertOpen(false)}
        title={t("map.newAlert")}
        description={t("map.alertSimulated")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setAlertOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (alertForm.title.trim().length < 5) {
                  setAlertError(t("state.required"));
                  return;
                }
                const place = placeByName(alertForm.place);
                actions.addWeatherAlert({
                  title: alertForm.title.trim(),
                  area: place.name,
                  level: alertForm.level,
                  lat: place.lat,
                  lng: place.lng
                });
                setAlertOpen(false);
                setAlertForm({ title: "", place: PLACES[0].name, level: "amarillo" });
                playAlert(alertForm.level === "rojo" ? "high" : "low");
                toast({ title: t("map.alertPublished"), description: t("map.alertSimulated"), tone: "warning" });
              }}
            >
              {t("action.publish")}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label={t("map.alertTitle")} htmlFor="alert-title" required error={alertError}>
            <Input
              id="alert-title"
              value={alertForm.title}
              onChange={(event) => {
                setAlertForm((prev) => ({ ...prev, title: event.target.value }));
                setAlertError("");
              }}
            />
          </Field>
          <Field label={t("map.alertArea")} htmlFor="alert-place">
            <Select
              id="alert-place"
              value={alertForm.place}
              onChange={(event) => setAlertForm((prev) => ({ ...prev, place: event.target.value }))}
            >
              {PLACES.map((place) => (
                <option key={place.name} value={place.name}>{place.name}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("map.alertLevel")} htmlFor="alert-level">
            <Select
              id="alert-level"
              value={alertForm.level}
              onChange={(event) =>
                setAlertForm((prev) => ({ ...prev, level: event.target.value as WeatherAlert["level"] }))
              }
            >
              <option value="amarillo">{t("map.level.amarillo")}</option>
              <option value="naranja">{t("map.level.naranja")}</option>
              <option value="rojo">{t("map.level.rojo")}</option>
            </Select>
          </Field>
          <InlineNotice tone="warning">{t("map.alertSimulated")}</InlineNotice>
        </div>
      </Modal>

      <Modal
        open={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        title={t("incidents.dispute")}
        description={t("incidents.photoPrivacy")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDisputeOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (disputeReason.trim().length < 8) return;
                actions.addDispute({
                  kind: "informacion_falsa",
                  target: selected?.title ?? "Incidencia",
                  reason: disputeReason
                });
                setDisputeOpen(false);
                setDisputeReason("");
                toast({ title: t("incidents.dispute"), description: t("state.saved"), tone: "warning" });
              }}
            >
              {t("action.send")}
            </Button>
          </>
        }
      >
        <Field label={t("incidents.description")} htmlFor="dispute-reason" hint={t("state.required")}>
          <Textarea
            id="dispute-reason"
            value={disputeReason}
            onChange={(event) => setDisputeReason(event.target.value)}
            placeholder={t("incidents.description")}
          />
        </Field>
      </Modal>
    </div>
  );
}
