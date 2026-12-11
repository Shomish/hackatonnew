"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Camera,
  Car,
  CheckCircle2,
  CloudLightning,
  Construction,
  Crosshair,
  Filter,
  Landmark,
  MapPin,
  Mountain,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  ThumbsUp,
  TriangleAlert,
  Waves,
  X,
  type LucideIcon
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader,
  Progress,
  Select,
  Textarea
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { incidentMapColor, incidentTone, severityTone } from "@/lib/labels";
import { PLACES, ROUTES, placeByName } from "@/lib/geo";
import { formatDateTime, relativeTime } from "@/lib/utils";
import { compressImage } from "@/lib/media";
import { buildWhatsappText, incidentCompleteness, whatsappShareUrl } from "@/lib/incidents";
import { useQueryValue } from "@/lib/use-query";
import type { Incident, IncidentStatus, IncidentType } from "@/lib/types";

const INCIDENT_ICONS: Record<IncidentType, LucideIcon> = {
  derrumbe: Mountain,
  huaico: Waves,
  inundacion: Waves,
  accidente: Car,
  bloqueo: Ban,
  deslizamiento: AlertTriangle,
  restringida: TriangleAlert,
  habilitada: CheckCircle2,
  climatica: CloudLightning,
  otra: Construction
};

const TYPES: IncidentType[] = [
  "derrumbe",
  "huaico",
  "inundacion",
  "accidente",
  "bloqueo",
  "deslizamiento",
  "restringida",
  "habilitada",
  "climatica",
  "otra"
];

const STATUSES: IncidentStatus[] = [
  "pendiente",
  "comunidad",
  "confirmada",
  "validada",
  "resuelta",
  "desactualizada"
];

const initialState = {
  type: "derrumbe" as IncidentType,
  severity: "media" as Incident["severity"],
  route: ROUTES[0].name,
  place: "Cusco",
  description: "",
  lat: placeByName("Cusco").lat,
  lng: placeByName("Cusco").lng,
  compression: "estandar" as Incident["photoCompression"]
};

