import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Every search engine and AI assistant may read Hapi, only not the internal API.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE}/sitemap.xml` };
}
