import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDate } from "@/lib/dates";
import { deadlineLabel } from "@/lib/labels";
import { TOPICS, costText, openIn } from "@/lib/site";

type Props = PageProps<"/browse/[topic]">;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const t = TOPICS.find((x) => x.slug === topic);
  if (!t) return { title: "Hapi" };
  return { title: `${t.title} – Hapi`, description: `${t.text} Each one links to its official page.`, alternates: { canonical: `/browse/${t.slug}` } };
}

async function List({ slug }: { slug: string }) {
  "use cache";
  cacheLife("days");
  const t = TOPICS.find((x) => x.slug === slug)!;
  return (
    <ul className="border-t-2 border-slate-900">
      {openIn(t, new Date()).map((o) => (
        <li key={o.id} className="grid gap-x-8 gap-y-1 border-b border-slate-200 py-5 md:grid-cols-[11rem_minmax(0,1fr)]">
          <p className="font-bold">{deadlineLabel(o, false)}</p>
          <div>
            <h2 className="text-xl font-bold">
              <Link href={`/opportunities/${o.id}`} className="hover:text-teal-700 hover:underline">{o.title}</Link>
            </h2>
            <p className="text-slate-600">{[o.provider, o.location, costText(o)].filter(Boolean).join(" · ")}</p>
            {o.note && <p className="mt-1 max-w-3xl text-slate-700">{o.note}</p>}
            <p className="mt-1 text-sm text-slate-600">
              <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">Official page</a>, checked {formatDate(o.lastChecked)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

async function Topic({ params }: Props) {
  const { topic } = await params;
  const t = TOPICS.find((x) => x.slug === topic);
  if (!t) notFound();
  return (
    <div className="space-y-8 pt-4">
      <div>
        <p><Link href="/browse" className="text-teal-700 underline">All topics</Link></p>
        <h1 className="mt-3 max-w-4xl text-4xl font-extrabold sm:text-5xl">{t.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-700">{t.text} The nearest deadline comes first.</p>
        <p className="mt-2 text-slate-700">
          Want only what you can apply to? <Link href="/profile" className="text-teal-700 underline">Fill in your profile</Link>, no account needed.
        </p>
      </div>
      <List slug={t.slug} />
    </div>
  );
}

export default function TopicPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={null}>
      <Topic params={params} searchParams={searchParams} />
    </Suspense>
  );
}
