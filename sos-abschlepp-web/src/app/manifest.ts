import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SoS Abschlepp — Falschparker & Abschleppdienst Berlin",
    short_name: "SoS Abschlepp",
    description:
      "Privaten Parkplatz in Berlin in 60 Sekunden freiräumen lassen. 100 % kostenlos für Eigentümer & Hausverwaltungen.",
    start_url: "/app",
    display: "standalone",
    background_color: "#090d16",
    theme_color: "#f59e0b",
    orientation: "portrait",
    icons: [
      {
        src: "/sos-abschlepp-icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
