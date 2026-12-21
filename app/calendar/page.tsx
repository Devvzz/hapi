import { PageHero } from "@/components/ui";
import { T } from "@/components/rich-text";
import { CalendarView } from "@/components/calendar-view";

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <PageHero kicker={<T k="pages.calendarKicker" />} title={<T k="pages.calendarTitle" />} highlight={<T k="pages.calendarHighlight" />} subtitle={<T k="pages.calendarSubtitle" />} />
      <CalendarView />
    </div>
  );
}
