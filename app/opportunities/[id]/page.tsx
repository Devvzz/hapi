import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailLoading } from "@/components/detail-loading";
import { OpportunityDetail } from "@/components/opportunity-detail";
import { opportunities } from "@/lib/data";

export function generateStaticParams() {
  return opportunities.map((o) => ({ id: o.id }));
}

export async function generateMetadata({ params }: PageProps<"/opportunities/[id]">): Promise<Metadata> {
  const { id } = await params;
  const o = opportunities.find((x) => x.id === id);
  return { title: o ? `${o.title} – Hapi` : "Hapi" };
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
