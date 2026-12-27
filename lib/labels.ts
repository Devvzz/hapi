import { formatDate } from "./dates";
import { placeLabel, tr } from "./i18n";
import type { Opportunity } from "./types";

// Short texts about an opportunity that more than one page shows.

const MODE = { get online() { return tr("common.online"); }, get onsite() { return tr("common.onSite"); }, get hybrid() { return tr("common.hybrid"); } } as const;

// "On site · Tirana, Albania". A place that only says "Online" adds nothing.
export function whereLabel(o: Opportunity, unknown: string): string {
  const place = o.location && o.location !== "Online" ? placeLabel(o.location) : null;
  return [o.mode ? MODE[o.mode] : unknown, place].filter(Boolean).join(" · ");
}

// A community has no deadline, so nothing is missing when none is given.
export function isAlwaysOpen(o: Opportunity): boolean {
  return o.type === "community" && !o.deadline;
}

export function deadlineLabel(o: Opportunity, withTime = true): string {
  return isAlwaysOpen(o) ? tr("common.joinAnyTime") : formatDate(o.deadline, withTime);
}
