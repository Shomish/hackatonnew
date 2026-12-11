"use client";

import { useEffect, type ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { AccessibilityProvider } from "@/lib/accessibility";
import { StoreProvider } from "@/lib/store";
import { ToastProvider } from "@/components/ui/toast";
import { AlertWatcher } from "@/components/app/alert-watcher";

function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const timer = window.setTimeout(() => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // PWA caching is optional; failures do not affect the app.
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AccessibilityProvider>
          <StoreProvider>
            <ToastProvider>
              {children}
              <AlertWatcher />
              <ServiceWorker />
            </ToastProvider>
          </StoreProvider>
        </AccessibilityProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
