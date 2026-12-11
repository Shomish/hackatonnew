"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Accessibility,
  Bell,
  Check,
  ChevronDown,
  Crown,
  Gauge,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  Satellite,
  Search,
  Settings,
  Sun,
  UserRound,
  Wifi,
  WifiOff
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { LanguageSelector } from "@/components/language-selector";
import { Avatar, Badge, Button, InlineNotice, Modal } from "@/components/ui";
import { SearchDialog } from "@/components/app/search-dialog";
import { AccessibilityPanel } from "@/components/app/accessibility-panel";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { useAccessibility } from "@/lib/accessibility";
import { cn, planNameKey, relativeTime } from "@/lib/utils";
import type { Connectivity } from "@/lib/types";

const CONNECTIVITY_ICONS = { online: Wifi, limited: Gauge, offline: WifiOff, satellite: Satellite };
const CONNECTIVITY_TONES: Record<Connectivity, string> = {
  online: "text-success",
  limited: "text-warning-ink dark:text-amber-300",
  offline: "text-danger",
  satellite: "text-satellite dark:text-blue-400"
};
const CONNECTIVITY_DESC: Record<Connectivity, string> = {
  online: "connectivity.descOnline",
  limited: "connectivity.descLimited",
  offline: "connectivity.descOffline",
  satellite: "connectivity.descSatellite"
};

