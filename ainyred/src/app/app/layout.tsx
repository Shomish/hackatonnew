"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { Info, Loader2, TriangleAlert } from "lucide-react";
import { AppHeader } from "@/components/app/header";
import { AppSidebar } from "@/components/app/sidebar";
import { MobileTabBar } from "@/components/app/mobile-tabbar";
import { Logo } from "@/components/brand/logo";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const { state, actions, hydrated } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !state.session) {
      router.replace("/login");
    }
  }, [hydrated, state.session, router]);

  useEffect(() => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      actions.setConnectivity("offline");
    }
  }, [actions]);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handler);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  if (!hydrated || !state.session) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-brand-900 text-white">
        <Logo size={48} subtitle="Cargando" />
        <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin text-brand-200" />
        <p className="text-xs text-brand-100/70">{t("state.loading")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-canvas dark:bg-navy-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <AppSidebar
          onLogout={() => {
            actions.logout();
            router.push("/login");
          }}
        />
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={t("action.close")}
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 w-[17.5rem] animate-fade-in shadow-lift">
            <AppSidebar
              onNavigate={() => setMenuOpen(false)}
              onLogout={() => {
                actions.logout();
                router.push("/login");
              }}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <AppHeader onMenu={() => setMenuOpen(true)} />

        {locale === "qu" ? (
          <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-1.5 dark:border-warning/20 dark:bg-warning/10">
            <p className="mx-auto flex max-w-7xl items-center gap-1.5 text-[0.65rem] font-medium text-amber-900 dark:text-amber-200">
              <Info aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              {t("state.quechuaNotice")}
            </p>
          </div>
        ) : null}

        <main
          id="contenido-principal"
          className="mx-auto w-full max-w-[1500px] flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10"
        >
          {children}
        </main>

        <footer className="mt-auto hidden border-t border-line px-6 py-4 text-[0.65rem] text-muted dark:border-white/10 dark:text-slate-500 lg:block">
          <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2">
            <p>{t("footer.rights")} · {t("state.demoData")}</p>
            <p>{t("footer.note")}</p>
          </div>
        </footer>
      </div>

      <Link
        href="/app/incidencias?nueva=1"
        className="fixed bottom-20 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white shadow-lift transition hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 lg:bottom-6 lg:right-6"
        aria-label={t("dashboard.quick.report")}
      >
        <TriangleAlert aria-hidden="true" className="h-5 w-5" />
        <span className="hidden sm:inline">{t("incidents.report")}</span>
      </Link>

      <MobileTabBar />
    </div>
  );
}
