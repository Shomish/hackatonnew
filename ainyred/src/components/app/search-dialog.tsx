"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Map as MapIcon,
  Megaphone,
  MessageSquare,
  Search,
  Store,
  TriangleAlert,
  Truck,
  Users
} from "lucide-react";
import { Modal } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Result {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  group: string;
  icon: ReactNode;
}

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { state } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    const incidentIcon = <TriangleAlert aria-hidden="true" className="h-4 w-4" />;
    const truckIcon = <Truck aria-hidden="true" className="h-4 w-4" />;
    const providerIcon = <Users aria-hidden="true" className="h-4 w-4" />;
    const marketingIcon = <Megaphone aria-hidden="true" className="h-4 w-4" />;
    const marketIcon = <Store aria-hidden="true" className="h-4 w-4" />;
    const chatIcon = <MessageSquare aria-hidden="true" className="h-4 w-4" />;

    if (!q) {
      return [
        {
          id: "quick-1",
          title: t("dashboard.quick.report"),
          subtitle: t("nav.incidents"),
          href: "/app/incidencias?nueva=1",
          group: t("dashboard.quick"),
          icon: incidentIcon
        },
        {
          id: "quick-2",
          title: t("dashboard.quick.request"),
          subtitle: t("nav.transport"),
          href: "/app/transporte?nueva=1",
          group: t("dashboard.quick"),
          icon: truckIcon
        },
        {
          id: "quick-3",
          title: t("nav.map"),
          subtitle: t("map.subtitle"),
          href: "/app/mapa",
          group: t("dashboard.quick"),
          icon: <MapIcon aria-hidden="true" className="h-4 w-4" />
        },
        {
          id: "quick-4",
          title: t("dashboard.quick.provider"),
          subtitle: t("providers.subtitle"),
          href: "/app/proveedores",
          group: t("dashboard.quick"),
          icon: providerIcon
        },
        {
          id: "quick-5",
          title: t("dashboard.quick.marketing"),
          subtitle: t("marketing.subtitle"),
          href: "/app/marketing",
          group: t("dashboard.quick"),
          icon: marketingIcon
        }
      ];
    }

    const match = (value: string) => value.toLowerCase().includes(q);
    const out: Result[] = [];

    state.incidents
      .filter((incident) => match(incident.title) || match(incident.place) || match(incident.route))
      .slice(0, 4)
      .forEach((incident) =>
        out.push({
          id: incident.id,
          title: incident.title,
          subtitle: `${incident.route} · ${t("incidents.status." + incident.status)}`,
          href: "/app/incidencias",
          group: t("nav.incidents"),
          icon: incidentIcon
        })
      );

    state.providers
      .filter((provider) => match(provider.name) || match(provider.specialty) || match(provider.location))
      .slice(0, 4)
      .forEach((provider) =>
        out.push({
          id: provider.id,
          title: provider.name,
          subtitle: `${provider.specialty} · ${provider.location}`,
          href: "/app/proveedores",
          group: t("nav.providers"),
          icon: providerIcon
        })
      );

    state.specialists
      .filter((specialist) => match(specialist.name) || match(specialist.specialty))
      .slice(0, 4)
      .forEach((specialist) =>
        out.push({
          id: specialist.id,
          title: specialist.name,
          subtitle: specialist.specialty,
          href: "/app/marketing",
          group: t("nav.marketing"),
          icon: marketingIcon
        })
      );

    state.products
      .filter((product) => match(product.title) || match(product.category) || match(product.producer))
      .slice(0, 4)
      .forEach((product) =>
        out.push({
          id: product.id,
          title: product.title,
          subtitle: `${product.producer} · ${product.location}`,
          href: "/app/mercado",
          group: t("nav.market"),
          icon: marketIcon
        })
      );

    state.transportRequests
      .filter((request) => match(request.code) || match(request.origin) || match(request.destination) || match(request.cargo))
      .slice(0, 4)
      .forEach((request) =>
        out.push({
          id: request.id,
          title: `${request.code} · ${request.origin} → ${request.destination}`,
          subtitle: `${request.company} · ${request.cargo}`,
          href: "/app/transporte",
          group: t("nav.transport"),
          icon: truckIcon
        })
      );

    state.conversations
      .filter((conversation) => match(conversation.title) || match(conversation.subtitle))
      .slice(0, 3)
      .forEach((conversation) =>
        out.push({
          id: conversation.id,
          title: conversation.title,
          subtitle: conversation.subtitle,
          href: `/app/comunicacion?c=${conversation.id}`,
          group: t("nav.comms"),
          icon: chatIcon
        })
      );

    return out;
  }, [query, state, t]);

  const grouped = useMemo(() => {
    const map = new Map<string, Result[]>();
    results.forEach((result) => {
      const list = map.get(result.group) ?? [];
      list.push(result);
      map.set(result.group, list);
    });
    return Array.from(map.entries());
  }, [results]);

  function openResult(result: Result) {
    router.push(result.href);
    onClose();
    setQuery("");
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        onClose();
        setQuery("");
      }}
      title={t("action.searchAll")}
      description={t("action.searchPlaceholder")}
      size="lg"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && results[0]) {
                event.preventDefault();
                openResult(results[0]);
              }
            }}
            placeholder={t("action.searchPlaceholder")}
            aria-label={t("action.searchAll")}
            className="h-11 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 dark:border-white/15 dark:bg-navy-900 dark:text-white"
          />
        </div>

        {results.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted dark:text-slate-400">{t("state.noResults")}</p>
        ) : (
          <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
            {grouped.map(([group, items]) => (
              <div key={group}>
                <p className="mb-1 px-1 text-[0.62rem] font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                  {group}
                </p>
                <ul className="space-y-1">
                  {items.map((result) => (
                    <li key={result.id + result.href}>
                      <button
                        type="button"
                        onClick={() => openResult(result)}
                        className={cn(
                          "group flex w-full items-center gap-3 rounded-xl border border-transparent px-2.5 py-2 text-left transition",
                          "hover:border-line hover:bg-slate-50 focus-visible:border-brand-400 focus-visible:bg-brand-50 focus-visible:outline-none dark:hover:border-white/10 dark:hover:bg-white/5 dark:focus-visible:bg-brand-500/10"
                        )}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                          {result.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink dark:text-white">
                            {result.title}
                          </span>
                          <span className="block truncate text-xs text-muted dark:text-slate-400">
                            {result.subtitle}
                          </span>
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand-600 dark:text-slate-600"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
