import type { MetadataRoute } from "next";
import { enCA } from "@/lib/i18n/en-CA";

// Installable web app: opens full screen from the Home Screen (T21). The PNGs come from icon.svg (scripts/make-icons.mjs).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: enCA.app.name,
    short_name: enCA.app.name,
    description: enCA.app.description,
    lang: "en-CA",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F3F2EC",
    theme_color: "#1F6B47",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
