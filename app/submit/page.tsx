import type { Metadata } from "next";
import { T } from "@/components/rich-text";
import { SubmitForm } from "@/components/submit-form";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Add an opportunity – Hapi", description: "Companies, universities and students can send in opportunities. Free, and checked before they appear.", alternates: { canonical: "/submit" } };

export default function SubmitPage() {
  return (
    <div className="space-y-6">
      <PageHero title={<T k="submit.heroTitle" />} highlight={<T k="submit.heroHighlight" />} subtitle={<T k="submit.subtitle" />} />
      <SubmitForm />
    </div>
  );
}
