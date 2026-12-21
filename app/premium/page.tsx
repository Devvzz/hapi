import { T } from "@/components/rich-text";
import { PageHero } from "@/components/ui";
import { Suspense } from "react";
import { Coach } from "@/components/coach";
import { PremiumPanel } from "@/components/premium-panel";

export default function PremiumPage() {
  return (
    <div className="space-y-6">
      <PageHero kicker={<T k="pages.premiumKicker" />} title={<T k="pages.premiumTitle" />} highlight={<T k="pages.premiumHighlight" />} subtitle={<T k="pages.premiumSubtitle" />} />
      <Suspense fallback={<p className="text-sm text-slate-500"><T k="common.loading" /></p>}>
        <PremiumPanel>
          <Coach />
        </PremiumPanel>
      </Suspense>
    </div>
  );
}
