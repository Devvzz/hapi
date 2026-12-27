import { tr } from "./i18n";
import { countryLabel, interestLabel } from "./i18n";
import { COUNTRIES, EU, EU_CANDIDATES, EU_FEE_COUNTRIES, EUROPE, SOUTHEAST_EUROPE, WESTERN_BALKANS } from "./countries";
import { toEur } from "./currency";
import { daysUntil, eventIsOver, parseDeadline } from "./dates";
import { GROUP_LABEL, groupOf } from "./education";
import { INTERESTS } from "./profile";
import type { NationalityRule, Opportunity, Profile } from "./types";

export type Match = {
  score: number;
  verdict: "fits" | "check" | "not-eligible";
  reasons: string[];
  closed: boolean;
  daysLeft: number | null;
  overBudget: boolean;
  // The student's own interests this one belongs to; empty means "can apply", not "fits".
  hits: string[];
};

type Check = { ok: boolean | null; reason: string | null };

// High-income countries that are not on the OECD DAC aid list.
const NOT_DAC = [...EU_FEE_COUNTRIES, "United Kingdom", "United States", "Canada", "Australia", "New Zealand", "Japan", "South Korea", "Israel", "Singapore", "Taiwan", "Andorra", "Monaco", "San Marino", "Qatar", "United Arab Emirates", "Saudi Arabia", "Kuwait", "Bahrain", "Russia"];

// One rule per way the data describes who may apply, matched on the stored text.
function countryRule(text: string, nat: string, austrianSchool: boolean): Check {
  const t = text.toLowerCase();
  const n = nat.toLowerCase();
  const inList = (list: string[], label: string): Check =>
    list.includes(nat) ? { ok: true, reason: tr("match.openToLabel", { label }) } : { ok: false, reason: tr("match.onlyForLabel", { label }) };

  if (/^(all|all nationalities|anyone, anywhere|all except standard exceptions)$/.test(t)) return { ok: true, reason: tr("match.openWorldwide") };
  if (/^all (nationalities )?except/.test(t)) return t.includes(n) ? { ok: false, reason: tr("match.natIsExcluded", { nat: countryLabel(nat) }) } : { ok: true, reason: tr("match.openWorldwideWithAFewExceptions") };
  if (t === "some countries excluded") return { ok: null, reason: tr("match.someCountriesAreExcludedCheckThe") };
  if (t.includes("austrian schools")) return austrianSchool ? { ok: true, reason: tr("match.openToAustrianSchoolsAbroad") } : { ok: false, reason: tr("match.onlyForPupilsAtAustrianSchools") };
  if (/^non-eu\/eea|outside the eu\/eea/.test(t)) return EU_FEE_COUNTRIES.includes(nat) && (nat !== "Switzerland" || /swiss|switzerland/.test(t)) ? { ok: false, reason: tr("match.onlyForNonEeaCitizens") } : { ok: true, reason: tr("match.openToNonEeaCitizens") };
  if (t.startsWith("non-chinese")) return nat === "China" ? { ok: false, reason: tr("match.natIsExcluded", { nat: countryLabel(nat) }) } : { ok: true, reason: tr("match.openToAllNationalitiesWithA") };
  if (t.startsWith("non-eu")) return EU.includes(nat) ? { ok: false, reason: tr("match.onlyForNonEuCitizens") } : { ok: true, reason: tr("match.openToNonEuCitizens") };
  if (t.startsWith("non-eea")) return EU_FEE_COUNTRIES.includes(nat) ? { ok: false, reason: tr("match.onlyForNonEeaCitizens") } : { ok: true, reason: tr("match.openToNonEeaCitizens") };
  if (t.includes("oecd dac")) return NOT_DAC.includes(nat) ? { ok: false, reason: tr("match.onlyForCountriesOnTheOecd") } : { ok: null, reason: tr("match.checkThatYourCountryIsOn") };
  if (t.includes("western balkans")) return inList(WESTERN_BALKANS, tr("match.theWesternBalkans"));
  if (t.includes("southeastern europe")) return inList(SOUTHEAST_EUROPE, tr("match.southeasternEurope"));
  if (t.includes("candidate countries")) return inList([...EU, ...EU_CANDIDATES, "United Kingdom"], tr("match.theEuCandidateCountriesAndThe"));
  if (t.startsWith("eu, norway, iceland")) return inList([...EU, "Norway", "Iceland"], tr("match.theEuNorwayAndIceland"));
  if (t.includes("ripe ncc")) return EUROPE.includes(nat) ? { ok: true, reason: tr("match.openToTheRipeNccRegion") } : { ok: null, reason: tr("match.checkThatYouLiveInThe") };
  if (t.includes("council of europe") && !COUNCIL_OF_EUROPE.includes(nat)) return { ok: false, reason: tr("match.onlyForEurope") };
  if (t.includes("europe")) return EUROPE.includes(nat) ? { ok: true, reason: tr("match.openToEuropeCheckIfIt") } : { ok: false, reason: tr("match.onlyForEurope") };
  if (t.includes("eligible to work")) return { ok: true, reason: tr("match.youMustBeAllowedToWork") };
  if (t.includes("albania")) {
    const oneOfMany = /among eligible|albania included/.test(t);
    if (nat !== "Albania") return { ok: oneOfMany ? null : false, reason: oneOfMany ? tr("match.albaniaIsListedCheckIfYour") : tr("match.onlyForAlbania") };
    return { ok: true, reason: t.includes("resident") ? tr("match.openToAlbaniansLivingInAlbania") : tr("match.openToAlbania") };
  }
  if (n && t.includes(n)) return { ok: true, reason: tr("match.openToNat", { nat: countryLabel(nat) }) };
  return { ok: null, reason: tr("match.limitedToText", { text }) };
}

