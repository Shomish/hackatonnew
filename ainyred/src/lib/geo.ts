import type { SectorId } from "./types";

export interface Place {
  name: string;
  province: string;
  lat: number;
  lng: number;
  sectorFocus: SectorId;
}

export const PLACES: Place[] = [
  { name: "Cusco", province: "Cusco", lat: -13.5319, lng: -71.9675, sectorFocus: "turismo" },
  { name: "San Jerónimo", province: "Cusco", lat: -13.5414, lng: -71.8908, sectorFocus: "agroindustria" },
  { name: "Saylla", province: "Cusco", lat: -13.5706, lng: -71.8344, sectorFocus: "agroindustria" },
  { name: "Urubamba", province: "Urubamba", lat: -13.3042, lng: -72.1161, sectorFocus: "turismo" },
  { name: "Ollantaytambo", province: "Urubamba", lat: -13.2586, lng: -72.2636, sectorFocus: "turismo" },
  { name: "Chinchero", province: "Urubamba", lat: -13.3926, lng: -72.0494, sectorFocus: "textil" },
  { name: "Calca", province: "Calca", lat: -13.3333, lng: -71.9667, sectorFocus: "agroindustria" },
  { name: "Pisac", province: "Calca", lat: -13.4222, lng: -71.8483, sectorFocus: "turismo" },
  { name: "Quispicanchi", province: "Quispicanchi", lat: -13.5886, lng: -71.6028, sectorFocus: "agroindustria" },
  { name: "Urcos", province: "Quispicanchi", lat: -13.6869, lng: -71.6225, sectorFocus: "agroindustria" },
  { name: "Quillabamba", province: "La Convención", lat: -12.8633, lng: -72.6931, sectorFocus: "agroindustria" },
  { name: "Santa Teresa", province: "La Convención", lat: -13.1297, lng: -72.5942, sectorFocus: "turismo" },
  { name: "Machupicchu Pueblo", province: "Urubamba", lat: -13.1548, lng: -72.5255, sectorFocus: "turismo" },
  { name: "Paucartambo", province: "Paucartambo", lat: -13.3167, lng: -71.5917, sectorFocus: "textil" },
  { name: "Acomayo", province: "Acomayo", lat: -13.9186, lng: -71.6842, sectorFocus: "agroindustria" },
  { name: "Sicuani", province: "Canchis", lat: -14.2694, lng: -71.2261, sectorFocus: "agroindustria" }
];

export const ROUTES = [
  { id: "r1", name: "Cusco → Urubamba", km: 72, risk: "media" },
  { id: "r2", name: "Cusco → Quillabamba", km: 221, risk: "alta" },
  { id: "r3", name: "Cusco → Sicuani", km: 139, risk: "media" },
  { id: "r4", name: "Urubamba → Ollantaytambo", km: 28, risk: "baja" },
  { id: "r5", name: "Cusco → Pisac", km: 33, risk: "baja" },
  { id: "r6", name: "Quillabamba → Santa Teresa", km: 62, risk: "alta" },
  { id: "r7", name: "Cusco → Paucartambo", km: 108, risk: "media" }
];

export const SECTOR_LABEL_KEYS: Record<SectorId, string> = {
  turismo: "sector.turismo",
  agroindustria: "sector.agroindustria",
  textil: "sector.textil"
};

export function placeByName(name: string): Place {
  return PLACES.find((p) => p.name === name) ?? PLACES[0];
}

export function findRouteDistance(origin: string, destination: string) {
  const known = ROUTES.find((route) => {
    const [from, to] = route.name.split(" → ");
    return (
      (from === origin && to === destination) ||
      (from === destination && to === origin)
    );
  });
  if (known) return known.km;

  const a = placeByName(origin);
  const b = placeByName(destination);
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const direct = 2 * R * Math.asin(Math.sqrt(h));
  return Math.round(direct * 1.32 * 10) / 10;
}

export const MAP_BOUNDS = {
  north: -12.75,
  south: -14.45,
  west: -73.1,
  east: -71.0
};
