import { T } from "@/components/rich-text";
import { PageHero } from "@/components/ui";
import { ProfileForm } from "@/components/profile-form";
import { ProfilePass } from "@/components/profile-pass";

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <PageHero kicker={<T k="pages.profileKicker" />} title={<T k="pages.profileTitle" />} highlight={<T k="pages.profileHighlight" />} subtitle={<T k="pages.profileSubtitle" />} />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,42rem)_minmax(0,22rem)] lg:justify-between">
        <ProfileForm />
        <ProfilePass />
      </div>
    </div>
  );
}
