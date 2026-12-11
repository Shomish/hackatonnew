"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  MapPin,
  MessageSquare,
  Network,
  Route as RouteIcon,
  Satellite,
  Store,
  Waypoints
} from "lucide-react";
import { SupplyNetworkMap, type NetworkNode } from "@/components/app/supply-network-map";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Select
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { placeByName } from "@/lib/geo";
import { formatPEN, haversineKm } from "@/lib/utils";
import type { Product } from "@/lib/types";

function nodeDistance(center: Product, product: Product) {
  const a = placeByName(center.location);
  const b = placeByName(product.location);
  const km = haversineKm(a, b) * 1.25;
  return Math.max(product.location === center.location ? 0 : 1.2, Math.round(km * 10) / 10);
}

export default function ProductNetworkPage() {
  const { t } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const router = useRouter();

  const products = useMemo(
    () => [...state.products].sort((a, b) => a.title.localeCompare(b.title)),
    [state.products]
  );
  const [centralId, setCentralId] = useState(products[0]?.id ?? "");
  const [satellite, setSatellite] = useState(true);

  const center = products.find((product) => product.id === centralId) ?? products[0];
  if (!center) {
    return (
      <div className="space-y-5">
        <PageHeader title={t("network.title")} subtitle={t("network.subtitle")} />
        <EmptyState title={t("state.empty")} hint={t("state.emptyHint")} />
      </div>
    );
  }

  const centerPlace = placeByName(center.location);
  const offers = products
    .filter((product) => product.id !== center.id && product.sector === center.sector)
    .map((product) => {
      const place = placeByName(product.location);
      return {
        product,
        place,
        distanceKm: nodeDistance(center, product)
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 8);

  const nodes: NetworkNode[] = offers.map((offer, index) => ({
    id: offer.product.id,
    label: offer.product.title,
    company: offer.product.producer,
    lat: offer.place.lat + (index % 3) * 0.018 - 0.012,
    lng: offer.place.lng + (index % 4) * 0.015 - 0.016,
    distanceKm: offer.distanceKm,
    price: offer.product.price,
    quantity: offer.product.quantity,
    emoji: offer.product.emoji
  }));

  const networkProducts = [center, ...offers.map((offer) => offer.product)];
  const maxQuantity = Math.max(...networkProducts.map((product) => product.quantity), 1);
  const prices = networkProducts.map((product) => product.price);
  const avgPrice = prices.reduce((sum, price) => sum + price, 0) / Math.max(prices.length, 1);
  const nearest = offers[0];
  const farthest = offers[offers.length - 1];

  function contact(company: string, subtitle: string) {
    const existing = state.conversations.find(
      (conversation) => conversation.type === "direct" && conversation.title === company
    );
    const conversation =
      existing ?? actions.addConversation({ title: company, subtitle, type: "direct" });
    toast({ title: t("network.contactStarted"), description: company, tone: "info" });
    router.push(`/app/comunicacion?c=${conversation.id}`);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("network.title")}
        subtitle={t("network.subtitle")}
        eyebrow={
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">{t("nav.network")}</Badge>
            <Badge tone="info">{t("state.demoData")}</Badge>
            <span className="text-[0.65rem] text-muted dark:text-slate-400">
              {t("network.productsInNetwork", { count: networkProducts.length })}
            </span>
          </div>
        }
      />

      <Card className="grid gap-4 p-4 lg:grid-cols-[1.2fr_2fr]">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-2xl dark:bg-brand-500/15">
            {center.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.62rem] font-semibold uppercase tracking-wide text-muted dark:text-slate-400">
              {t("network.central")}
            </p>
            <p className="truncate text-sm font-bold text-ink dark:text-white">{center.title}</p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-[0.65rem] text-muted dark:text-slate-400">
              <Building2 aria-hidden="true" className="h-3 w-3 shrink-0" />
              {center.producer} · {center.location}
            </p>
            <p className="mt-1 text-sm font-semibold text-brand-800 dark:text-brand-200">
              {formatPEN(center.price)} <span className="text-[0.6rem] font-normal text-muted">/ {center.unit}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-48 flex-1 text-[0.65rem] font-semibold text-muted dark:text-slate-400">
              {t("network.product")}
              <Select
                value={center.id}
                onChange={(event) => setCentralId(event.target.value)}
                className="mt-1"
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.emoji} {product.title} · {product.producer}
                  </option>
                ))}
              </Select>
            </label>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant={satellite ? "primary" : "secondary"}
                onClick={() => setSatellite(true)}
              >
                <Satellite aria-hidden="true" className="h-3.5 w-3.5" />
                {t("network.satellite")}
              </Button>
              <Button
                size="sm"
                variant={!satellite ? "primary" : "secondary"}
                onClick={() => setSatellite(false)}
              >
                <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                {t("network.streets")}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
              <p className="text-[0.58rem] uppercase tracking-wide text-muted dark:text-slate-400">
                {t("network.kpis.offers")}
              </p>
              <p className="text-lg font-bold tabular-nums text-ink dark:text-white">{offers.length}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
              <p className="text-[0.58rem] uppercase tracking-wide text-muted dark:text-slate-400">
                {t("network.kpis.nearest")}
              </p>
              <p className="text-lg font-bold tabular-nums text-ink dark:text-white">
                {nearest ? `${nearest.distanceKm.toFixed(1)} km` : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
              <p className="text-[0.58rem] uppercase tracking-wide text-muted dark:text-slate-400">
                {t("network.kpis.farthest")}
              </p>
              <p className="text-lg font-bold tabular-nums text-ink dark:text-white">
                {farthest ? `${farthest.distanceKm.toFixed(1)} km` : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
              <p className="text-[0.58rem] uppercase tracking-wide text-muted dark:text-slate-400">
                {t("network.kpis.avgPrice")}
              </p>
              <p className="text-lg font-bold tabular-nums text-ink dark:text-white">
                {formatPEN(avgPrice)}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title={t("network.mapTitle")}
            hint={t("network.mapNote")}
            action={<Badge tone="info" dot>{t("network.distanceLine")}</Badge>}
          />
          <div className="p-3 pt-2">
            <SupplyNetworkMap
              center={{
                label: center.title,
                lat: centerPlace.lat,
                lng: centerPlace.lng,
                emoji: center.emoji
              }}
              nodes={nodes}
              satellite={satellite}
              height="h-[440px] lg:h-[500px]"
            />
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.65rem] text-muted dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full border-2 border-cyan-400 bg-brand-900" />
                {t("network.centerNode")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-brand-700" />
                {t("network.offerNode")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-6 border-t-2 border-dashed border-cyan-400" />
                {t("network.distanceLine")}
              </span>
              <span className="ml-auto inline-flex items-center gap-1.5">
                <Waypoints aria-hidden="true" className="h-3.5 w-3.5" />
                {t("network.source")}: Esri / OSM
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t("network.quantityChart")}
            hint={t("network.quantityHint")}
            action={<Badge tone="brand">{networkProducts.length}</Badge>}
          />
          <div className="space-y-3 p-4 pt-2">
            {networkProducts
              .slice()
              .sort((a, b) => b.quantity - a.quantity)
              .slice(0, 8)
              .map((product, index) => {
                const isCenter = product.id === center.id;
                const color = ["#1350A6", "#2F80ED", "#22D3EE", "#CA8A04", "#16A34A"][index % 5];
                return (
                  <div key={product.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[0.68rem]">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span aria-hidden="true">{product.emoji}</span>
                        <span className="truncate font-medium text-ink dark:text-slate-100">
                          {product.title}
                        </span>
                        {isCenter ? <Badge tone="brand">{t("network.centerNode")}</Badge> : null}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-ink dark:text-white">
                        {product.quantity.toLocaleString("es-PE")} {product.unit}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(5, Math.round((product.quantity / maxQuantity) * 100))}%`,
                          backgroundColor: color
                        }}
                      />
                    </div>
                    <p className="mt-0.5 flex items-center justify-between gap-2 text-[0.58rem] text-muted dark:text-slate-400">
                      <span className="truncate">{product.producer}</span>
                      <span className="shrink-0">{formatPEN(product.price)}</span>
                    </p>
                  </div>
                );
              })}
            <p className="border-t border-line pt-2 text-[0.62rem] text-muted dark:text-slate-400">
              {t("network.barHint")}
            </p>
          </div>
        </Card>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-ink dark:text-white">{t("network.offers")}</h2>
            <p className="text-[0.65rem] text-muted dark:text-slate-400">{t("network.quantityHint")}</p>
          </div>
          <Badge tone="brand">{t("network.offerCount", { count: offers.length })}</Badge>
        </div>

        {offers.length === 0 ? (
          <EmptyState
            icon={<Network aria-hidden="true" className="h-5 w-5" />}
            title={t("network.noOffers")}
            hint={t("state.emptyHint")}
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {offers.map((offer) => (
              <Card key={offer.product.id} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl dark:bg-brand-500/10">
                      {offer.product.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink dark:text-white">
                        {offer.product.title}
                      </p>
                      <p className="flex items-center gap-1 truncate text-[0.65rem] text-muted dark:text-slate-400">
                        <Store aria-hidden="true" className="h-3 w-3 shrink-0" />
                        {offer.product.producer}
                      </p>
                    </div>
                  </div>
                  <Badge tone="info">
                    <RouteIcon aria-hidden="true" className="h-3 w-3" />
                    {offer.distanceKm.toFixed(1)} km
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[0.68rem] dark:bg-white/5">
                  <div>
                    <p className="text-muted dark:text-slate-400">{t("network.price")}</p>
                    <p className="font-bold text-ink dark:text-slate-100">
                      {formatPEN(offer.product.price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted dark:text-slate-400">{t("network.quantity")}</p>
                    <p className="font-bold text-ink dark:text-slate-100">
                      {offer.product.quantity.toLocaleString("es-PE")} {offer.product.unit}
                    </p>
                  </div>
                  <div className="col-span-2 flex items-center justify-between gap-2 text-[0.62rem] text-muted dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin aria-hidden="true" className="h-3 w-3" />
                      {offer.product.location}
                    </span>
                    <span>{t("network.kmFromCenter", { km: offer.distanceKm.toFixed(1) })}</span>
                  </div>
                </div>

                <div className="mt-auto flex gap-1.5 border-t border-line pt-3 dark:border-white/10">
                  <Button
                    size="sm"
                    block
                    onClick={() =>
                      contact(offer.product.producer, offer.product.title)
                    }
                  >
                    <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                    {t("network.contact")}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-[0.62rem] leading-relaxed text-muted dark:text-slate-500">
        {t("network.mapNote")} · {t("state.demoNotice")}
      </p>
    </div>
  );
}
