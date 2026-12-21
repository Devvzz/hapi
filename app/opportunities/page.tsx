import { PageHero } from "@/components/ui";
import { T } from "@/components/rich-text";
import { ProfileGate } from "@/components/profile-gate";
import { OpportunitiesFeed } from "@/components/opportunities-feed";

export default function OpportunitiesPage() {
  return (
    <div className="space-y-6">
      <PageHero kicker={<T k="pages.opportunitiesKicker" />} title={<T k="pages.opportunitiesTitle" />} highlight={<T k="pages.opportunitiesHighlight" />} subtitle={<T k="pages.opportunitiesSubtitle" />} />
      <ProfileGate what={<T k="pages.opportunitiesWhat" />}>
        <OpportunitiesFeed />
      </ProfileGate>
    </div>
  );
}
