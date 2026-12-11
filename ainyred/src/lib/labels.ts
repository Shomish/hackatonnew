import type {
  Incident,
  IncidentStatus,
  Severity,
  SubscriptionStatus,
  TransportStatus
} from "./types";

export type Tone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "premium"
  | "unverified";

export function incidentTone(status: IncidentStatus): Tone {
  switch (status) {
    case "resuelta":
      return "success";
    case "validada":
      return "danger";
    case "confirmada":
      return "warning";
    case "comunidad":
      return "warning";
    case "desactualizada":
      return "unverified";
    default:
      return "neutral";
  }
}

export function severityTone(severity: Severity): Tone {
  return severity === "alta" ? "danger" : severity === "media" ? "warning" : "success";
}

export function transportTone(status: TransportStatus): Tone {
  switch (status) {
    case "abierta":
      return "brand";
    case "con_ofertas":
      return "info";
    case "asignada":
      return "warning";
    case "en_curso":
      return "warning";
    case "entregada":
      return "success";
    default:
      return "unverified";
  }
}

export function subscriptionTone(status: SubscriptionStatus): Tone {
  switch (status) {
    case "activa":
      return "success";
    case "prueba":
      return "info";
    case "pendiente":
      return "warning";
    case "vencida":
      return "danger";
    default:
      return "neutral";
  }
}

export function incidentMapColor(incident: Incident): string {
  if (incident.status === "resuelta" || incident.type === "habilitada") return "#16A34A";
  if (incident.status === "pendiente" || incident.status === "desactualizada") return "#94A3B8";
  if (incident.status === "comunidad") return "#EAB308";
  if (incident.severity === "alta") return "#DC2626";
  return "#EAB308";
}

export function weatherMapColor(level: "amarillo" | "naranja" | "rojo") {
  return level === "rojo" ? "#DC2626" : level === "naranja" ? "#EA580C" : "#EAB308";
}