const COUNCIL_OF_EUROPE = EUROPE.filter((c) => !["Belarus", "Russia", "Vatican City", "Kosovo"].includes(c));

// Regions a page may name instead of single countries. null means the region cannot be decided from nationality alone.
function inRegion(region: string, nat: string): boolean | null {
  switch (region) {
    case "worldwide": return true;
    case "EU": return EU.includes(nat);
    case "EEA": return EU_FEE_COUNTRIES.filter((c) => c !== "Switzerland").includes(nat);
    case "Switzerland": return nat === "Switzerland";
    case "Europe": return EUROPE.includes(nat);
    case "Western Balkans": return WESTERN_BALKANS.includes(nat);
    case "Southeast Europe": return SOUTHEAST_EUROPE.includes(nat);
    case "Council of Europe members": return COUNCIL_OF_EUROPE.includes(nat);
    case "OECD DAC list": return NOT_DAC.includes(nat) ? false : null;
    default: return null;
  }
}

function where(r: NationalityRule): string {
  return [...r.regions, ...r.countries].map(countryLabel).join(", ");
}

// The rule read from the official page.
function pageRule(r: NationalityRule, nat: string): Check {
  const by = r.basis === "residence" ? tr("match.checkThisIsAboutWhereYou") : null;
  if (r.rule === "all") return { ok: true, reason: tr("match.openToAllNationalities") };
  if (r.rule === "except") {
    if (r.countries.includes(nat) || r.regions.some((g) => inRegion(g, nat) === true)) return { ok: false, reason: tr("match.natIsExcluded", { nat: countryLabel(nat) }) };
    return { ok: true, reason: tr("match.openToAllNationalitiesWithA") };
  }
  if (r.countries.includes(nat)) return { ok: by ? null : true, reason: by ?? tr("match.openToNat", { nat: countryLabel(nat) }) };
  // "WTO members" stands among the countries on some pages: a group, so the student has to check it.
  const groups = r.countries.filter((c) => /\b(members?|countries)\b/i.test(c)).map(() => null);
  const regionHits = [...r.regions.map((g) => inRegion(g, nat)), ...groups];
  if (regionHits.includes(true)) return { ok: by ? null : true, reason: by ?? tr("match.openToValue", { value: where(r) }) };
  if (regionHits.includes(null)) return { ok: null, reason: tr("match.checkThatNatIsInValue", { nat: countryLabel(nat), value: where(r) }) };
  return { ok: false, reason: tr("match.onlyForValue", { value: where(r) }) };
}

