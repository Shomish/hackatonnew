import type { Incident } from "./types";

export interface CompletenessResult {
  score: number;
  total: number;
  present: number;
  missing: string[];
}

const CHECKS: { key: string; labelKey: string; test: (incident: Incident) => boolean }[] = [
  { key: "type", labelKey: "incidents.type", test: (incident) => Boolean(incident.type) },
  { key: "description", labelKey: "incidents.description", test: (incident) => incident.description.trim().length >= 8 },
  { key: "route", labelKey: "incidents.route", test: (incident) => Boolean(incident.route) },
  { key: "place", labelKey: "incidents.place", test: (incident) => Boolean(incident.place) },
  { key: "gps", labelKey: "incidents.gps", test: (incident) => Number.isFinite(incident.lat) && Number.isFinite(incident.lng) },
  { key: "photo", labelKey: "incidents.photo", test: (incident) => Boolean(incident.photoUrl) },
  { key: "severity", labelKey: "incidents.severity", test: (incident) => Boolean(incident.severity) },
  { key: "confirmed", labelKey: "incidents.confirmComplete", test: (incident) => Boolean(incident.confirmedComplete) }
];

export function incidentCompleteness(incident: Incident): CompletenessResult {
  const evaluated = CHECKS.map((check) => ({ ...check, ok: check.test(incident) }));
  const present = evaluated.filter((check) => check.ok).length;
  return {
    score: Math.round((present / evaluated.length) * 100),
    total: evaluated.length,
    present,
    missing: evaluated.filter((check) => !check.ok).map((check) => check.labelKey)
  };
}

export function buildWhatsappText(incident: Incident) {
  const lines = [
    `🚨 Ainyred · ${incident.title}`,
    `Tipo: ${incident.type} · Gravedad: ${incident.severity}`,
    `Ruta: ${incident.route}`,
    `Lugar: ${incident.place}`,
    `Coordenadas: ${incident.lat.toFixed(5)}, ${incident.lng.toFixed(5)}`,
    `Estado: ${incident.status}`,
    "",
    incident.description,
    "",
    "Reporte compartido desde Ainyred (demo)."
  ];
  return lines.join("\n");
}

export function whatsappShareUrl(text: string, phone?: string) {
  const target = phone ? phone.replace(/[^\d]/g, "") : "";
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}