export function AppHeader({ onMenu }: { onMenu: () => void }) {
  const { t, locale } = useI18n();
  const { state, actions, isPremium } = useStore();
  const { theme, toggleTheme } = useTheme();
  const { openPanel } = useAccessibility();
  const router = useRouter();

  const [searchOpen, setSearchOpen] = useState(false);
  const [connectivityOpen, setConnectivityOpen] = useState(false);
  const [satellitePending, setSatellitePending] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  const session = state.session;
  const unread = state.notifications.filter((notification) => !notification.read).length;
  const ConnectivityIcon = CONNECTIVITY_ICONS[state.connectivity];

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    const goOnline = () => actions.setConnectivity("online");
    const goOffline = () => actions.setConnectivity("offline");
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [actions]);

  function signOut() {
    actions.logout();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-white/10 dark:bg-navy-900/90 dark:supports-[backdrop-filter]:bg-navy-900/80">
      <div className="flex h-16 items-center gap-2 px-3 sm:px-5">
        <button
          type="button"
          onClick={onMenu}
          aria-label={t("nav.dashboard")}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:hidden dark:text-white dark:hover:bg-white/10"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>

        <Link href="/app" className="flex items-center gap-2 lg:hidden" aria-label="Ainyred">
          <LogoMark size={30} />
          <span className="hidden text-sm font-bold text-ink min-[420px]:inline dark:text-white">Ainyred</span>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="ml-1 flex h-9 min-w-0 max-w-md flex-1 items-center gap-2 rounded-xl border border-line bg-slate-50 px-3 text-left text-xs text-muted transition hover:border-brand-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10"
          aria-label={t("action.searchAll")}
        >
          <Search aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="truncate">{t("action.searchPlaceholder")}</span>
          <kbd className="ml-auto hidden shrink-0 rounded-md border border-line bg-white px-1.5 py-0.5 text-[0.6rem] font-semibold text-muted dark:border-white/15 dark:bg-white/10 dark:text-slate-300 md:inline">
            Ctrl K
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setConnectivityOpen(true)}
            className="hidden items-center gap-1.5 rounded-xl border border-line px-2.5 py-1.5 text-[0.68rem] font-semibold transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:inline-flex dark:border-white/10 dark:hover:bg-white/5"
            aria-haspopup="dialog"
            aria-label={`${t("connectivity.label")}: ${t("connectivity." + state.connectivity)}`}
          >
            <ConnectivityIcon aria-hidden="true" className={cn("h-4 w-4", CONNECTIVITY_TONES[state.connectivity])} />
            <span className="hidden max-w-32 truncate text-ink md:inline dark:text-slate-200">
              {t("connectivity." + state.connectivity)}
            </span>
            {state.connectivity === "satellite" ? (
              <span className="rounded bg-blue-50 px-1 text-[0.55rem] font-bold uppercase text-satellite dark:bg-satellite/15">
                {t("common.demo")}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setConnectivityOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:hidden dark:text-slate-300 dark:hover:bg-white/10"
            aria-label={`${t("connectivity.label")}: ${t("connectivity." + state.connectivity)}`}
          >
            <ConnectivityIcon aria-hidden="true" className={cn("h-4 w-4", CONNECTIVITY_TONES[state.connectivity])} />
          </button>

          <button
            type="button"
            onClick={openPanel}
            aria-label={t("a11y.open")}
            className="hidden h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:inline-flex dark:text-slate-300 dark:hover:bg-white/10"
          >
            <Accessibility aria-hidden="true" className="h-4 w-4" />
          </button>

          <div className="hidden sm:block">
            <LanguageSelector compact />
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t("settings.theme.light") : t("settings.theme.dark")}
            className="hidden h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:inline-flex dark:text-slate-300 dark:hover:bg-white/10"
          >
            {theme === "dark" ? <Sun aria-hidden="true" className="h-4 w-4" /> : <Moon aria-hidden="true" className="h-4 w-4" />}
          </button>

          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((value) => !value);
                setProfileOpen(false);
              }}
              aria-haspopup="true"
              aria-expanded={notificationsOpen}
              aria-label={t("action.notifications")}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <Bell aria-hidden="true" className="h-4 w-4" />
              {unread > 0 ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[0.55rem] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </button>

            {notificationsOpen ? (
              <>
                <button
                  type="button"
                  aria-label={t("action.close")}
                  tabIndex={-1}
                  onClick={() => setNotificationsOpen(false)}
                  className="fixed inset-0 z-30 cursor-default"
                />
                <div className="absolute right-0 top-11 z-40 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-line bg-white shadow-lift dark:border-white/10 dark:bg-navy-850">
                  <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 dark:border-white/10">
                    <p className="text-sm font-semibold text-ink dark:text-white">{t("action.notifications")}</p>
                    <button
                      type="button"
                      onClick={() => actions.markAllNotificationsRead()}
                      className="text-[0.68rem] font-semibold text-brand-700 hover:underline dark:text-brand-300"
                    >
                      {t("action.markAllRead")}
                    </button>
                  </div>
                  <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto dark:divide-white/10">
                    {state.notifications.length === 0 ? (
                      <li className="px-4 py-6 text-center text-xs text-muted dark:text-slate-400">
                        {t("state.empty")}
                      </li>
                    ) : (
                      state.notifications.slice(0, 8).map((notification) => (
                        <li key={notification.id}>
                          <button
                            type="button"
                            onClick={() => {
                              actions.markNotificationRead(notification.id);
                              setNotificationsOpen(false);
                              router.push(notification.href);
                            }}
                            className={cn(
                              "flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/5",
                              !notification.read && "bg-brand-50/60 dark:bg-brand-500/5"
                            )}
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white",
                                notification.kind === "clima" && "bg-danger",
                                notification.kind === "incidencia" && "bg-warning",
                                notification.kind === "transporte" && "bg-brand-600",
                                notification.kind === "comercial" && "bg-satellite",
                                notification.kind === "sistema" && "bg-slate-500"
                              )}
                            >
                              {notification.kind === "clima" ? (
                                <Satellite aria-hidden="true" className="h-4 w-4" />
                              ) : notification.kind === "transporte" ? (
                                <Gauge aria-hidden="true" className="h-4 w-4" />
                              ) : (
                                <Bell aria-hidden="true" className="h-4 w-4" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-semibold text-ink dark:text-white">
                                  {notification.title}
                                </span>
                                {!notification.read ? (
                                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                                ) : null}
                              </span>
                              <span className="mt-0.5 line-clamp-2 block text-[0.68rem] leading-snug text-muted dark:text-slate-400">
                                {notification.body}
                              </span>
                              <span className="mt-1 block text-[0.6rem] text-slate-400">
                                {relativeTime(notification.at, locale)}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                  <div className="border-t border-line p-2 dark:border-white/10">
                    <Link
                      href="/app/incidencias"
                      onClick={() => setNotificationsOpen(false)}
                      className="flex items-center justify-center rounded-lg py-1.5 text-[0.7rem] font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5"
                    >
                      {t("action.viewAll")}
                    </Link>
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((value) => !value);
                setNotificationsOpen(false);
              }}
              aria-haspopup="true"
              aria-expanded={profileOpen}
              aria-label={t("header.profile")}
              className="flex items-center gap-1.5 rounded-xl p-1 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
            >
              {session ? <Avatar name={session.name} tone={session.avatarTone} size="sm" src={session.avatarUrl} /> : null}
              <ChevronDown aria-hidden="true" className="hidden h-3.5 w-3.5 text-muted sm:block dark:text-slate-400" />
            </button>

            {profileOpen && session ? (
              <>
                <button
                  type="button"
                  aria-label={t("action.close")}
                  tabIndex={-1}
                  onClick={() => setProfileOpen(false)}
                  className="fixed inset-0 z-30 cursor-default"
                />
                <div className="absolute right-0 top-11 z-40 w-[min(92vw,300px)] overflow-hidden rounded-2xl border border-line bg-white shadow-lift dark:border-white/10 dark:bg-navy-850">
                  <div className="border-b border-line p-4 dark:border-white/10">
                    <div className="flex items-center gap-3">
                      <Avatar name={session.name} tone={session.avatarTone} size="lg" src={session.avatarUrl} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink dark:text-white">{session.name}</p>
                        <p className="truncate text-xs text-muted dark:text-slate-400">{session.email}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <Badge tone={isPremium ? "premium" : "neutral"}>
                            {t(planNameKey(session.plan))}
                          </Badge>
                          <Badge tone="brand">{t("role." + session.roles[0])}</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        openPanel();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      <Accessibility aria-hidden="true" className="h-4 w-4 text-muted" />
                      {t("a11y.title")}
                    </button>
                    <Link
                      href="/app/configuracion"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      <UserRound aria-hidden="true" className="h-4 w-4 text-muted" />
                      {t("header.profile")}
                    </Link>
                    <Link
                      href="/app/configuracion"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      <Settings aria-hidden="true" className="h-4 w-4 text-muted" />
                      {t("nav.settings")}
                    </Link>
                    <Link
                      href="/app/ayuda"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      <HelpCircle aria-hidden="true" className="h-4 w-4 text-muted" />
                      {t("nav.help")}
                    </Link>
                    {isPremium ? (
                      <Link
                        href="/app/suscripciones"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-amber-800 transition hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-500/10"
                      >
                        <Crown aria-hidden="true" className="h-4 w-4" />
                        {t("subs.current")}
                      </Link>
                    ) : (
                      <Link
                        href="/app/suscripciones"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-brand-700 transition hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5"
                      >
                        <Crown aria-hidden="true" className="h-4 w-4" />
                        {t("stats.premiumCta")}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={signOut}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-danger transition hover:bg-red-50 dark:hover:bg-danger/10"
                    >
                      <LogOut aria-hidden="true" className="h-4 w-4" />
                      {t("action.signOut")}
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AccessibilityPanel />

      <Modal
        open={connectivityOpen}
        onClose={() => {
          setConnectivityOpen(false);
          setSatellitePending(false);
        }}
        title={t("connectivity.label")}
        description={t("connectivity.simulation")}
        size="md"
      >
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {(["online", "limited", "offline", "satellite"] as Connectivity[]).map((option) => {
              const Icon = CONNECTIVITY_ICONS[option];
              const selected = state.connectivity === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    if (option === "satellite") {
                      setSatellitePending(true);
                      return;
                    }
                    actions.setConnectivity(option);
                    setConnectivityOpen(false);
                  }}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-start gap-2.5 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                    selected
                      ? "border-brand-600 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/10"
                      : "border-line hover:border-brand-300 dark:border-white/10 dark:hover:border-brand-500/40"
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/10">
                    <Icon aria-hidden="true" className={cn("h-4 w-4", CONNECTIVITY_TONES[option])} />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-ink dark:text-white">
                      {t("connectivity." + option)}
                    </span>
                    <span className="mt-0.5 block text-[0.65rem] leading-snug text-muted dark:text-slate-400">
                      {t(CONNECTIVITY_DESC[option])}
                    </span>
                  </span>
                  {selected ? <Check aria-hidden="true" className="ml-auto h-4 w-4 text-brand-600" /> : null}
                </button>
              );
            })}
          </div>

          {satellitePending ? (
            <div className="space-y-2">
              <InlineNotice tone="warning">{t("connectivity.satelliteWarning")}</InlineNotice>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    actions.setConnectivity("satellite");
                    setSatellitePending(false);
                    setConnectivityOpen(false);
                  }}
                >
                  {t("connectivity.confirm")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSatellitePending(false)}>
                  {t("action.cancel")}
                </Button>
              </div>
            </div>
          ) : (
            <InlineNotice tone="info">{t("connectivity.hint")}</InlineNotice>
          )}

          <div className="flex justify-end">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                actions.setConnectivity(navigator.onLine ? "online" : "offline");
                setSatellitePending(false);
                setConnectivityOpen(false);
              }}
            >
              {t("connectivity.auto")}
            </Button>
          </div>
        </div>
      </Modal>
    </header>
  );
}
