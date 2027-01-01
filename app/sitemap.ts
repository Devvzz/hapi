import type { MetadataRoute } from "next";
import { opportunities } from "@/lib/data";
import { SITE, TOPICS } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["", "/browse", "/opportunities", "/universities", "/coach", "/premium", "/about", "/submit", "/stats", "/privacy"].map((p) => ({ url: SITE + p })),
    ...TOPICS.map((t) => ({ url: `${SITE}/browse/${t.slug}` })),
    ...opportunities.map((o) => ({ url: `${SITE}/opportunities/${o.id}`, lastModified: o.lastChecked })),
  ];
}
