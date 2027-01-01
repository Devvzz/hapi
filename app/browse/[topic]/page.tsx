import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TopicHead, TopicList } from "@/components/browse";
import { TOPICS, openIn } from "@/lib/site";

type Props = PageProps<"/browse/[topic]">;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const t = TOPICS.find((x) => x.slug === topic);
  if (!t) return { title: "Hapi" };
  return { title: `${t.title} – Hapi`, description: `${t.text} Each one links to its source.`, alternates: { canonical: `/browse/${t.slug}` } };
}

async function List({ slug }: { slug: string }) {
  "use cache";
  cacheLife("days");
  const t = TOPICS.find((x) => x.slug === slug)!;
  return <TopicList items={openIn(t, new Date())} />;
}

async function Topic({ params }: Props) {
  const { topic } = await params;
  const t = TOPICS.find((x) => x.slug === topic);
  if (!t) notFound();
  return (
    <div className="space-y-8 pt-4">
      <TopicHead slug={t.slug} />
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
