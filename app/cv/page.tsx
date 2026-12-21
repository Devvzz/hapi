import { PageHero } from "@/components/ui";
import { T } from "@/components/rich-text";
import { CvBuilder } from "@/components/cv-builder";

export default function CvPage() {
  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHero kicker={<T k="pages.cvKicker" />} title={<T k="pages.cvTitle" />} highlight={<T k="pages.cvHighlight" />} subtitle={<T k="pages.cvSubtitle" />} />
      </div>
      <CvBuilder />
    </div>
  );
}
