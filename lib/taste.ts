import type { Opportunity } from "./types";

// "More like this" and "Hide": saving an opportunity lifts similar ones, hiding one lowers them. Rules only, no AI.

// Tags that say nothing about the subject, so they do not make two opportunities similar.
const NOT_A_TOPIC = new Set([
  "paid", "free", "funded", "cash-prize", "credits", "merit", "need-based", "full-scholarship", "financial-aid", "scholarship", "grant", "fellowship",
  "online", "remote", "summer", "teams", "closed", "exam", "hackathon", "exchange",
  "fully-funded", "prize-money", "prize", "award", "competition", "internship", "certificate", "monthly-support", "international", "online-course",
  "beginner", "youth", "teens", "under-18", "school", "high-school", "pre-college", "university", "bachelor", "master", "masters", "phd", "study-abroad", "albania", "kosovo", "europe", "eu",
]);
const PER_TAG = 5;
const PER_TYPE = 3;
const MOST = 20; // taste moves the order, it never outweighs a strong fit with the profile

const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n));

// points: what to add to the match score (negative when it is like hidden ones). sameTopic: shares a subject with a saved one.
export function tasteFrom(liked: Opportunity[], hidden: Opportunity[]): (o: Opportunity) => { points: number; sameTopic: boolean } {
  const tags = new Map<string, number>();
  const types = new Map<string, number>();
  const count = (list: Opportunity[], step: 1 | -1) => {
    for (const o of list) {
      types.set(o.type, (types.get(o.type) ?? 0) + step);
      for (const t of new Set(o.tags)) if (!NOT_A_TOPIC.has(t)) tags.set(t, (tags.get(t) ?? 0) + step);
    }
  };
  count(liked, 1);
  count(hidden, -1);
  const own = new Set(liked.map((o) => o.id));
  return (o) => {
    if (own.has(o.id)) return { points: 0, sameTopic: false }; // a saved item is not lifted by itself
    let points = clamp(types.get(o.type) ?? 0, 2) * PER_TYPE;
    let topics = 0;
    for (const t of new Set(o.tags)) topics += clamp(tags.get(t) ?? 0, 2) * PER_TAG;
    points += topics;
    return { points: clamp(points, MOST), sameTopic: topics > 0 };
  };
}
