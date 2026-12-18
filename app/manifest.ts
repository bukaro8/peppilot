import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PepPilot",
    short_name: "PepPilot",
    description: "Track peptide protocols, cycles, injections and health records.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f8f7fc",
    theme_color: "#312e81",
    icons: [
      { src: "/icons/vialy-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/vialy-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/vialy-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
