import { PageHero } from "@/components/ui";
import { T } from "@/components/rich-text";
import { ProfileGate } from "@/components/profile-gate";
import { UniversitiesList } from "@/components/universities-list";

export default function UniversitiesPage() {
  return (
    <div className="space-y-6">
      <PageHero kicker={<T k="pages.universitiesKicker" />} title={<T k="pages.universitiesTitle" />} highlight={<T k="pages.universitiesHighlight" />} subtitle={<T k="pages.universitiesSubtitle" />} />
      <ProfileGate what={<T k="pages.universitiesWhat" />}>
        <UniversitiesList />
      </ProfileGate>
    </div>
  );
}
