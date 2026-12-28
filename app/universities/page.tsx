import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { T } from "@/components/rich-text";
import { ProfileGate } from "@/components/profile-gate";
import { UniversitiesList } from "@/components/universities-list";

export const metadata: Metadata = { title: "Universities and fees for students – Hapi", description: "Study programmes with the fee you would pay with your passport, entry tests, application fees, dates and scholarships.", alternates: { canonical: "/universities" } };

export default function UniversitiesPage() {
  return (
    <div className="space-y-6">
      <PageHero title={<T k="pages.universitiesTitle" />} highlight={<T k="pages.universitiesHighlight" />} subtitle={<T k="pages.universitiesSubtitle" />} />
      <ProfileGate what={<T k="pages.universitiesWhat" />}>
        <UniversitiesList />
      </ProfileGate>
    </div>
  );
}
