import { opportunities } from "./data";
import { eventIsOver, parseDeadline } from "./dates";
import { tr } from "./i18n";
import { isLocal } from "./match";
import type { Opportunity } from "./types";

// The address search engines should show, also for copies of Hapi on other addresses.
export const SITE = "https://findhapi.xyz";

const type = (t: Opportunity["type"]) => (o: Opportunity) => o.type === t;

// Plain lists that need no profile and no click, so people and search engines can read them directly.
export const TOPICS: { slug: string; title: string; text: string; has: (o: Opportunity) => boolean }[] = [
  { slug: "albania-kosovo", get title() { return tr("topics.albania-kosovo"); }, get text() { return tr("topics.albania-kosovo-text"); }, has: isLocal },
  { slug: "scholarships", get title() { return tr("topics.scholarships"); }, get text() { return tr("topics.scholarships-text"); }, has: type("scholarship") },
  { slug: "travel-paid", get title() { return tr("topics.travel-paid"); }, get text() { return tr("topics.travel-paid-text"); }, has: (o) => o.travelPaid === "full" || o.travelPaid === "partial" },
  { slug: "hackathons", get title() { return tr("topics.hackathons"); }, get text() { return tr("topics.hackathons-text"); }, has: type("hackathon") },
  { slug: "competitions", get title() { return tr("topics.competitions"); }, get text() { return tr("topics.competitions-text"); }, has: type("competition") },
  { slug: "internships", get title() { return tr("topics.internships"); }, get text() { return tr("topics.internships-text"); }, has: type("internship") },
  { slug: "exchanges", get title() { return tr("topics.exchanges"); }, get text() { return tr("topics.exchanges-text"); }, has: type("exchange") },
  { slug: "summer-schools", get title() { return tr("topics.summer-schools"); }, get text() { return tr("topics.summer-schools-text"); }, has: type("summer-school") },
  { slug: "conferences", get title() { return tr("topics.conferences"); }, get text() { return tr("topics.conferences-text"); }, has: type("conference") },
  { slug: "certificates", get title() { return tr("topics.certificates"); }, get text() { return tr("topics.certificates-text"); }, has: type("certificate") },
  { slug: "courses", get title() { return tr("topics.courses"); }, get text() { return tr("topics.courses-text"); }, has: type("course") },
  { slug: "grants", get title() { return tr("topics.grants"); }, get text() { return tr("topics.grants-text"); }, has: type("grant") },
];

// Everything still open in a topic: the nearest deadline first, then what has no fixed date.
export function openIn(topic: (typeof TOPICS)[number], now: Date): Opportunity[] {
  return opportunities
    .filter((o) => topic.has(o) && (parseDeadline(o.deadline) ?? now) >= now && !eventIsOver(o.eventDates, now))
    .sort((a, b) => (a.deadline ?? "9").localeCompare(b.deadline ?? "9") || a.title.localeCompare(b.title));
}

export function costText(o: Opportunity): string | null {
  return o.costType === "free" ? tr("common.free") : o.price ? `${o.price.amount.toLocaleString("en-GB")} ${o.price.currency}` : null;
}
