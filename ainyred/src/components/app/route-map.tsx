"use client";

import { useEffect, useRef, useState } from "react";
import type { StyleSpecification } from "maplibre-gl";
import type { Driver, Incident, WeatherAlert } from "@/lib/types";
import { MAP_BOUNDS, PLACES } from "@/lib/geo";
import { incidentMapColor, weatherMapColor } from "@/lib/labels";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type MapLayer =
  | "roads"
  | "satellite"
  | "rain"
  | "relief"
  | "slope"
  | "landslide"
  | "incidents"
  | "weather"
  | "drivers"
  | "alternatives";

export const DEFAULT_LAYERS: Record<MapLayer, boolean> = {
  roads: true,
  satellite: false,
  rain: true,
  relief: true,
  slope: false,
  landslide: true,
  incidents: true,
  weather: true,
  drivers: true,
  alternatives: true
};

const ROAD_LINKS: [string, string][] = [
  ["Cusco", "San Jerónimo"],
  ["Cusco", "Saylla"],
  ["Cusco", "Pisac"],
  ["Pisac", "Calca"],
  ["Calca", "Urubamba"],
  ["Chinchero", "Urubamba"],
  ["Cusco", "Chinchero"],
  ["Urubamba", "Ollantaytambo"],
  ["Ollantaytambo", "Machupicchu Pueblo"],
  ["Cusco", "Urcos"],
  ["Urcos", "Sicuani"],
  ["Urcos", "Quispicanchi"],
  ["Quispicanchi", "Paucartambo"],
  ["Quillabamba", "Santa Teresa"],
  ["Santa Teresa", "Machupicchu Pueblo"],
  ["Quillabamba", "Urcos"],
  ["Cusco", "Acomayo"]
];

const MAIN_PLACES = ["Cusco", "Urubamba", "Ollantaytambo", "Quillabamba", "Pisac", "Sicuani", "Santa Teresa"];
const LABEL_PLACES = ["Cusco", "Pisac", "Urubamba", "Quillabamba", "Sicuani", "Santa Teresa"];

function project(lat: number, lng: number) {
  const x = 6 + ((lng - MAP_BOUNDS.west) / (MAP_BOUNDS.east - MAP_BOUNDS.west)) * 88;
  const y = 6 + ((MAP_BOUNDS.north - lat) / (MAP_BOUNDS.north - MAP_BOUNDS.south)) * 88;
  return { x, y };
}

function place(name: string) {
  return PLACES.find((item) => item.name === name) ?? PLACES[0];
}

