import { PageHero } from "@/components/ui";
import { PremiumNote } from "@/components/premium-info";
import { T } from "@/components/rich-text";
import { CvBuilder } from "@/components/cv-builder";

export default function CvPage() {
  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHero title={<T k="pages.cvTitle" />} highlight={<T k="pages.cvHighlight" />} subtitle={<T k="pages.cvSubtitle" />} />
        <div className="mt-6">
          <PremiumNote />
        </div>
      </div>
      <CvBuilder />
    </div>
  );
}