function countryCheck(o: Opportunity, p: Profile): Check {
  const rule = o.eligibility.nationality;
  if (rule && p.nationality) return pageRule(rule, p.nationality);
  const list = o.eligibility.countries;
  if (rule?.rule === "only" && !list?.length) return { ok: null, reason: tr("match.limitedToValue", { value: where(rule) }) };
  // No nationality limit found on the page: treat it as open to everyone.
  if (!list || list.length === 0) return { ok: true, reason: null };
  if (!p.nationality) return { ok: null, reason: tr("match.limitedToValue", { value: list.map(countryLabel).join("; ") }) };
  // A plain list of countries leaves nothing to check: the student's country is on it or not.
  const names = list.map((c) => (c === "Czech Republic" ? "Czechia" : c));
  if (names.every((c) => (COUNTRIES as readonly string[]).includes(c)))
    return names.includes(p.nationality) ? { ok: true, reason: tr("match.openToNat", { nat: countryLabel(p.nationality) }) } : { ok: false, reason: tr("match.onlyForValue", { value: list.map(countryLabel).join(", ") }) };
  const results = list.map((text) => countryRule(text, p.nationality, p.austrianSchool ?? false));
  return results.find((r) => r.ok === true) ?? results.find((r) => r.ok === null) ?? results[0];
}

function levelCheck(o: Opportunity, p: Profile): Check {
  const levels = o.eligibility.levels;
  if (!levels) return { ok: null, reason: null };
  const group = groupOf(p.schoolType);
  const who = levels.map((l) => GROUP_LABEL[l]).join(", ");
  if (!group) return { ok: null, reason: tr("match.forWho", { who }) };
  if (!levels.includes(group)) return { ok: false, reason: tr("match.onlyForWho", { who }) };
  if (p.schoolType === "school-leaver" && o.type !== "scholarship") return { ok: null, reason: tr("match.forSchoolPupilsCheckThatYou") };
  return { ok: true, reason: tr("match.openToValue", { value: GROUP_LABEL[group] }) };
}

// Types where the student is paid or funded, so an unknown fee is not a worry.
const PAYS_YOU: Opportunity["type"][] = ["scholarship", "internship", "job", "grant", "exchange"];

// Rough cost of joining: the fee, or nothing when it is free.
// Cost in euro, so it can be compared with the budget.
export function costOf(o: Opportunity): number | null {
  if (o.costType === "free") return 0;
  return o.price ? toEur(o.price.amount, o.price.currency) : null;
}

