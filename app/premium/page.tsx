import { PremiumInfo } from "@/components/premium-info";
import { T } from "@/components/rich-text";
import { PageHero } from "@/components/ui";

export const metadata = {
  title: "Premium – Hapi",
  description: "The AI parts of Hapi: weekly coach, chat and CV help. €2.99 a month later, free while Hapi is being tested.",
  alternates: { canonical: "/premium" },
};

export default function PremiumPage() {
  return (
    <div className="space-y-10">
      <PageHero title="Hapi" highlight="Premium" subtitle={<T k="premium.subtitle" />} />
      <PremiumInfo />
    </div>
  );
}
