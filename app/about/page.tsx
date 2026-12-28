import type { Metadata } from "next";
import { AboutContent } from "@/components/about-content";
import { opportunities, programs } from "@/lib/data";

export const metadata: Metadata = { title: "About – Hapi", description: "Why Hapi exists, how it works, and who built it.", alternates: { canonical: "/about" } };

export default function AboutPage() {
  const universities = new Set(programs.map((p) => p.universityId)).size;
  const confirmed = opportunities.filter((o) => o.eligibility.nationality).length;
  return <AboutContent opportunities={opportunities.length} programmes={programs.length} universities={universities} confirmed={confirmed} />;
}
