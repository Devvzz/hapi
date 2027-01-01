import { Coach } from "@/components/coach";
import { PremiumNote } from "@/components/premium-info";
import { T } from "@/components/rich-text";
import { PageHero } from "@/components/ui";

export default function CoachPage() {
  return (
    <div className="space-y-6">
      <PageHero title={<T k="pages.coachTitle" />} highlight={<T k="pages.coachHighlight" />} subtitle={<T k="pages.coachSubtitle" />} />
      <PremiumNote />
      <Coach />
    </div>
  );
}
