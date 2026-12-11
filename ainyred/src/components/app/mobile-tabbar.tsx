"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Map, MessageSquare, Settings, Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/app", labelKey: "nav.dashboard", icon: Home, exact: true },
  { href: "/app/mapa", labelKey: "nav.map", icon: Map },
  { href: "/app/comunicacion", labelKey: "nav.comms", icon: MessageSquare, badge: "messages" },
  { href: "/app/transporte", labelKey: "nav.transport", icon: Truck },
  { href: "/app/configuracion", labelKey: "nav.settings", icon: Settings }
];

export function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { state } = useStore();
  const unread = state.conversations.reduce((total, conversation) => total + conversation.unread, 0);

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-white/10 dark:bg-navy-900/95 lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {ITEMS.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[0.6rem] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500",
                  active ? "text-brand-800 dark:text-brand-200" : "text-muted dark:text-slate-400"
                )}
              >
                <Icon aria-hidden="true" className="h-5 w-5" />
                <span className="truncate px-0.5">{t(item.labelKey)}</span>
                {item.badge === "messages" && unread > 0 ? (
                  <span className="absolute right-1/4 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[0.55rem] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
                {active ? (
                  <span aria-hidden="true" className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-brand-700 dark:bg-brand-300" />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
