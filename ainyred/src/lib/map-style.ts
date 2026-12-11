import type { StyleSpecification } from "maplibre-gl";

export function referenceStyle(satellite: boolean): StyleSpecification {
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
