"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { referenceStyle } from "@/lib/map-style";
import { cn } from "@/lib/utils";

export interface NetworkNode {
  id: string;
  label: string;
  company: string;
  lat: number;
  lng: number;
  distanceKm: number;
  price: number;
  quantity: number;
  emoji: string;
}

function distanceLabel(distance: number) {
  return `${distance.toFixed(1)} km`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return map[char] ?? char;
  });
}

function FallbackNetwork({
  center,
  nodes
}: {
  center: { label: string; lat: number; lng: number; emoji: string };
  nodes: NetworkNode[];
}) {
  const width = 720;
  const height = 380;
  const cx = width / 2;
  const cy = height / 2;
  const positions = nodes.map((node, index) => {
    const angle = (Math.PI * 2 * index) / Math.max(nodes.length, 1) - Math.PI / 2;
    const radius = 120 + (index % 2) * 32;
    return {
      ...node,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius
    };
  });

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#eaf1fb] dark:bg-[#081b36]">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={center.label} className="h-full w-full">
        <defs>
          <pattern id="net-grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M30 0H0V30" fill="none" stroke="rgba(19,80,166,.12)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#net-grid)" />
        {positions.map((node) => (
          <g key={node.id}>
            <line
              x1={cx}
              y1={cy}
              x2={node.x}
              y2={node.y}
              stroke="#22D3EE"
              strokeWidth="2"
              strokeDasharray="6 5"
              opacity="0.8"
            />
            <rect
              x={(cx + node.x) / 2 - 25}
              y={(cy + node.y) / 2 - 9}
              width="50"
              height="18"
              rx="9"
              fill="#ffffff"
              stroke="#C7DDFB"
            />
            <text
              x={(cx + node.x) / 2}
              y={(cy + node.y) / 2 + 3}
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#1350A6"
            >
              {distanceLabel(node.distanceKm)}
            </text>
            <circle cx={node.x} cy={node.y} r="17" fill="#1350A6" stroke="#ffffff" strokeWidth="2" />
            <text x={node.x} y={node.y + 4} textAnchor="middle" fontSize="13">
              {node.emoji}
            </text>
            <text x={node.x} y={node.y + 30} textAnchor="middle" fontSize="9" fontWeight="700" fill="#0F172A">
              {node.label.length > 22 ? `${node.label.slice(0, 22)}…` : node.label}
            </text>
          </g>
        ))}
        <circle cx={cx} cy={cy} r="46" fill="#0A2A5E" opacity="0.12" />
        <circle cx={cx} cy={cy} r="31" fill="#0A2A5E" stroke="#22D3EE" strokeWidth="3" />
        <text x={cx} y={cy + 7} textAnchor="middle" fontSize="23">
          {center.emoji}
        </text>
        <rect x={cx - 74} y={cy + 38} width="148" height="22" rx="11" fill="#0A2A5E" />
        <text x={cx} y={cy + 53} textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">
          {center.label.length > 24 ? `${center.label.slice(0, 24)}…` : center.label}
        </text>
      </svg>
      <div className="absolute bottom-2 left-2 rounded-md bg-white/85 px-1.5 py-1 text-[0.55rem] font-semibold text-slate-600 shadow-sm">
        Vista esquemática de respaldo · distancias referenciales
      </div>
    </div>
  );
}

