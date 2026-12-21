import { PageHero } from "@/components/ui";
import { T } from "@/components/rich-text";
import { CostPlan } from "@/components/cost-plan";
import { MyList } from "@/components/my-list";
import { Roadmap } from "@/components/roadmap";

export default function PlanPage() {
  return (
    <div className="space-y-6">
      <PageHero kicker={<T k="pages.planKicker" />} title={<T k="pages.planTitle" />} highlight={<T k="pages.planHighlight" />} subtitle={<T k="pages.planSubtitle" />} />
      <MyList />
      <Roadmap />
      <CostPlan />
    </div>
  );
}