export default function IncidentsPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();


  const newQuery = useQueryValue("nueva");
  const incidentQuery = useQueryValue("incident");

  const [formOpen, setFormOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | IncidentType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | IncidentStatus>("all");
  const [query, setQuery] = useState("");
  const [gpsState, setGpsState] = useState<"idle" | "loading" | "denied">("idle");
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoKb, setPhotoKb] = useState(0);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState(initialState);
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (newQuery === "1") setFormOpen(true);
  }, [newQuery]);

  useEffect(() => {
    if (incidentQuery) setDetailId(incidentQuery);
  }, [incidentQuery]);

  const canValidate = state.session?.roles.some((role) => role === "entidad" || role === "admin");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.incidents
      .filter((incident) => (typeFilter === "all" ? true : incident.type === typeFilter))
      .filter((incident) => (statusFilter === "all" ? true : incident.status === statusFilter))
      .filter(
        (incident) =>
          !q ||
          incident.title.toLowerCase().includes(q) ||
          incident.route.toLowerCase().includes(q) ||
          incident.place.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [state.incidents, typeFilter, statusFilter, query]);

  const selected = state.incidents.find((incident) => incident.id === detailId) ?? null;
  const selectedCompleteness = selected ? incidentCompleteness(selected) : null;

  const counts = {
    active: state.incidents.filter((i) => !["resuelta", "desactualizada"].includes(i.status)).length,
    pending: state.incidents.filter((i) => i.status === "pendiente").length,
    validated: state.incidents.filter((i) => i.status === "validada").length,
    resolved: state.incidents.filter((i) => i.status === "resuelta").length
  };

  function updatePlace(name: string) {
    const place = placeByName(name);
    setForm((prev) => ({ ...prev, place: name, lat: place.lat, lng: place.lng }));
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      setGpsState("denied");
      return;
    }
    setGpsState("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6))
        }));
        setGpsState("idle");
        toast({ title: t("incidents.gps"), description: t("incidents.useLocation"), tone: "success" });
      },
      () => {
        setGpsState("denied");
        toast({ title: t("incidents.gpsDenied"), tone: "warning" });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  const completeness = useMemo(
    () =>
      incidentCompleteness({
        ...(state.incidents[0] ?? {}),
        ...form,
        lat: form.lat,
        lng: form.lng,
        photoUrl: photoPreview || undefined,
        confirmedComplete: confirmed
      } as Incident),
    [state.incidents, form, photoPreview, confirmed]
  );

  async function processPhoto(file: File, level = form.compression) {
    setPhotoBusy(true);
    try {
      const compressed = await compressImage(file, level);
      setPhotoPreview(compressed.dataUrl);
      setPhotoKb(compressed.sizeKb);
    } catch {
      toast({ title: t("state.error"), description: t("incidents.photoHint"), tone: "error" });
    } finally {
      setPhotoBusy(false);
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!form.description.trim() || form.description.trim().length < 8) {
      next.description = t("state.required");
    }
    if (!form.place) next.place = t("state.required");
    if (!form.route) next.route = t("state.required");
    if (!Number.isFinite(form.lat) || !Number.isFinite(form.lng)) next.coords = t("state.required");
    if (!confirmed) next.confirm = t("incidents.requiredComplete");
    setErrors(next);
    if (Object.keys(next).length) return;

    const incident = actions.addIncident({
      type: form.type,
      description: form.description,
      route: form.route,
      place: form.place,
      lat: form.lat,
      lng: form.lng,
      severity: form.severity,
      photoCompression: form.compression,
      photoUrl: photoPreview || undefined,
      photoSizeKb: photoKb || undefined,
      confirmedComplete: confirmed
    });
    if (!incident) return;
    setFormOpen(false);
    setForm(initialState);
    setPhotoPreview("");
    setPhotoFile(null);
    setPhotoKb(0);
    setConfirmed(false);
    setGpsState("idle");
    toast({
      title: t("state.success"),
      description:
        state.connectivity === "offline" ? t("incidents.offlineSaved") : t("incidents.created"),
      tone: state.connectivity === "offline" ? "warning" : "success"
    });
  }

  function act(status: IncidentStatus, message: string) {
    if (!selected) return;
    actions.setIncidentStatus(selected.id, status);
    toast({ title: t("admin.reviewed"), description: message });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("incidents.title")}
        subtitle={t("incidents.subtitle")}
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            {t("incidents.report")}
          </Button>
        }
      />

      <InlineNotice tone="info" title={t("incidents.validationFlow")}>
        {t("incidents.flowHint")}
      </InlineNotice>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t("dashboard.kpi.alerts"), value: counts.active, tone: "danger" as const },
          { label: t("incidents.status.pendiente"), value: counts.pending, tone: "neutral" as const },
          { label: t("incidents.verified"), value: counts.validated, tone: "brand" as const },
          { label: t("incidents.status.resuelta"), value: counts.resolved, tone: "success" as const }
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[0.68rem] font-medium uppercase tracking-wide text-muted dark:text-slate-400">
              {item.label}
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-2xl font-bold tabular-nums text-ink dark:text-white">{item.value}</p>
              <Badge tone={item.tone} dot>
                {t("state.demoData")}
              </Badge>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("incidents.searchPlaceholder")}
              aria-label={t("action.search")}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Filter aria-hidden="true" className="hidden h-4 w-4 text-muted sm:block" />
            <Select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as "all" | IncidentType)}
              aria-label={t("incidents.filterType")}
              className="w-auto min-w-40"
            >
              <option value="all">{t("incidents.allTypes")}</option>
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {t("incidents.type." + type)}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | IncidentStatus)}
              aria-label={t("incidents.filterStatus")}
              className="w-auto min-w-40"
            >
              <option value="all">{t("incidents.allStatuses")}</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t("incidents.status." + status)}
                </option>
              ))}
            </Select>
            <span className="text-[0.68rem] text-muted dark:text-slate-400">
              {t("common.results", { count: filtered.length })}
            </span>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Filter aria-hidden="true" className="h-5 w-5" />}
          title={t("state.noResults")}
          hint={t("state.emptyHint")}
          action={<Button variant="secondary" size="sm" onClick={() => { setQuery(""); setTypeFilter("all"); setStatusFilter("all"); }}>{t("action.clearFilters")}</Button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((incident) => {
            const Icon = INCIDENT_ICONS[incident.type];
            const completeness = incidentCompleteness(incident);
            return (
              <Card key={incident.id} className="flex flex-col p-4">
                {incident.photoUrl ? (
                  <img
                    src={incident.photoUrl}
                    alt={`${t("incidents.photo")}: ${incident.title}`}
                    loading="lazy"
                    className="mb-3 h-32 w-full rounded-xl object-cover"
                  />
                ) : null}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: incidentMapColor(incident) }}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <div>
                      <Badge tone={incidentTone(incident.status)} dot>
                        {t("incidents.status." + incident.status)}
                      </Badge>
                      <p className="mt-1 text-[0.62rem] text-muted dark:text-slate-400">
                        {relativeTime(incident.createdAt, locale)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge tone={severityTone(incident.severity)}>
                      {t("incidents.severity." + incident.severity)}
                    </Badge>
                    {incident.official ? (
                      <Badge tone="info">
                        <Landmark aria-hidden="true" className="h-3 w-3" />
                        {t("incidents.official")}
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailId(incident.id)}
                  className="mt-3 text-left focus-visible:outline-none"
                >
                  <h3 className="line-clamp-2 text-sm font-semibold text-ink hover:text-brand-700 dark:text-white dark:hover:text-brand-300">
                    {incident.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-[0.68rem] text-muted dark:text-slate-400">
                    <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
                    <span className="truncate">{incident.route} · {incident.place}</span>
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted dark:text-slate-400">
                    {incident.description}
                  </p>
                </button>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 dark:border-white/10">
                  <Badge tone="neutral">{t("incidents.type." + incident.type)}</Badge>
                  <Badge tone={completeness.score === 100 ? "success" : "warning"} dot>
                    {completeness.score === 100 ? t("incidents.complete") : t("incidents.incomplete")} {completeness.score}%
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[0.62rem] text-muted dark:text-slate-400">
                    <ThumbsUp aria-hidden="true" className="h-3 w-3" />
                    {incident.votes}
                  </span>
                  <div className="ml-auto flex gap-1.5">
                    <Button variant="ghost" size="sm" onClick={() => actions.confirmIncident(incident.id)}>
                      {t("incidents.confirm")}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setDetailId(incident.id)}>
                      {t("action.seeDetails")}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={t("incidents.new")}
        description={t("incidents.subtitle")}
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="md" onClick={() => setFormOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button type="submit" form="incident-form" size="md">
              {t("incidents.submit")}
            </Button>
          </>
        }
      >
        <form id="incident-form" onSubmit={submit} className="space-y-4" noValidate>
          <InlineNotice tone="warning">{t("incidents.safety")}</InlineNotice>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("incidents.type")} htmlFor="incident-type" required>
              <Select
                id="incident-type"
                value={form.type}
                onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value as IncidentType }))}
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t("incidents.type." + type)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("incidents.severity")} htmlFor="incident-severity" required>
              <Select
                id="incident-severity"
                value={form.severity}
                onChange={(event) => setForm((prev) => ({ ...prev, severity: event.target.value as Incident["severity"] }))}
              >
                {(["baja", "media", "alta"] as const).map((severity) => (
                  <option key={severity} value={severity}>
                    {t("incidents.severity." + severity)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("incidents.route")} htmlFor="incident-route" required error={errors.route}>
              <Select
                id="incident-route"
                value={form.route}
                onChange={(event) => setForm((prev) => ({ ...prev, route: event.target.value }))}
              >
                {ROUTES.map((route) => (
                  <option key={route.id} value={route.name}>
                    {route.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("incidents.place")} htmlFor="incident-place" required error={errors.place}>
              <Select id="incident-place" value={form.place} onChange={(event) => updatePlace(event.target.value)}>
                {PLACES.map((place) => (
                  <option key={place.name} value={place.name}>
                    {place.name} · {place.province}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field
            label={t("incidents.description")}
            htmlFor="incident-description"
            required
            error={errors.description}
          >
            <Textarea
              id="incident-description"
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              placeholder={t("incidents.description")}
              maxLength={280}
            />
          </Field>

          <div className="rounded-xl border border-line p-3 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink dark:text-slate-200">{t("incidents.gps")}</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={gpsState === "loading"}
                onClick={useMyLocation}
              >
                <Crosshair aria-hidden="true" className="h-3.5 w-3.5" />
                {t("incidents.useLocation")}
              </Button>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <Field label={t("incidents.latitude")} htmlFor="incident-lat">
                <Input
                  id="incident-lat"
                  type="number"
                  step="0.000001"
                  value={form.lat}
                  onChange={(event) => setForm((prev) => ({ ...prev, lat: Number(event.target.value) }))}
                />
              </Field>
              <Field label={t("incidents.longitude")} htmlFor="incident-lng">
                <Input
                  id="incident-lng"
                  type="number"
                  step="0.000001"
                  value={form.lng}
                  onChange={(event) => setForm((prev) => ({ ...prev, lng: Number(event.target.value) }))}
                />
              </Field>
            </div>
            <p className="mt-1.5 text-[0.66rem] text-muted dark:text-slate-400">{t("incidents.coordsHint")}</p>
            {gpsState === "denied" ? (
              <p className="mt-1.5 text-[0.66rem] font-medium text-danger">{t("incidents.gpsDenied")}</p>
            ) : null}
            {errors.coords ? <p className="mt-1.5 text-[0.66rem] font-medium text-danger">{errors.coords}</p> : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("incidents.photo")} htmlFor="incident-photo" hint={t("incidents.photoOptional")}>
              <div className="space-y-2">
                {photoPreview ? (
                  <div className="relative overflow-hidden rounded-xl border border-line dark:border-white/10">
                    <img src={photoPreview} alt={t("incidents.photo")} className="h-36 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoPreview("");
                        setPhotoKb(0);
                        setPhotoFile(null);
                        if (photoRef.current) photoRef.current.value = "";
                      }}
                      aria-label={t("incidents.removePhoto")}
                      className="absolute right-2 top-2 rounded-lg bg-slate-950/70 p-1.5 text-white transition hover:bg-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <X aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <span className="absolute bottom-2 left-2 rounded-md bg-slate-950/70 px-1.5 py-0.5 text-[0.58rem] font-semibold text-white">
                      {t("incidents.compressed", { kb: photoKb })}
                    </span>
                  </div>
                ) : null}
                <input
                  ref={photoRef}
                  id="incident-photo"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setPhotoFile(file);
                    if (file) processPhoto(file, form.compression);
                  }}
                  className="block w-full cursor-pointer rounded-xl border border-dashed border-line bg-slate-50 px-3 py-2 text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:border-white/15 dark:bg-white/5 dark:text-slate-400"
                />
                <p className="flex items-center gap-1 text-[0.65rem] text-muted dark:text-slate-400">
                  <Camera aria-hidden="true" className="h-3 w-3" />
                  {photoBusy ? t("incidents.photoProcessing") : photoPreview ? t("incidents.photoAttached") : t("incidents.uploadPhoto")}
                </p>
              </div>
            </Field>
            <Field label={t("incidents.compression")} htmlFor="incident-compression" hint={t("incidents.photoHint")}>
              <Select
                id="incident-compression"
                value={form.compression}
                onChange={(event) => {
                  const level = event.target.value as Incident["photoCompression"];
                  setForm((prev) => ({ ...prev, compression: level }));
                  if (photoFile) processPhoto(photoFile, level);
                }}
              >
                <option value="alta">{t("incidents.compression.alta")}</option>
                <option value="estandar">{t("incidents.compression.estandar")}</option>
                <option value="original">{t("incidents.compression.original")}</option>
              </Select>
            </Field>
          </div>

          <div className="rounded-xl border border-line p-3 dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink dark:text-slate-200">{t("incidents.completeness")}</p>
              <Badge tone={completeness.score === 100 ? "success" : "warning"} dot>
                {completeness.score}% · {completeness.present}/{completeness.total}
              </Badge>
            </div>
            <div className="mt-2">
              <Progress
                value={completeness.score}
                tone={completeness.score === 100 ? "success" : "warning"}
                label={t("incidents.completeness")}
              />
            </div>
            {completeness.missing.length ? (
              <p className="mt-2 text-[0.66rem] leading-relaxed text-warning-ink dark:text-amber-300">
                {t("incidents.missingData", {
                  items: completeness.missing.map((key) => t(key)).join(", ")
                })}
              </p>
            ) : (
              <p className="mt-2 text-[0.66rem] font-medium text-success">{t("incidents.allComplete")}</p>
            )}
            <label className="mt-3 flex cursor-pointer items-start gap-2 text-[0.68rem] leading-relaxed text-ink dark:text-slate-200">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => {
                  setConfirmed(event.target.checked);
                  setErrors((prev) => ({ ...prev, confirm: "" }));
                }}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-brand-700"
              />
              {t("incidents.confirmComplete")}
            </label>
            {errors.confirm ? (
              <p className="mt-1 text-[0.66rem] font-medium text-danger">{errors.confirm}</p>
            ) : null}
          </div>

          <p className="text-[0.65rem] leading-relaxed text-muted dark:text-slate-400">
            {t("incidents.photoPrivacy")}
          </p>
        </form>
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => setDetailId(null)}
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
                  toast({ title: t("incidents.confirm"), description: t("state.saved") });
                  setDetailId(null);
                }}
              >
                <ThumbsUp aria-hidden="true" className="h-3.5 w-3.5" />
                {t("incidents.confirm")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDetailId(null);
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
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={incidentTone(selected.status)} dot>
                {t("incidents.status." + selected.status)}
              </Badge>
              <Badge tone={severityTone(selected.severity)}>{t("incidents.severity." + selected.severity)}</Badge>
              <Badge tone="neutral">{t("incidents.type." + selected.type)}</Badge>
              {selected.official ? <Badge tone="info">{t("incidents.official")}</Badge> : null}
            </div>

            <p className="text-sm leading-relaxed text-ink dark:text-slate-200">{selected.description}</p>

            {selected.photoUrl ? (
              <img
                src={selected.photoUrl}
                alt={`${t("incidents.photo")}: ${selected.title}`}
                className="h-64 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="map-grid flex h-32 items-center justify-center rounded-xl border border-line dark:border-white/10">
                <div className="text-center">
                  <Camera aria-hidden="true" className="mx-auto h-7 w-7 text-brand-700/60 dark:text-brand-300/70" />
                  <p className="mt-1.5 text-[0.65rem] text-muted dark:text-slate-300">
                    {t("incidents.photo")} · {t("incidents.compression." + selected.photoCompression)}
                  </p>
                </div>
              </div>
            )}

            {selectedCompleteness ? (
              <div className="rounded-xl border border-line p-3 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink dark:text-slate-100">
                    {t("incidents.completeness")}
                  </p>
                  <Badge tone={selectedCompleteness.score === 100 ? "success" : "warning"} dot>
                    {selectedCompleteness.score}% · {t(selectedCompleteness.score === 100 ? "incidents.complete" : "incidents.incomplete")}
                  </Badge>
                </div>
                <div className="mt-2">
                  <Progress
                    value={selectedCompleteness.score}
                    tone={selectedCompleteness.score === 100 ? "success" : "warning"}
                    label={t("incidents.completeness")}
                  />
                </div>
                {selectedCompleteness.missing.length ? (
                  <p className="mt-2 text-[0.66rem] text-warning-ink dark:text-amber-300">
                    {t("incidents.missingData", {
                      items: selectedCompleteness.missing.map((key) => t(key)).join(", ")
                    })}
                  </p>
                ) : (
                  <p className="mt-2 text-[0.66rem] font-medium text-success">{t("incidents.allComplete")}</p>
                )}
              </div>
            ) : null}

            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div>
                <dt className="text-muted dark:text-slate-400">{t("incidents.reporter")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selected.reporter}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("incidents.gps")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  {selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("incidents.votes")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selected.votes}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("state.lastUpdate")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{formatDateTime(selected.updatedAt, locale)}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  window.open(
                    whatsappShareUrl(buildWhatsappText(selected), state.settings.alertWhatsapp || undefined),
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
              >
                <Share2 aria-hidden="true" className="h-3.5 w-3.5" />
                {t("incidents.shareWhatsapp")}
              </Button>
            </div>

            <InlineNotice tone="warning">{t("incidents.safety")}</InlineNotice>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        title={t("incidents.dispute")}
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
        <Field label={t("incidents.description")} htmlFor="incident-dispute" hint={t("state.required")}>
          <Textarea
            id="incident-dispute"
            value={disputeReason}
            onChange={(event) => setDisputeReason(event.target.value)}
            placeholder={t("incidents.description")}
          />
        </Field>
      </Modal>
    </div>
  );
}

