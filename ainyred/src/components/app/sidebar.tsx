"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  Crown,
  LogOut,
  Radio,
  ShieldCheck,
  Sparkles,
  TriangleAlert
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Avatar, Badge } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn, formatDate, planNameKey } from "@/lib/utils";
import { NAV_GROUPS } from "./nav-items";

function NavCount({ value, active }: { value: number; active: boolean }) {
  if (value <= 0) return null;
  return (
    <span
      className={cn(
        "ml-auto flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1.5 text-[0.58rem] font-bold tabular-nums",
        active ? "bg-white text-brand-800" : "bg-brand-500 text-white"
      )}
    >
      {value > 99 ? "99+" : value}
    </span>
  );
}

export function AppSidebar({
  onNavigate,
  onLogout
}: {
  onNavigate?: () => void;
  onLogout?: () => void;
}) {
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const { state, isPremium } = useStore();
  const session = state.session;
  const currentPlanName = t(planNameKey(session?.plan ?? "normal"));
  const isAdmin = Boolean(session?.roles.includes("admin"));
  const isAdminArea = pathname.startsWith("/app/admin");

  const unread = state.conversations.reduce((total, conversation) => total + conversation.unread, 0);
  const activeIncidents = state.incidents.filter(
    (incident) => !["resuelta", "desactualizada"].includes(incident.status)
  ).length;
  const openTransports = state.transportRequests.filter((request) =>
    ["abierta", "con_ofertas"].includes(request.status)
  ).length;
  const pendingDocs =
    state.drivers.reduce(
      (total, driver) => total + driver.docs.filter((doc) => doc.status !== "aprobado").length,
      0
    ) + state.providers.filter((provider) => !provider.verified).length;
  const openDisputes = state.disputes.filter((dispute) => dispute.status !== "resuelta").length;
  const openTenders = state.tenders.filter((tender) => tender.status === "publicada").length;

  const counts: Record<string, number> = {
    "/app/comunicacion": unread,
    "/app/incidencias": activeIncidents,
    "/app/transporte": openTransports,
    "/app/licitaciones": openTenders,
    "/app/admin": pendingDocs + openDisputes
  };

  return (
    <div
      className={cn(
        "flex h-full flex-col text-brand-100",
        isAdminArea
          ? "bg-[#050B1C]"
          : "bg-[linear-gradient(180deg,#081226_0%,#0A2A5E_100%)]"
      )}
    >
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-white/5 px-5">
        <Link href="/app" onClick={onNavigate} aria-label="Ainyred">
          <Logo size={34} subtitle="Cusco · Perú" />
        </Link>
        {isAdminArea ? (
          <span className="ml-auto rounded-md border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-wider text-cyan-300">
            Admin
          </span>
        ) : null}
      </div>

      {session ? (
        <div className="mx-3 mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
          <Avatar name={session.name} tone={session.avatarTone} size="sm" src={session.avatarUrl} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.72rem] font-semibold text-white">{session.name}</p>
            <p className="truncate text-[0.6rem] text-brand-200/70">{t("role." + session.roles[0])}</p>
          </div>
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 rounded-full ring-2 ring-white/10",
              state.connectivity === "offline" ? "bg-danger" : "bg-cyan-400"
            )}
          />
        </div>
      ) : null}

      <nav
        aria-label="Navegación principal"
        className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 no-scrollbar"
      >
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => !item.adminOnly || isAdmin);
          if (!items.length) return null;
          return (
            <div key={group.key} className="mt-4 first:mt-3">
              <p className="px-3 pb-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-cyan-300/50">
                {t(group.labelKey)}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                  const isAdminItem = item.href === "/app/admin";
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[0.82rem] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300",
                          active
                            ? isAdminItem
                              ? "bg-cyan-400/15 text-white shadow-[inset_0_0_0_1px_rgba(34,211,238,0.25)]"
                              : "bg-brand-600 text-white shadow-[inset_0_0_0_1px_rgba(147,190,249,0.18)]"
                            : "text-brand-100/75 hover:bg-white/10 hover:text-white",
                          isAdminItem && !active && "text-cyan-200/80 hover:text-cyan-100"
                        )}
                      >
                        {active ? (
                          <span
                            aria-hidden="true"
                            className={cn(
                              "absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full",
                              isAdminItem ? "bg-cyan-400" : "bg-cyan-300"
                            )}
                          />
                        ) : null}
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            "h-[18px] w-[18px] shrink-0",
                            active
                              ? "text-white"
                              : isAdminItem
                                ? "text-cyan-300/80"
                                : "text-brand-200/60 group-hover:text-brand-200"
                          )}
                        />
                        <span className="truncate">{t(item.labelKey)}</span>
                        <NavCount value={counts[item.href] ?? 0} active={active} />
                        {active && !counts[item.href] ? (
                          <span aria-hidden="true" className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300" />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        <Link
          href="/app/incidencias?nueva=1"
          onClick={onNavigate}
          className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-[0.75rem] font-semibold text-white transition hover:border-cyan-300/40 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500/25 text-cyan-200">
            <TriangleAlert aria-hidden="true" className="h-4 w-4" />
          </span>
          {t("dashboard.quick.report")}
          <ChevronRight aria-hidden="true" className="ml-auto h-3.5 w-3.5 text-brand-200/60" />
        </Link>

        <div className="mt-3 flex items-center gap-1.5 px-2 text-[0.58rem] text-brand-200/50">
          <Radio aria-hidden="true" className="h-3 w-3 text-cyan-300" />
          {t("connectivity." + state.connectivity)}
        </div>
      </nav>

      <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
        <div
          className={cn(
            "rounded-xl border p-3",
            isPremium
              ? "border-premium/30 bg-premium/10"
              : "border-white/10 bg-white/5"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[0.6rem] font-semibold uppercase tracking-wide text-brand-200/70">
              {isPremium ? (
                <Crown aria-hidden="true" className="h-3.5 w-3.5 text-premium" />
              ) : (
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-cyan-300" />
              )}
              {t("subs.current")}
            </span>
            <Badge tone={isPremium ? "premium" : "neutral"}>
              {currentPlanName}
            </Badge>
          </div>
          {isPremium ? (
            <p className="mt-2 text-[0.63rem] leading-relaxed text-brand-100/65">
              {t("subs.renews", {
                date: formatDate(new Date(Date.now() + 86400000 * 30), locale === "en" ? "en-PE" : "es-PE")
              })}
            </p>
          ) : (
            <Link
              href="/app/suscripciones"
              onClick={onNavigate}
              className="mt-2 flex items-center justify-between gap-1 rounded-lg bg-brand-500/25 px-2.5 py-1.5 text-[0.68rem] font-semibold text-white transition hover:bg-brand-500/35"
            >
              {t("stats.premiumCta")}
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {session ? (
          <div className="flex items-center gap-2 rounded-xl px-1 py-1">
            <Avatar name={session.name} tone={session.avatarTone} size="sm" src={session.avatarUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.7rem] font-semibold text-white">{session.name}</p>
              <p className="truncate text-[0.6rem] text-brand-200/60">{session.company}</p>
            </div>
            {isAdmin ? (
              <Link
                href="/app/admin"
                aria-label={t("nav.admin")}
                className="rounded-lg p-1.5 text-cyan-200/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onLogout}
              aria-label={t("action.signOut")}
              className="rounded-lg p-1.5 text-brand-200/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <p className="px-1 text-[0.56rem] leading-relaxed text-brand-200/40">
          {t("footer.note")}
        </p>
      </div>
    </div>
  );
}
