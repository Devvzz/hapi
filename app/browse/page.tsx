import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Countries, TopicRow } from "@/components/browse";
import { T } from "@/components/rich-text";
import { countryName } from "@/lib/countries";
import { programs } from "@/lib/data";
import { TOPICS, openIn } from "@/lib/site";

export const metadata: Metadata = {
  title: "All student opportunities by topic – Hapi",
  description: "Scholarships, hackathons, internships, exchanges and more for students, by topic, plus the universities in Hapi by country.",
  alternates: { canonical: "/browse" },
};

export default async function BrowsePage() {
  "use cache";
  cacheLife("days");
  const now = new Date();
  const byCountry = new Map<string, Set<string>>();
  for (const p of programs) byCountry.set(countryName(p.country), (byCountry.get(countryName(p.country)) ?? new Set()).add(p.university));
  const rows = [...byCountry].map(([country, unis]) => ({ country, unis: [...unis].sort() }));
  return (
    <div className="space-y-12 pt-4">
      <h1 className="text-5xl font-extrabold"><T k="browse.title" /></h1>
      <ul className="border-t-2 border-slate-900">
        {TOPICS.map((t) => <TopicRow key={t.slug} slug={t.slug} count={openIn(t, now).length} />)}
      </ul>
      <Countries rows={rows} />
    </div>
  );
}
