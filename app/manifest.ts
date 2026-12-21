import type { MetadataRoute } from "next";

// Lets phones and computers install Hapi as an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Hapi: your next step abroad",
    short_name: "Hapi",
    description: "Find opportunities abroad you can really apply to, check universities and plan the real cost.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f5f0",
    theme_color: "#f7f5f0",
    categories: ["education"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Opportunities", url: "/opportunities" },
      { name: "My plan", url: "/plan" },
    ],
  };
}
