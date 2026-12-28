import type { MetadataRoute } from "next";

// Lets phones and computers install Hapi as an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Hapi: your next step",
    short_name: "Hapi",
    description: "Find opportunities you can really apply to, check universities and plan the real cost.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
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