export function matchOpportunity(o: Opportunity, p: Profile, now: Date): Match {
  const reasons: string[] = [];
  let blocked = false;
  let unsure = false;
  const apply = (c: Check) => {
    if (c.reason) reasons.push(c.reason);
    if (c.ok === false) blocked = true;
    if (c.ok === null && c.reason) unsure = true;
  };

  const deadline = parseDeadline(o.deadline);
  const daysLeft = deadline ? daysUntil(deadline, now) : null;
  // Without a published deadline, an edition whose dates are all over is closed too.
  const closed = deadline !== null ? deadline < now : eventIsOver(o.eventDates, now);

  // Hard rules first: age, nationality, education level, student status.
  const { minAge, maxAge, students } = o.eligibility;
  if (p.age !== null) {
    if (minAge !== null && p.age < minAge) apply({ ok: false, reason: tr("match.minimumAgeIsMinage", { minAge }) });
    if (maxAge !== null && p.age > maxAge) apply({ ok: false, reason: tr("match.maximumAgeIsMaxage", { maxAge }) });
  }
  apply(countryCheck(o, p));
  apply(levelCheck(o, p));
  if (students && !p.student && !o.eligibility.levels) apply({ ok: false, reason: tr("match.onlyForCurrentStudents") });

  // Budget: a paid item above the student's limit is not hidden, but flagged and ranked lower.
  const cost = costOf(o);
  const limit = p.opportunityBudget ?? null;
  const overBudget = limit !== null && cost !== null && cost > limit;
  if (overBudget) reasons.push(limit === 0 ? tr("match.notFree") : tr("match.costsAboutCostAboveYourLimit", { cost, limit }));
  else if (limit !== null && cost === null && o.costType !== "free" && !PAYS_YOU.includes(o.type)) reasons.push(tr("match.costUnknownCheckItFitsYour"));

  // Then how good a fit it is. The student's interests decide; everything else only orders equal ones.
  let score = 25;
  const hits = INTERESTS.filter(
    (i) =>
      p.interests.includes(i.label) &&
      (i.tags.some((t) => o.tags.includes(t)) || i.types?.includes(o.type) || (i.label === "Free travel" && (o.travelPaid === "full" || o.travelPaid === "partial"))),
  );
  const bySubject = hits.some((i) => i.tags.some((t) => o.tags.includes(t))); // the subject itself, not only the type
  if (hits.length) score += (bySubject ? 32 : 24) + Math.min((hits.length - 1) * 6, 12);
  if (hits.length) reasons.unshift(tr("match.matchesYourInterestInValue", { value: hits.map((h) => interestLabel(h.label)).join(", ") }));
  if (o.costType === "free") score += 4;
  if (o.travelPaid === "full" && o.mode !== "online") score += 5;
  if (o.eligibility.levels && !blocked) score += 5; // made for someone at the student's stage
  if (overBudget) score -= 25;
  if (unsure) score -= 10;
  if (closed) {
    score -= 30;
    reasons.push(tr("match.thisRoundIsClosed"));
  }
  if (blocked) score -= 60;

  return {
    score: Math.max(0, Math.min(100, score)),
    verdict: blocked ? "not-eligible" : unsure || closed || overBudget ? "check" : "fits",
    reasons,
    closed,
    daysLeft,
    overBudget,
    hits: hits.map((h) => h.label),
  };
}

// How close the deadline is, for the last 30 days. It is shown next to the date and is never a reason why something fits.
export function daysLeftLabel(m: Match): string | null {
  if (m.daysLeft === null || m.closed || m.daysLeft > 30) return null;
  return m.daysLeft === 0 ? tr("match.today") : m.daysLeft === 1 ? tr("match.tomorrow") : tr("match.inDays", { days: m.daysLeft });
}

// Happens in Albania or Kosovo, so no travel abroad is needed.
export function isLocal(o: Opportunity): boolean {
  return /\b(Albania|Kosovo)\b/.test(o.location ?? "");
}

const VERDICT_ORDER = { fits: 0, check: 1, "not-eligible": 2 } as const;
export type SortKey = "match" | "deadline" | "cost" | "costHigh";

// Eligible first, always; then by the chosen key.
export function compareMatches(a: { o: Opportunity; m: Match }, b: { o: Opportunity; m: Match }, key: SortKey): number {
  const v = VERDICT_ORDER[a.m.verdict] - VERDICT_ORDER[b.m.verdict];
  if (v !== 0) return v;
  const openA = a.m.closed ? 1 : 0;
  const openB = b.m.closed ? 1 : 0;
  if (openA !== openB) return openA - openB;
  const byDeadline = (a.m.daysLeft ?? 99_999) - (b.m.daysLeft ?? 99_999);
  const byCost = (costOf(a.o) ?? 99_999) - (costOf(b.o) ?? 99_999);
  if (key === "deadline") return byDeadline || b.m.score - a.m.score;
  if (key === "cost") return byCost || b.m.score - a.m.score;
  // Most expensive first; an unknown price stays at the end here too.
  if (key === "costHigh") return (costOf(b.o) ?? -1) - (costOf(a.o) ?? -1) || b.m.score - a.m.score;
  return b.m.score - a.m.score || byDeadline;
}
