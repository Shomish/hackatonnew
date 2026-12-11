import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ainyred — Anticipar, comunicar, coordinar y crecer",
    short_name: "Ainyred",
    description:
      "Ecosistema digital para la comunicación, logística y crecimiento de las MYPE del Cusco.",
    start_url: "/app",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F1F5F9",
    theme_color: "#0A2A5E",
    lang: "es-PE",
    categories: ["business", "productivity", "navigation"],
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
    ],
    shortcuts: [
      { name: "Reportar incidencia", url: "/incidencias?nueva=1" },
      { name: "Solicitar transporte", url: "/transporte?nueva=1" },
      { name: "Mapa satelital", url: "/mapa" }
    ]
  };
}
