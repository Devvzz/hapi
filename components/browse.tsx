"use client";

import Link from "next/link";
import { formatDate } from "@/lib/dates";
import { countryLabel, placeLabel, titleLabel, tr } from "@/lib/i18n";
import { deadlineLabel } from "@/lib/labels";
import { useOpportunityTexts } from "@/lib/opportunity-texts";
import { TOPICS, costText } from "@/lib/site";
import type { Opportunity } from "@/lib/types";
import { trx } from "./rich-text";

// The topic pages in the chosen language. The server sends them in English, so search engines can read them.

export function TopicRow({ slug, count }: { slug: string; count: number }) {
  const t = TOPICS.find((x) => x.slug === slug)!;
  return (
    <li className="border-b border-slate-200 py-4">
      <Link href={`/browse/${slug}`} className="text-xl font-bold hover:text-teal-700 hover:underline">{t.title}</Link>
      <p className="text-slate-600">{t.text} {tr("browse.openNow", { count })}</p>
    </li>
  );
}

export function Countries({ rows }: { rows: { country: string; unis: string[] }[] }) {
  return (
    <section>
      <h2 className="text-3xl font-extrabold">{tr("browse.byCountry")}</h2>
      <p className="mt-2 text-slate-700">
        {trx("browse.feesLine", { link: (c) => <Link href="/universities" className="text-teal-700 underline">{c}</Link> })}
      </p>
      <dl className="mt-5 border-t-2 border-slate-900">
        {rows.map((r) => ({ ...r, name: countryLabel(r.country) })).sort((a, b) => a.name.localeCompare(b.name)).map((r) => (
          <div key={r.country} className="grid gap-x-8 border-b border-slate-200 py-3 md:grid-cols-[12rem_minmax(0,1fr)]">
            <dt className="font-bold">{r.name}</dt>
            <dd className="text-slate-700">{r.unis.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function TopicHead({ slug }: { slug: string }) {
  const t = TOPICS.find((x) => x.slug === slug)!;
  return (
    <div>
      <p><Link href="/browse" className="text-teal-700 underline">{tr("browse.all")}</Link></p>
      <h1 className="mt-3 max-w-4xl text-4xl font-extrabold sm:text-5xl">{t.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-700">{t.text} {tr("browse.nearest")}</p>
      <p className="mt-2 text-slate-700">
        {trx("browse.onlyMine", { link: (c) => <Link href="/profile" className="text-teal-700 underline">{c}</Link> })}
      </p>
    </div>
  );
}

export function TopicList({ items }: { items: Opportunity[] }) {
  const textsOf = useOpportunityTexts();
  return (
    <ul className="border-t-2 border-slate-900">
      {items.map((o) => (
        <li key={o.id} className="grid gap-x-8 gap-y-1 border-b border-slate-200 py-5 md:grid-cols-[11rem_minmax(0,1fr)]">
          <p className="font-bold">{deadlineLabel(o, false)}</p>
          <div>
            <h2 className="text-xl font-bold">
              <Link href={`/opportunities/${o.id}`} className="hover:text-teal-700 hover:underline">{titleLabel(o.title)}</Link>
            </h2>
            <p className="text-slate-600">{[o.provider, o.location && placeLabel(o.location), costText(o)].filter(Boolean).join(" · ")}</p>
            {o.note && <p className="mt-1 max-w-3xl text-slate-700">{textsOf(o).note}</p>}
            <p className="mt-1 text-sm text-slate-600">
              {trx("browse.source", { date: formatDate(o.lastChecked), link: (c) => <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{c}</a> })}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
