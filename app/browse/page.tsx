import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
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
  return (
    <div className="space-y-12 pt-4">
      <h1 className="text-5xl font-extrabold">All opportunities by topic</h1>
      <ul className="border-t-2 border-slate-900">
        {TOPICS.map((t) => (
          <li key={t.slug} className="border-b border-slate-200 py-4">
            <Link href={`/browse/${t.slug}`} className="text-xl font-bold hover:text-teal-700 hover:underline">{t.title}</Link>
            <p className="text-slate-600">{t.text} {openIn(t, now).length} open now.</p>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="text-3xl font-extrabold">Universities by country</h2>
        <p className="mt-2 text-slate-700">
          Fees, entry tests and dates for each are on the <Link href="/universities" className="text-teal-700 underline">universities page</Link>.
        </p>
        <dl className="mt-5 border-t-2 border-slate-900">
          {[...byCountry].sort((a, b) => a[0].localeCompare(b[0])).map(([country, unis]) => (
            <div key={country} className="grid gap-x-8 border-b border-slate-200 py-3 md:grid-cols-[12rem_minmax(0,1fr)]">
              <dt className="font-bold">{country}</dt>
              <dd className="text-slate-700">{[...unis].sort().join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