export function SupplyNetworkMap({
  center,
  nodes,
  satellite,
  height = "h-[470px]",
  className
}: {
  center: { label: string; lat: number; lng: number; emoji: string };
  nodes: NetworkNode[];
  satellite: boolean;
  height?: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setFailed(false);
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
      if (!loaded && !cancelled) setFailed(true);
    }, 12000);

    (async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled || !containerRef.current) return;
      map = new maplibregl.Map({
        container: containerRef.current,
        style: referenceStyle(satellite),
        center: [center.lng, center.lat],
        zoom: 7.2,
        attributionControl: { compact: false }
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");

      map.on("load", () => {
        loaded = true;
        window.clearTimeout(failTimer);
        setReady(true);

        const coordinates = nodes.map((node) => [node.lng, node.lat]);
        const source: GeoJSON.FeatureCollection = {
          type: "FeatureCollection",
          features: nodes.map((node) => ({
            type: "Feature",
            properties: { id: node.id },
            geometry: {
              type: "LineString",
              coordinates: [
                [center.lng, center.lat],
                [node.lng, node.lat]
              ]
            }
          }))
        };
        map!.addSource("network-lines", { type: "geojson", data: source });
        map!.addLayer({
          id: "network-lines",
          type: "line",
          source: "network-lines",
          paint: {
            "line-color": "#22D3EE",
            "line-width": 1.8,
            "line-opacity": 0.9,
            "line-dasharray": [2, 2]
          }
        });

        const centerElement = document.createElement("div");
        centerElement.style.width = "46px";
        centerElement.style.height = "46px";
        centerElement.style.borderRadius = "9999px";
        centerElement.style.border = "3px solid #22D3EE";
        centerElement.style.background = "#0A2A5E";
        centerElement.style.color = "#fff";
        centerElement.style.display = "grid";
        centerElement.style.placeItems = "center";
        centerElement.style.fontSize = "22px";
        centerElement.style.boxShadow = "0 4px 14px rgba(0,0,0,.35)";
        centerElement.textContent = center.emoji;
        markers.push(
          new maplibregl.Marker({ element: centerElement })
            .setLngLat([center.lng, center.lat])
            .setPopup(
              new maplibregl.Popup({ offset: 24 }).setHTML(
                `<strong>${escapeHtml(center.label)}</strong><br/><span style="font-size:12px">${t("network.central")}</span>`
              )
            )
            .addTo(map!)
        );

        const centerLabel = document.createElement("div");
        centerLabel.style.background = "#0A2A5E";
        centerLabel.style.color = "#fff";
        centerLabel.style.padding = "3px 7px";
        centerLabel.style.borderRadius = "8px";
        centerLabel.style.fontSize = "10px";
        centerLabel.style.fontWeight = "700";
        centerLabel.style.whiteSpace = "nowrap";
        centerLabel.textContent = t("network.central");
        markers.push(
          new maplibregl.Marker({ element: centerLabel, anchor: "top", offset: [0, 26] })
            .setLngLat([center.lng, center.lat])
            .addTo(map!)
        );

        nodes.forEach((node) => {
          const element = document.createElement("button");
          element.type = "button";
          element.setAttribute("aria-label", `${node.label} · ${node.company}`);
          element.style.width = "34px";
          element.style.height = "34px";
          element.style.borderRadius = "9999px";
          element.style.border = "2px solid #FFFFFF";
          element.style.background = "#1350A6";
          element.style.color = "#FFFFFF";
          element.style.display = "grid";
          element.style.placeItems = "center";
          element.style.fontSize = "15px";
          element.style.boxShadow = "0 3px 8px rgba(0,0,0,.35)";
          element.style.cursor = "pointer";
          element.textContent = node.emoji;
          markers.push(
            new maplibregl.Marker({ element })
              .setLngLat([node.lng, node.lat])
              .setPopup(
                new maplibregl.Popup({ offset: 18 }).setHTML(
                  `<strong>${escapeHtml(node.label)}</strong><br/><span style="font-size:12px">${escapeHtml(node.company)}</span><br/><span style="font-size:12px">S/ ${node.price.toFixed(2)} · ${node.quantity} u.</span>`
                )
              )
              .addTo(map!)
          );

          const companyLabel = document.createElement("div");
          companyLabel.style.background = "rgba(255,255,255,.94)";
          companyLabel.style.border = "1px solid #C7DDFB";
          companyLabel.style.color = "#0F172A";
          companyLabel.style.padding = "2px 5px";
          companyLabel.style.borderRadius = "7px";
          companyLabel.style.fontSize = "9px";
          companyLabel.style.fontWeight = "700";
          companyLabel.style.maxWidth = "110px";
          companyLabel.style.overflow = "hidden";
          companyLabel.style.textOverflow = "ellipsis";
          companyLabel.style.whiteSpace = "nowrap";
          companyLabel.textContent = node.company;
          markers.push(
            new maplibregl.Marker({ element: companyLabel, anchor: "top", offset: [0, 20] })
              .setLngLat([node.lng, node.lat])
              .addTo(map!)
          );

          const label = document.createElement("div");
          label.style.background = "rgba(255,255,255,.92)";
          label.style.border = "1px solid #C7DDFB";
          label.style.color = "#0A2A5E";
          label.style.padding = "2px 5px";
          label.style.borderRadius = "7px";
          label.style.fontSize = "9px";
          label.style.fontWeight = "700";
          label.style.whiteSpace = "nowrap";
          label.textContent = distanceLabel(node.distanceKm);
          markers.push(
            new maplibregl.Marker({
              element: label,
              anchor: "center",
              offset: [0, 0]
            })
              .setLngLat([(center.lng + node.lng) / 2, (center.lat + node.lat) / 2])
              .addTo(map!)
          );
        });

        if (coordinates.length) {
          const bounds = new maplibregl.LngLatBounds([center.lng, center.lat], [center.lng, center.lat]);
          coordinates.forEach((coordinate) => bounds.extend(coordinate as [number, number]));
          map!.fitBounds(bounds, { padding: 70, maxZoom: 10.5, duration: 600 });
        }
      });

      map.on("error", () => {
        if (!loaded) {
          window.clearTimeout(failTimer);
          setFailed(true);
        }
      });
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(failTimer);
      markers.forEach((marker) => marker.remove());
      map?.remove();
    };
  }, [center.lat, center.lng, center.emoji, center.label, nodes, satellite, t]);

  if (failed) {
    return (
      <div className={cn("overflow-hidden rounded-2xl border border-line dark:border-white/10", height, className)}>
        <FallbackNetwork center={center} nodes={nodes} />
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-line dark:border-white/10", height, className)}>
      <div ref={containerRef} className="h-full w-full" aria-label={t("network.mapTitle")} />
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