function referenceStyle(satellite: boolean): StyleSpecification {
  if (satellite) {
    return {
      version: 8,
      sources: {
        satellite: {
          type: "raster",
          tiles: [
            "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          ],
          tileSize: 256,
          maxzoom: 18,
          attribution: "Imágenes de referencia © Esri, Maxar, Earthstar Geographics"
        },
        places: {
          type: "raster",
          tiles: [
            "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          ],
          tileSize: 256,
          maxzoom: 18,
          attribution: "Etiquetas © Esri"
        }
      },
      layers: [
        { id: "satellite", type: "raster", source: "satellite" },
        { id: "satellite-labels", type: "raster", source: "places" }
      ]
    };
  }
  return {
    version: 8,
    sources: {
      streets: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 19,
        attribution: "© OpenStreetMap contributors"
      }
    },
    layers: [{ id: "streets", type: "raster", source: "streets" }]
  };
}

function LiveMap({
  incidents,
  weather,
  drivers,
  layers,
  onIncidentClick,
  satellite,
  onFail
}: {
  incidents: Incident[];
  weather: WeatherAlert[];
  drivers: Driver[];
  layers: Record<MapLayer, boolean>;
  onIncidentClick?: (incident: Incident) => void;
  satellite: boolean;
  onFail: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onFailRef = useRef(onFail);
  const onIncidentRef = useRef(onIncidentClick);
  onFailRef.current = onFail;
  onIncidentRef.current = onIncidentClick;
  const { t } = useI18n();
  const [ready, setReady] = useState(false);
  const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL;

  useEffect(() => {
    setReady(false);
    if (!containerRef.current) return;
    let map: import("maplibre-gl").Map | undefined;
    let cancelled = false;
    let loaded = false;
    const markers: import("maplibre-gl").Marker[] = [];

    if (!document.getElementById("maplibre-css")) {
      const link = document.createElement("link");
      link.id = "maplibre-css";
      link.rel = "stylesheet";
      link.href = "/vendor/maplibre-gl.css";
      document.head.appendChild(link);
    }

    const failTimer = window.setTimeout(() => {
      if (!loaded && !cancelled) onFailRef.current();
    }, 12000);

    (async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled || !containerRef.current) return;
      map = new maplibregl.Map({
        container: containerRef.current,
        style: styleUrl || referenceStyle(satellite),
        center: [-72.1, -13.5],
        zoom: 7.2,
        attributionControl: { compact: false }
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
      map.on("load", () => {
        loaded = true;
        window.clearTimeout(failTimer);
        setReady(true);
        if (layers.incidents) {
          incidents.forEach((incident) => {
            const element = document.createElement("button");
            element.type = "button";
            element.setAttribute("aria-label", incident.title);
            element.style.width = "18px";
            element.style.height = "18px";
            element.style.borderRadius = "9999px";
            element.style.border = "2px solid #FFFFFF";
            element.style.boxShadow = "0 2px 6px rgba(0,0,0,.35)";
            element.style.background = incidentMapColor(incident);
            element.style.cursor = "pointer";
            if (onIncidentRef.current) {
              element.addEventListener("click", () => onIncidentRef.current?.(incident));
            }
            const marker = new maplibregl.Marker({ element })
              .setLngLat([incident.lng, incident.lat])
              .setPopup(
                new maplibregl.Popup({ offset: 12 }).setHTML(
                  `<strong>${incident.title}</strong><br/><span style="font-size:12px">${incident.place}</span>`
                )
              )
              .addTo(map!);
            markers.push(marker);
          });
        }
        if (layers.weather) {
          weather.forEach((alert) => {
            const element = document.createElement("div");
            element.setAttribute("aria-label", alert.title);
            element.style.width = "22px";
            element.style.height = "22px";
            element.style.borderRadius = "9999px";
            element.style.border = "2px solid #FFFFFF";
            element.style.background = weatherMapColor(alert.level);
            element.style.color = "#FFFFFF";
            element.style.display = "grid";
            element.style.placeItems = "center";
            element.style.fontSize = "12px";
            element.style.fontWeight = "700";
            element.style.boxShadow = "0 2px 6px rgba(0,0,0,.35)";
            element.textContent = "!";
            markers.push(
              new maplibregl.Marker({ element })
                .setLngLat([alert.lng, alert.lat])
                .setPopup(
                  new maplibregl.Popup({ offset: 12 }).setHTML(
                    `<strong>${alert.title}</strong><br/><span style="font-size:12px">${alert.area} · ${alert.source}</span>`
                  )
                )
                .addTo(map!)
            );
          });
        }
        if (layers.drivers) {
          drivers
            .filter((driver) => driver.available)
            .forEach((driver) => {
              const element = document.createElement("div");
              element.setAttribute("aria-label", driver.name);
              element.style.width = "12px";
              element.style.height = "12px";
              element.style.borderRadius = "9999px";
              element.style.border = "2px solid #FFFFFF";
              element.style.background = "#1350A6";
              element.style.boxShadow = "0 1px 4px rgba(0,0,0,.3)";
              markers.push(
                new maplibregl.Marker({ element })
                  .setLngLat([driver.lng, driver.lat])
                  .setPopup(
                    new maplibregl.Popup({ offset: 10 }).setHTML(
                      `<strong>${driver.name}</strong><br/><span style="font-size:12px">${driver.company}</span>`
                    )
                  )
                  .addTo(map!)
              );
            });
        }
      });
      map.on("error", () => {
        if (!loaded) {
          window.clearTimeout(failTimer);
          onFailRef.current();
        }
      });
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(failTimer);
      markers.forEach((marker) => marker.remove());
      map?.remove();
    };
  }, [incidents, weather, drivers, layers, satellite, styleUrl]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" aria-label={t("map.title")} />
      {!ready ? (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 dark:bg-navy-900">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700" />
            <p className="mt-2 text-xs text-muted dark:text-slate-400">{t("state.loading")}</p>
          </div>
        </div>
      ) : null}
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/90 px-2 py-1 text-[0.6rem] font-semibold text-slate-700 shadow-sm">
        {satellite ? t("map.sourceSatellite") : t("map.sourceStreets")} · {t("state.demoData")}
      </div>
    </div>
  );
}

export function RouteMap({
  incidents,
  weather,
  drivers,
  layers = DEFAULT_LAYERS,
  height = "h-[340px]",
  className,
  onIncidentClick,
  selectedIncidentId,
  compact = false,
  live = false
}: {
  incidents: Incident[];
  weather: WeatherAlert[];
  drivers: Driver[];
  layers?: Record<MapLayer, boolean>;
  height?: string;
  className?: string;
  onIncidentClick?: (incident: Incident) => void;
  selectedIncidentId?: string;
  compact?: boolean;
  live?: boolean;
}) {
  const { t } = useI18n();
  const [liveFailed, setLiveFailed] = useState(false);

  if (live && !liveFailed) {
    return (
      <div className={cn("overflow-hidden rounded-2xl border border-line dark:border-white/10", height, className)}>
        <LiveMap
          incidents={incidents}
          weather={weather}
          drivers={drivers}
          layers={layers}
          onIncidentClick={onIncidentClick}
          satellite={layers.satellite}
          onFail={() => setLiveFailed(true)}
        />
      </div>
    );
  }

  const satellite = layers.satellite;
  const bg = satellite ? "#0B2144" : "#EAF1FB";
  const roadCasing = satellite ? "#58769A" : "#C3D4EA";
  const roadFill = satellite ? "#EAF2FC" : "#FFFFFF";
  const placeLabel = satellite ? "#F1F5F9" : "#475569";
  const placeDot = satellite ? "#D1FAE5" : "#64748B";
  const canInteract = Boolean(onIncidentClick);
  const visiblePlaces = compact
    ? PLACES.filter((item) => MAIN_PLACES.slice(0, 5).includes(item.name))
    : PLACES;

  return (
    <div className={cn("map-grid relative overflow-hidden rounded-2xl border border-line dark:border-white/10", height, className)}>
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label={t("map.schematic")}
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="rm-grid" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M6 0H0V6" fill="none" stroke={satellite ? "#FFFFFF" : "#0A2A5E"} strokeOpacity="0.06" strokeWidth="0.2" />
          </pattern>
          <pattern id="rm-hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="2.4" stroke="#DC2626" strokeOpacity="0.28" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="100" height="100" fill={bg} />
        <rect width="100" height="100" fill="url(#rm-grid)" />

        {layers.relief ? (
          <g aria-hidden="true">
            <ellipse cx="30" cy="52" rx="30" ry="20" fill={satellite ? "#12325C" : "#DFEAF9"} opacity="0.85" />
            <ellipse cx="62" cy="36" rx="24" ry="18" fill={satellite ? "#153A68" : "#D8E6F8"} opacity="0.8" />
            <ellipse cx="46" cy="78" rx="34" ry="16" fill={satellite ? "#102C52" : "#E2ECFA"} opacity="0.8" />
            <path d="M8 44 C 22 38, 30 30, 44 34 S 66 26, 78 32" fill="none" stroke={satellite ? "#3C5E8A" : "#B9CBE6"} strokeWidth="0.35" />
            <path d="M12 52 C 26 46, 34 40, 48 42 S 68 36, 82 40" fill="none" stroke={satellite ? "#3C5E8A" : "#B9CBE6"} strokeWidth="0.3" />
            <path d="M18 82 C 32 74, 44 74, 56 78 S 74 74, 86 78" fill="none" stroke={satellite ? "#3C5E8A" : "#B9CBE6"} strokeWidth="0.3" />
          </g>
        ) : null}

        {layers.slope ? (
          <g aria-hidden="true" fill="url(#rm-hatch)" opacity="0.7">
            <polygon points="18,28 34,22 38,40 24,46" />
            <polygon points="58,58 74,52 80,70 66,76" />
          </g>
        ) : null}

        {layers.landslide ? (
          <g aria-hidden="true">
            <polygon points="52,18 62,14 68,26 58,30" fill="url(#rm-hatch)" stroke="#F59E0B" strokeOpacity="0.35" strokeWidth="0.3" />
            <polygon points="66,62 78,58 84,72 70,76" fill="url(#rm-hatch)" stroke="#F59E0B" strokeOpacity="0.35" strokeWidth="0.3" />
          </g>
        ) : null}

        {layers.rain
          ? weather.map((alert) => {
              const point = project(alert.lat, alert.lng);
              return (
                <circle
                  key={`rain-${alert.id}`}
                  cx={point.x}
                  cy={point.y}
                  r="6"
                  fill="#2563EB"
                  fillOpacity="0.12"
                  stroke="#2563EB"
                  strokeOpacity="0.3"
                  strokeWidth="0.25"
                  strokeDasharray="0.8 0.8"
                />
              );
            })
          : null}

        {layers.roads || layers.alternatives ? (
          <g aria-hidden="true" fill="none" strokeLinecap="round">
            {ROAD_LINKS.slice(0, layers.alternatives ? ROAD_LINKS.length : 12).map(([from, to], index) => {
              const a = project(place(from).lat, place(from).lng);
              const b = project(place(to).lat, place(to).lng);
              const offset = ((index % 5) - 2) * 1.2;
              const midX = (a.x + b.x) / 2 + offset;
              const midY = (a.y + b.y) / 2 - offset;
              const path = `M${a.x} ${a.y} Q${midX} ${midY} ${b.x} ${b.y}`;
              const alternate = layers.alternatives && index > 11;
              return (
                <g key={`${from}-${to}`}>
                  <path d={path} stroke={roadCasing} strokeWidth={alternate ? 1.1 : 2.6} opacity={alternate ? 0.9 : 1} />
                  <path
                    d={path}
                    stroke={roadFill}
                    strokeWidth={alternate ? 0.55 : 1.7}
                    strokeDasharray={alternate ? "1.4 1.6" : undefined}
                    opacity={alternate ? 0.9 : 1}
                  />
                </g>
              );
            })}
          </g>
        ) : null}

        <g aria-hidden="true">
          {visiblePlaces.map((item) => {
            const point = project(item.lat, item.lng);
            const isMain = MAIN_PLACES.includes(item.name);
            const showLabel = compact ? LABEL_PLACES.slice(0, 4).includes(item.name) : LABEL_PLACES.includes(item.name);
            return (
              <g key={item.name}>
                <circle cx={point.x} cy={point.y} r={isMain ? 0.75 : 0.5} fill={placeDot} />
                {showLabel ? (
                  <text
                    x={point.x + 1.4}
                    y={point.y + 0.6}
                    fontSize="1.9"
                    fontWeight="600"
                    fill={placeLabel}
                    stroke={satellite ? "#0B2144" : "#EAF1FB"}
                    strokeWidth="0.45"
                    paintOrder="stroke"
                  >
                    {item.name}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>

        {layers.drivers
          ? drivers
              .filter((driver) => driver.available)
              .slice(0, compact ? 8 : 20)
              .map((driver) => {
                const point = project(driver.lat, driver.lng);
                return (
                  <g key={`driver-${driver.id}`} aria-hidden="true">
                    <circle cx={point.x} cy={point.y} r="1.5" fill="#1350A6" stroke="#FFFFFF" strokeWidth="0.5" />
                  </g>
                );
              })
          : null}

        {layers.weather
          ? weather.map((alert) => {
              const point = project(alert.lat, alert.lng);
              const color = weatherMapColor(alert.level);
              return (
                <g key={alert.id}>
                  <title>{`${alert.title} · ${alert.source}`}</title>
                  <path
                    d={`M${point.x} ${point.y - 3.4} L${point.x + 3.1} ${point.y + 1.8} L${point.x - 3.1} ${point.y + 1.8} Z`}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth="0.5"
                  />
                  <text x={point.x} y={point.y + 1.3} textAnchor="middle" fontSize="2.2" fontWeight="700" fill="#FFFFFF">
                    !
                  </text>
                </g>
              );
            })
          : null}

        {layers.incidents
          ? [...incidents]
              .sort((a, b) => (a.status === "resuelta" ? -1 : 0) - (b.status === "resuelta" ? -1 : 0))
              .map((incident) => {
                const point = project(incident.lat, incident.lng);
                const color = incidentMapColor(incident);
                const selected = selectedIncidentId === incident.id;
                const verified = incident.status === "validada" || incident.status === "confirmada";
                const label = `${incident.title} · ${t("incidents.status." + incident.status)}`;
                return (
                  <g
                    key={incident.id}
                    role={canInteract ? "button" : undefined}
                    tabIndex={canInteract ? 0 : undefined}
                    aria-label={canInteract ? label : undefined}
                    onClick={canInteract ? () => onIncidentClick?.(incident) : undefined}
                    onKeyDown={
                      canInteract
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onIncidentClick?.(incident);
                            }
                          }
                        : undefined
                    }
                    className={canInteract ? "cursor-pointer focus-visible:outline-none" : undefined}
                  >
                    <title>{label}</title>
                    {verified ? (
                      <circle cx={point.x} cy={point.y} r="3.5" fill="none" stroke={color} strokeWidth="0.45" strokeDasharray="0.9 0.7" />
                    ) : null}
                    {selected ? (
                      <circle cx={point.x} cy={point.y} r="4.6" fill="none" stroke="#0A2A5E" strokeWidth="0.8" />
                    ) : null}
                    <circle cx={point.x} cy={point.y} r="2.1" fill={color} stroke="#FFFFFF" strokeWidth="0.6" />
                    <circle cx={point.x} cy={point.y} r="0.7" fill="#FFFFFF" fillOpacity="0.9" />
                  </g>
                );
              })
          : null}
      </svg>

      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
        <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-[0.58rem] font-bold uppercase tracking-wider text-slate-600 shadow-sm">
          {satellite ? t("map.layer.satellite") : t("map.schematicBadge")}
        </span>
        <span className="rounded-md bg-brand-900/85 px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-wider text-white">
          {t("common.demo")}
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-2 rounded-md bg-white/85 px-2 py-1 text-[0.55rem] font-medium text-slate-600 shadow-sm">
        <span>0</span>
        <span className="h-0.5 w-8 bg-slate-500" />
        <span>40 km</span>
      </div>
      <div className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-white/85 px-1.5 py-1 text-[0.55rem] font-semibold text-slate-600 shadow-sm">
        OSM · NASA GPM · SRTM · DEMO
      </div>
      <div className="pointer-events-none absolute right-2 top-10 flex h-7 w-7 flex-col items-center justify-center rounded-full bg-white/85 text-[0.55rem] font-bold text-slate-700 shadow-sm">
        <span>N</span>
        <span aria-hidden="true" className="-mt-0.5 h-0 w-0 border-x-[3px] border-b-[5px] border-x-transparent border-b-slate-700" />
      </div>
    </div>
  );
}

