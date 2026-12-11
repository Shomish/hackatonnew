"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarClock,
  CheckCircle2,
  MapPin,
  Recycle,
  Route as RouteIcon,
  Search,
  Share2,
  Star,
  Truck,
  Weight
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
  Switch,
  Tabs,
  Textarea
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { getImpactStats } from "@/lib/impact";
import { transportTone } from "@/lib/labels";
import { PLACES, findRouteDistance } from "@/lib/geo";
import { formatDateTime, formatNumber, formatPEN, relativeTime } from "@/lib/utils";
import { useQueryValue } from "@/lib/use-query";
import type { TransportRequest, TransportStatus } from "@/lib/types";

const CARGO_OPTIONS = ["carga", "refrigerada", "pasajeros", "turismo", "mudanza", "inversa"] as const;
const STATUSES: TransportStatus[] = [
  "abierta",
  "con_ofertas",
  "asignada",
  "en_curso",
  "entregada",
  "cancelada"
];

function tomorrowInput() {
  const date = new Date(Date.now() + 86400000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T09:00`;
}

const emptyForm = {
  origin: "Cusco",
  destination: "Urubamba",
  datetime: "",
  cargo: "Carga general",
  weightKg: 500,
  volumeM3: 2,
  passengers: 0,
  price: 350,
  description: "",
  shared: false
};

function OfferForm({
  request,
  onDone
}: {
  request: TransportRequest;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const { actions } = useStore();
  const { toast } = useToast();
  const [price, setPrice] = useState(request.price);
  const [eta, setEta] = useState(60);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      className="rounded-xl border border-brand-200 bg-brand-50/60 p-3 dark:border-brand-500/30 dark:bg-brand-500/10"
      onSubmit={(event) => {
        event.preventDefault();
        if (!Number.isFinite(price) || price <= 0) {
          setError(t("transport.invalidPrice"));
          return;
        }
        actions.makeOffer(request.id, price, eta, note);
        toast({ title: t("transport.makeOffer"), description: t("transport.offerSent"), tone: "success" });
        onDone();
      }}
    >
      <p className="text-xs font-bold text-brand-950 dark:text-white">
        {t("transport.offerFormTitle", { code: request.code })}
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Field label={t("transport.offerPrice")} htmlFor={`offer-price-${request.id}`} error={error}>
          <Input
            id={`offer-price-${request.id}`}
            type="number"
            min={1}
            value={price}
            onChange={(event) => {
              setPrice(Number(event.target.value));
              setError("");
            }}
            required
          />
        </Field>
        <Field label={t("transport.offerEta")} htmlFor={`offer-eta-${request.id}`}>
          <Input
            id={`offer-eta-${request.id}`}
            type="number"
            min={5}
            value={eta}
            onChange={(event) => setEta(Number(event.target.value))}
          />
        </Field>
      </div>
      <Field label={t("transport.offerNote")} htmlFor={`offer-note-${request.id}`} className="mt-2">
        <Input
          id={`offer-note-${request.id}`}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t("transport.offerNote")}
        />
      </Field>
      <Button type="submit" size="sm" className="mt-2">
        {t("action.send")}
      </Button>
    </form>
  );
}

export default function TransportPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const newQuery = useQueryValue("nueva");

  const session = state.session;
  const impact = getImpactStats(state);
  const isDriver = Boolean(session?.roles.includes("transportista"));
  const myDriver = state.drivers.find((driver) => driver.name === session?.name);

  const [tab, setTab] = useState<"available" | "mine" | "shared">("available");
  const [statusFilter, setStatusFilter] = useState<"all" | TransportStatus>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [rating, setRating] = useState(0);
  const [evidence, setEvidence] = useState("");

  useEffect(() => {
    if (newQuery === "1") openNewRequest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newQuery]);

  useEffect(() => {
    if (session && !isDriver) setTab("mine");
  }, [session, isDriver]);

  const selected = state.transportRequests.find((request) => request.id === selectedId) ?? null;
  const isOwner =
    selected && session
      ? selected.company === session.company || selected.requester === session.name
      : false;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.transportRequests
      .filter((request) => {
        if (tab === "available") {
          if (isDriver) return ["abierta", "con_ofertas"].includes(request.status);
          return ["abierta", "con_ofertas", "asignada", "en_curso"].includes(request.status);
        }
        if (tab === "mine") {
          return request.company === session?.company || request.requester === session?.name;
        }
        return request.shared && ["abierta", "con_ofertas"].includes(request.status);
      })
      .filter((request) => (statusFilter === "all" ? true : request.status === statusFilter))
      .filter(
        (request) =>
          !q ||
          request.code.toLowerCase().includes(q) ||
          request.origin.toLowerCase().includes(q) ||
          request.destination.toLowerCase().includes(q) ||
          request.cargo.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [state.transportRequests, tab, statusFilter, query, session, isDriver]);

  function openNewRequest() {
    setForm({ ...emptyForm, datetime: tomorrowInput() });
    setErrors({});
    setFormOpen(true);
  }

  function openShared(request: TransportRequest) {
    setForm({
      ...emptyForm,
      origin: request.origin,
      destination: request.destination,
      datetime: tomorrowInput(),
      cargo: request.cargo,
      weightKg: Math.round(request.weightKg / 2),
      volumeM3: Math.max(0.5, Math.round((request.volumeM3 / 2) * 10) / 10),
      price: Math.round(request.price * 0.6),
      description: t("transport.sharedJoinHint"),
      shared: true
    });
    setErrors({});
    setFormOpen(true);
  }

  function submitRequest(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.origin === form.destination) next.route = t("transport.originDestSame");
    if (!form.datetime) next.datetime = t("transport.requiredFields");
    if (!form.cargo.trim()) next.cargo = t("transport.requiredFields");
    if (!Number.isFinite(form.price) || form.price <= 0) next.price = t("transport.invalidPrice");
    if (!Number.isFinite(form.weightKg) || form.weightKg <= 0) next.weight = t("transport.requiredFields");
    setErrors(next);
    if (Object.keys(next).length) return;

    const created = actions.addTransportRequest({
      origin: form.origin,
      destination: form.destination,
      datetime: new Date(form.datetime).toISOString(),
      cargo: form.cargo,
      weightKg: form.weightKg,
      volumeM3: form.volumeM3,
      passengers: form.passengers,
      price: form.price,
      description: form.description,
      shared: form.shared
    });
    if (!created) return;
    setFormOpen(false);
    setTab("mine");
    setSelectedId(created.id);
    toast({ title: t("state.success"), description: t("transport.created") });
  }

  function ratingSubmit() {
    if (!rating) return;
    toast({ title: t("transport.ratingSent"), description: `${rating}/5`, tone: "success" });
    setRating(0);
    setSelectedId(null);
  }

  const progressIndex = selected
    ? selected.status === "entregada"
      ? 4
      : selected.status === "en_curso"
        ? 3
        : ["asignada"].includes(selected.status)
          ? 2
          : 1
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("transport.title")}
        subtitle={t("transport.subtitle")}
        actions={
          <Button onClick={openNewRequest}>
            <Truck aria-hidden="true" className="h-4 w-4" />
            {t("transport.newRequest")}
          </Button>
        }
      />

      {isDriver && myDriver ? (
        <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
              <Truck aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink dark:text-white">
                {myDriver.vehicle.type.toUpperCase()} · {myDriver.vehicle.plate}
              </p>
              <p className="text-[0.68rem] text-muted dark:text-slate-400">
                {t("transport.level")} N{myDriver.level} · {myDriver.km.toLocaleString("es-PE")} {t("common.km")} · ★ {myDriver.rating.toFixed(1)} · {myDriver.vehicle.capacityKg.toLocaleString("es-PE")} kg
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={myDriver.available}
              onChange={() => actions.toggleDriverAvailability(myDriver.id)}
              label={myDriver.available ? t("transport.availabilityOn") : t("transport.availabilityOff")}
            />
          </div>
        </Card>
      ) : null}

      <InlineNotice tone="info">{t("transport.pendingIntegration")}</InlineNotice>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            {
              value: "available",
              label: t("transport.available"),
              count: state.transportRequests.filter((request) =>
                isDriver ? ["abierta", "con_ofertas"].includes(request.status) : true
              ).length
            },
            {
              value: "mine",
              label: t("transport.myRequests"),
              count: state.transportRequests.filter(
                (request) => request.company === session?.company || request.requester === session?.name
              ).length
            },
            {
              value: "shared",
              label: t("transport.shared.title"),
              count: state.transportRequests.filter((request) => request.shared).length
            }
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("action.search")}
              aria-label={t("action.search")}
              className="w-full pl-9 sm:w-56"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "all" | TransportStatus)}
            aria-label={t("transport.filterStatus")}
            className="w-auto min-w-36"
          >
            <option value="all">{t("transport.allStatuses")}</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {t("transport.status." + status)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {tab === "shared" ? (
        <Card className="border-cyan-200 bg-cyan-50/50 p-4 dark:border-cyan-400/20 dark:bg-cyan-400/5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
                  <Recycle aria-hidden="true" className="h-5 w-5" />
                </span>
                <h2 className="text-sm font-bold text-ink dark:text-white">{t("transport.reverse.title")}</h2>
                <Badge tone="success">{t("transport.reverse.badge")}</Badge>
                <Badge tone="info">{t("circular.shared")}</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted dark:text-slate-300">
                {t("transport.reverse.hint")}
              </p>
              <p className="mt-1 text-[0.65rem] text-muted dark:text-slate-400">{t("transport.sharedHint")}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:min-w-[300px]">
              <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-white/10">
                <p className="text-lg font-bold tabular-nums text-ink dark:text-white">{formatNumber(impact.services)}</p>
                <p className="text-[0.58rem] text-muted dark:text-slate-400">{t("impact.services")}</p>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-white/10">
                <p className="text-lg font-bold tabular-nums text-ink dark:text-white">{formatNumber(impact.kgRecovered)}</p>
                <p className="text-[0.58rem] text-muted dark:text-slate-400">{t("impact.kg")}</p>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-white/10">
                <p className="text-lg font-bold tabular-nums text-ink dark:text-white">{formatNumber(impact.circularRoutes)}</p>
                <p className="text-[0.58rem] text-muted dark:text-slate-400">{t("impact.circularRoutes")}</p>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<RouteIcon aria-hidden="true" className="h-5 w-5" />}
          title={tab === "mine" ? t("transport.noRequestsMine") : tab === "shared" ? t("transport.noShared") : t("transport.noRequests")}
          hint={t("state.emptyHint")}
          action={
            <Button variant="secondary" size="sm" onClick={openNewRequest}>
              {t("transport.newRequest")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {filtered.map((request) => {
            const hasMyOffer = request.offers.some((offer) => offer.driverName === session?.name);
            return (
              <Card key={request.id} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={transportTone(request.status)} dot>
                      {t("transport.status." + request.status)}
                    </Badge>
                    <span className="text-[0.62rem] font-semibold text-muted dark:text-slate-400">{request.code}</span>
                    {request.shared ? (
                      <Badge tone="info">
                        <Share2 aria-hidden="true" className="h-3 w-3" />
                        {t("transport.shared.title")}
                      </Badge>
                    ) : null}
                  </div>
                  <span className="text-[0.62rem] text-muted dark:text-slate-400">
                    {relativeTime(request.createdAt, locale)}
                  </span>
                </div>

                <div className="mt-3 flex items-start gap-2.5">
                  <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                    <RouteIcon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink dark:text-white">
                      {request.origin} <span aria-hidden="true" className="text-muted">→</span> {request.destination}
                    </p>
                    <p className="mt-0.5 text-[0.66rem] text-muted dark:text-slate-400">
                      {request.cargo} · {request.weightKg.toLocaleString("es-PE")} kg · {request.volumeM3} m³ · {request.distanceKm} km
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-[0.62rem] uppercase tracking-wide text-muted dark:text-slate-400">
                      {t("transport.price")}
                    </p>
                    <p className="text-lg font-bold tabular-nums text-ink dark:text-white">{formatPEN(request.price)}</p>
                  </div>
                  <div className="text-right text-[0.66rem] text-muted dark:text-slate-400">
                    <p className="inline-flex items-center gap-1">
                      <CalendarClock aria-hidden="true" className="h-3 w-3" />
                      {formatDateTime(request.datetime, locale)}
                    </p>
                    <p className="mt-0.5">
                      {request.offers.length > 0
                        ? t("transport.offersCount", { count: request.offers.length })
                        : t("transport.noOffers")}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 dark:border-white/10">
                  <Button variant="secondary" size="sm" onClick={() => setSelectedId(request.id)}>
                    {t("action.seeDetails")}
                  </Button>
                  {isDriver && request.status !== "entregada" && request.status !== "cancelada" ? (
                    <Button size="sm" onClick={() => setSelectedId(request.id)}>
                      {hasMyOffer ? t("transport.offerSentShort") : t("transport.makeOffer")}
                    </Button>
                  ) : null}
                  {request.shared && !isOwner ? (
                    <Button variant="soft" size="sm" onClick={() => openShared(request)}>
                      <Share2 aria-hidden="true" className="h-3.5 w-3.5" />
                      {t("transport.shared.join")}
                    </Button>
                  ) : null}
                  <span className="ml-auto text-[0.62rem] text-muted dark:text-slate-400">{request.company}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={t("transport.newTitle")}
        description={t("transport.subtitle")}
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="md" onClick={() => setFormOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button type="submit" form="transport-form" size="md">
              {t("action.publish")}
            </Button>
          </>
        }
      >
        <form id="transport-form" onSubmit={submitRequest} className="space-y-4" noValidate>
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted dark:text-slate-400">
              {t("transport.basicData")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("transport.origin")} htmlFor="transport-origin" required>
                <Select
                  id="transport-origin"
                  value={form.origin}
                  onChange={(event) => setForm((prev) => ({ ...prev, origin: event.target.value }))}
                >
                  {PLACES.map((place) => (
                    <option key={place.name} value={place.name}>{place.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label={t("transport.destination")} htmlFor="transport-destination" required error={errors.route}>
                <Select
                  id="transport-destination"
                  value={form.destination}
                  onChange={(event) => setForm((prev) => ({ ...prev, destination: event.target.value }))}
                >
                  {PLACES.map((place) => (
                    <option key={place.name} value={place.name}>{place.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label={t("transport.datetime")} htmlFor="transport-datetime" required error={errors.datetime}>
                <Input
                  id="transport-datetime"
                  type="datetime-local"
                  value={form.datetime}
                  onChange={(event) => setForm((prev) => ({ ...prev, datetime: event.target.value }))}
                  required
                />
              </Field>
              <Field label={t("transport.type")} htmlFor="transport-type">
                <Select
                  id="transport-type"
                  value={form.cargo}
                  onChange={(event) => setForm((prev) => ({ ...prev, cargo: event.target.value }))}
                >
                  {CARGO_OPTIONS.map((option) => (
                    <option key={option} value={t("transport.type." + option)}>
                      {t("transport.type." + option)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-[0.65rem] text-muted dark:bg-white/5 dark:text-slate-400">
              <MapPin aria-hidden="true" className="h-3 w-3" />
              {t("transport.distance")}: {findRouteDistance(form.origin, form.destination)} km
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted dark:text-slate-400">
              {t("transport.cargoData")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label={t("transport.weight")} htmlFor="transport-weight" required error={errors.weight}>
                <div className="relative">
                  <Weight aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="transport-weight"
                    type="number"
                    min={1}
                    className="pl-9"
                    value={form.weightKg}
                    onChange={(event) => setForm((prev) => ({ ...prev, weightKg: Number(event.target.value) }))}
                  />
                </div>
              </Field>
              <Field label={t("transport.volume")} htmlFor="transport-volume">
                <Input
                  id="transport-volume"
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={form.volumeM3}
                  onChange={(event) => setForm((prev) => ({ ...prev, volumeM3: Number(event.target.value) }))}
                />
              </Field>
              <Field label={t("transport.passengers")} htmlFor="transport-passengers">
                <Input
                  id="transport-passengers"
                  type="number"
                  min={0}
                  value={form.passengers}
                  onChange={(event) => setForm((prev) => ({ ...prev, passengers: Number(event.target.value) }))}
                />
              </Field>
            </div>
          </div>

          <Field label={t("transport.price")} htmlFor="transport-price" required error={errors.price}>
            <Input
              id="transport-price"
              type="number"
              min={1}
              value={form.price}
              onChange={(event) => setForm((prev) => ({ ...prev, price: Number(event.target.value) }))}
            />
          </Field>

          <Field label={t("transport.description")} htmlFor="transport-description">
            <Textarea
              id="transport-description"
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              placeholder={t("transport.description")}
            />
          </Field>

          <div className="rounded-xl border border-line p-3 dark:border-white/10">
            <Switch
              checked={form.shared}
              onChange={(checked) => setForm((prev) => ({ ...prev, shared: checked }))}
              label={t("transport.shared")}
              description={t("transport.sharedHint")}
            />
          </div>

          <p className="text-[0.65rem] text-muted dark:text-slate-400">{t("market.budgetHint")}</p>
        </form>
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => {
          setSelectedId(null);
          setRating(0);
          setEvidence("");
        }}
        title={selected ? `${selected.code} · ${selected.origin} → ${selected.destination}` : ""}
        description={selected ? `${selected.company} · ${selected.cargo}` : undefined}
        size="lg"
        footer={
          selected ? (
            <>
              {selected.status === "asignada" ? (
                <Button
                  size="sm"
                  onClick={() => {
                    actions.advanceTrip(selected.id, "start");
                    toast({ title: t("transport.startTrip"), description: t("state.saved") });
                  }}
                >
                  <Truck aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("transport.startTrip")}
                </Button>
              ) : null}
              {selected.status === "en_curso" ? (
                <Button
                  size="sm"
                  onClick={() => {
                    actions.advanceTrip(selected.id, "deliver");
                    toast({ title: t("transport.deliver"), description: t("state.saved") });
                    setSelectedId(null);
                  }}
                >
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("transport.deliver")}
                </Button>
              ) : null}
              {selected.status === "entregada" ? (
                <Button size="sm" onClick={ratingSubmit} disabled={!rating}>
                  <Star aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("transport.submitRating")}
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={transportTone(selected.status)} dot>
                {t("transport.status." + selected.status)}
              </Badge>
              {selected.shared ? <Badge tone="info">{t("transport.shared.title")}</Badge> : null}
              <Badge tone="neutral">{selected.distanceKm} km</Badge>
              <Badge tone="brand">{formatPEN(selected.price)}</Badge>
            </div>

            <div className="rounded-xl border border-line p-3 dark:border-white/10">
              <div className="flex items-center justify-between gap-2 text-[0.66rem] font-semibold text-muted dark:text-slate-400">
                <span>{t("transport.progress")}</span>
                <span>{progressIndex} / 4</span>
              </div>
              <div className="mt-2">
                <Progress value={(progressIndex / 4) * 100} label={t("transport.progress")} />
              </div>
              <ol className="mt-3 grid grid-cols-4 gap-1 text-center text-[0.6rem]">
                {[
                  t("transport.progressStep.open"),
                  t("transport.progressStep.assigned"),
                  t("transport.progressStep.active"),
                  t("transport.progressStep.done")
                ].map((label, index) => (
                  <li
                    key={label}
                    className={
                      index < progressIndex
                        ? "font-semibold text-success"
                        : "text-muted dark:text-slate-400"
                    }
                  >
                    <span
                      className={
                        "mx-auto mb-1 flex h-5 w-5 items-center justify-center rounded-full text-[0.6rem] " +
                        (index < progressIndex
                          ? "bg-success text-white"
                          : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300")
                      }
                    >
                      {index < progressIndex ? "✓" : index + 1}
                    </span>
                    {label}
                  </li>
                ))}
              </ol>
            </div>

            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div>
                <dt className="text-muted dark:text-slate-400">{t("transport.owner")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selected.requester} · {selected.company}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("transport.datetime")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{formatDateTime(selected.datetime, locale)}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("transport.weight")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  {selected.weightKg.toLocaleString("es-PE")} kg · {selected.volumeM3} m³
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("transport.driver")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selected.assignedDriver ?? "—"}</dd>
              </div>
            </dl>

            {selected.description ? (
              <p className="text-sm leading-relaxed text-muted dark:text-slate-300">{selected.description}</p>
            ) : null}

            {selected.status === "en_curso" ? (
              <Field label={t("transport.evidence")} htmlFor="transport-evidence" hint={t("incidents.photoHint")}>
                <input
                  id="transport-evidence"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => setEvidence(event.target.files?.[0]?.name ?? "")}
                  className="block w-full cursor-pointer rounded-xl border border-dashed border-line bg-slate-50 px-3 py-2 text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:border-white/15 dark:bg-white/5 dark:text-slate-400"
                />
                {evidence ? (
                  <p className="mt-1 text-[0.65rem] text-success">{t("incidents.photoAttached")}: {evidence}</p>
                ) : null}
              </Field>
            ) : null}

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ink dark:text-white">{t("transport.offers")}</h3>
                <span className="text-[0.62rem] text-muted dark:text-slate-400">{t("transport.compare")}</span>
              </div>

              {selected.offers.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-xs text-muted dark:border-white/15 dark:text-slate-400">
                  {t("transport.noOffers")}
                </p>
              ) : (
                <ul className="space-y-2">
                  {[...selected.offers]
                    .sort((a, b) => a.price - b.price)
                    .map((offer) => {
                      const driver = state.drivers.find((item) => item.name === offer.driverName);
                      return (
                        <li
                          key={offer.id}
                          className="rounded-xl border border-line p-3 dark:border-white/10"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                                <Truck aria-hidden="true" className="h-4 w-4" />
                              </span>
                              <div>
                                <p className="text-xs font-semibold text-ink dark:text-white">
                                  {offer.driverName} {offer.driverName === session?.name ? `(${t("transport.you")})` : ""}
                                </p>
                                <p className="text-[0.62rem] text-muted dark:text-slate-400">
                                  N{offer.level} · ★ {offer.rating.toFixed(1)}
                                  {driver ? ` · ${driver.vehicle.type} ${driver.vehicle.plate} · ${driver.vehicle.capacityKg} kg` : ""}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold tabular-nums text-ink dark:text-white">{formatPEN(offer.price)}</p>
                              <p className="text-[0.62rem] text-muted dark:text-slate-400">
                                {offer.etaMinutes} {t("common.min")} · {t("transport.offerStatus." + offer.status)}
                              </p>
                            </div>
                          </div>
                          {offer.note ? (
                            <p className="mt-2 text-[0.68rem] text-muted dark:text-slate-400">{offer.note}</p>
                          ) : null}
                          {isOwner && offer.status === "pendiente" && ["abierta", "con_ofertas"].includes(selected.status) ? (
                            <Button
                              size="sm"
                              className="mt-2"
                              onClick={() => {
                                actions.acceptOffer(selected.id, offer.id);
                                toast({ title: t("transport.offerAccepted"), description: offer.driverName });
                              }}
                            >
                              {t("transport.acceptOffer")}
                            </Button>
                          ) : null}
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>

            {isDriver && !isOwner && ["abierta", "con_ofertas"].includes(selected.status) ? (
              selected.offers.some((offer) => offer.driverName === session?.name) ? (
                <InlineNotice tone="success">{t("transport.offerSentShort")}</InlineNotice>
              ) : (
                <OfferForm request={selected} onDone={() => undefined} />
              )
            ) : null}

            {selected.status === "entregada" ? (
              <div className="rounded-xl border border-line p-3 dark:border-white/10">
                <p className="text-xs font-semibold text-ink dark:text-slate-100">{t("transport.rateTitle")}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} ★`}
                      aria-pressed={rating === value}
                      className="rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      <Star
                        aria-hidden="true"
                        className={
                          value <= rating
                            ? "h-5 w-5 fill-premium text-premium"
                            : "h-5 w-5 text-slate-300 dark:text-slate-600"
                        }
                      />
                    </button>
                  ))}
                  <span className="ml-1 text-[0.65rem] text-muted dark:text-slate-400">
                    {rating ? `${rating}/5` : t("transport.yourRating")}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedId(null);
                  setTab("mine");
                }}
              >
                {t("transport.myRequests")}
              </Button>
              {selected.shared ? (
                <Button variant="soft" size="sm" onClick={() => openShared(selected)}>
                  <Share2 aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("transport.shared.join")}
                </Button>
              ) : null}
            </div>

            <InlineNotice tone="info">{t("transport.pendingIntegration")}</InlineNotice>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
