"use client";

import { useEffect, useRef } from "react";
import { useAccessibility } from "@/lib/accessibility";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

/**
 * Watches the incident feed. When a new incident appears it plays the alert
 * sound and, if the user granted permission, shows a system notification.
 * This is the single place where alerts are triggered, avoiding double sounds.
 */
export function AlertWatcher() {
  const { state } = useStore();
  const { settings, playAlert } = useAccessibility();
  const { t } = useI18n();
  const newestId = useRef<string | null>(null);
  const booted = useRef(false);

  useEffect(() => {
    const latest = [...state.incidents].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
    if (!latest) return;

    if (!booted.current) {
      booted.current = true;
      newestId.current = latest.id;
      return;
    }
    if (latest.id === newestId.current) return;
    newestId.current = latest.id;

    playAlert(latest.severity === "alta" ? "high" : "low");

    if (
      settings.systemNotifications &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        const notification = new Notification(t("notifications.newIncident"), {
          body: t("notifications.newIncidentBody", {
            title: latest.title,
            place: latest.place
          }),
          tag: latest.id,
          icon: "/icons/icon.svg",
          badge: "/icons/icon.svg"
        });
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      } catch {
        // The visual toast and in-app notifications still show the incident.
      }
    }
  }, [state.incidents, playAlert, settings.systemNotifications, t]);

  return null;
}
