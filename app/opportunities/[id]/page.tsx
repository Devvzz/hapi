import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailLoading } from "@/components/detail-loading";
import { OpportunityDetail } from "@/components/opportunity-detail";
import { opportunities } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { typeLabel } from "@/lib/i18n";

export function generateStaticParams() {
  return opportunities.map((o) => ({ id: o.id }));
}

export async function generateMetadata({ params }: PageProps<"/opportunities/[id]">, parent: ResolvingMetadata): Promise<Metadata> {
  const { id } = await params;
  const o = opportunities.find((x) => x.id === id);
  if (!o) return { title: "Hapi" };
  const cost = o.costType === "free" ? "Free" : o.price ? `${o.price.amount.toLocaleString("en-GB")} ${o.price.currency}` : null;
  const facts = [typeLabel(o.type), o.provider, o.deadline && `Deadline ${formatDate(o.deadline, false)}`, cost].filter(Boolean).join(" · ").replace(/^./, (c) => c.toUpperCase());
  const images = (await parent).openGraph?.images; // the picture of the whole site
  const note = o.note && o.note.length > 160 ? `${o.note.slice(0, 157).replace(/\s+\S*$/, "")}…` : o.note;
  return { title: `${o.title} – Hapi`, description: note ? `${facts}. ${note}` : facts, alternates: { canonical: `/opportunities/${o.id}` }, openGraph: { type: "website", siteName: "Hapi", description: facts, images } };
}

async function Detail({ params }: { params: PageProps<"/opportunities/[id]">["params"] }) {
  const { id } = await params;
  const o = opportunities.find((x) => x.id === id);
  if (!o) notFound();
  return <OpportunityDetail o={o} />;
}

export default function OpportunityPage({ params }: PageProps<"/opportunities/[id]">) {
  return (
    <Suspense fallback={<DetailLoading />}>
      <Detail params={params} />
    </Suspense>
  );
}
