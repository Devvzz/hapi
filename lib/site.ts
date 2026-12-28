import { opportunities } from "./data";
import { eventIsOver, parseDeadline } from "./dates";
import { isLocal } from "./match";
import type { Opportunity } from "./types";

// The address search engines should show, also for copies of Hapi on other addresses.
export const SITE = "https://findhapi.xyz";

const type = (t: Opportunity["type"]) => (o: Opportunity) => o.type === t;

// Plain lists that need no profile and no click, so people and search engines can read them directly.
export const TOPICS: { slug: string; title: string; text: string; has: (o: Opportunity) => boolean }[] = [
  { slug: "albania-kosovo", title: "Opportunities for students in Albania and Kosovo", text: "Events, competitions, internships, courses and communities that happen in Albania or Kosovo.", has: isLocal },
  { slug: "scholarships", title: "Scholarships for students", text: "Scholarships for school pupils, bachelor and master students, with the deadline and what they cover.", has: type("scholarship") },
  { slug: "travel-paid", title: "Student opportunities with travel paid", text: "Programmes and events where the organiser pays the travel, fully or in part.", has: (o) => o.travelPaid === "full" || o.travelPaid === "partial" },
  { slug: "hackathons", title: "Hackathons for students", text: "Online and on-site hackathons with their dates and entry cost.", has: type("hackathon") },
  { slug: "competitions", title: "Competitions for students", text: "Science, business, writing and technology competitions with their deadlines.", has: type("competition") },
  { slug: "internships", title: "Internships for students", text: "Internships with their deadline, place and who can apply.", has: type("internship") },
  { slug: "exchanges", title: "Exchanges for students and young people", text: "Youth exchanges and study semesters in another country.", has: type("exchange") },
  { slug: "summer-schools", title: "Summer schools for students", text: "Summer schools with their dates and cost.", has: type("summer-school") },
  { slug: "conferences", title: "Conferences for students", text: "Conferences and youth forums that students can join.", has: type("conference") },
  { slug: "certificates", title: "Certificates and exams for students", text: "Free, discounted and paid certificates, with the price.", has: type("certificate") },
  { slug: "courses", title: "Courses for students", text: "Online and on-site courses, with their cost.", has: type("course") },
  { slug: "grants", title: "Grants for students and young people", text: "Grants for projects, research and studies, with their deadlines.", has: type("grant") },
];

// Everything still open in a topic: the nearest deadline first, then what has no fixed date.
export function openIn(topic: (typeof TOPICS)[number], now: Date): Opportunity[] {
  return opportunities
    .filter((o) => topic.has(o) && (parseDeadline(o.deadline) ?? now) >= now && !eventIsOver(o.eventDates, now))
    .sort((a, b) => (a.deadline ?? "9").localeCompare(b.deadline ?? "9") || a.title.localeCompare(b.title));
}

export function costText(o: Opportunity): string | null {
  return o.costType === "free" ? "Free" : o.price ? `${o.price.amount.toLocaleString("en-GB")} ${o.price.currency}` : null;
}
