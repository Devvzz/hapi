import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { T } from "@/components/rich-text";
import { ProfileGate } from "@/components/profile-gate";
import { OpportunitiesFeed } from "@/components/opportunities-feed";

export const metadata: Metadata = { title: "Opportunities for students – Hapi", description: "Scholarships, hackathons, competitions, exchanges, internships and certificates, filtered by your age, nationality, school and budget.", alternates: { canonical: "/opportunities" } };

export default function OpportunitiesPage() {
  return (
    <div className="space-y-6">
      <PageHero title={<T k="pages.opportunitiesTitle" />} highlight={<T k="pages.opportunitiesHighlight" />} subtitle={<T k="pages.opportunitiesSubtitle" />} />
      <ProfileGate what={<T k="pages.opportunitiesWhat" />}>
        <OpportunitiesFeed />
      </ProfileGate>
    </div>
  );
}
