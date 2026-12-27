import { isStudent, migrateEducation } from "./education";
import { SUBJECTS } from "./fields";
import { resolveCountry } from "./countries";
import type { ActivityEntry, LanguageSkill, PlanRow, Profile } from "./types";

export const EMPTY_PROFILE: Profile = {
  nationality: "",
  age: null,
  student: true,
  schoolType: "gymnasium",
  diploma: "national",
  austrianSchool: false,
  languages: [{ language: "English", level: "B2" }],
  budgetPerYear: null,
  opportunityBudget: null,
  interests: [],
};

// Brings profiles saved by older versions up to date and keeps derived fields in sync.
// Subjects picked with the first, shorter list are mapped to the new names; unknown ones are dropped.
const OLD_SUBJECTS: Record<string, string> = { cs: "computer-science", engineering: "engineering-general", math: "mathematics" };
function migrateSubjects(list: string[] | undefined): string[] {
  const known = new Set(SUBJECTS.map((s) => s.value));
  return [...new Set((list ?? []).map((v) => OLD_SUBJECTS[v] ?? v).filter((v) => known.has(v)))];
}

const amount = (v: unknown) => (typeof v === "number" && v >= 0 ? v : null);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function normalizeProfile(stored: Profile): Profile {
  const languages = Array.isArray(stored.languages) ? stored.languages.filter((l): l is LanguageSkill => typeof l?.language === "string" && LEVELS.includes(l.level)) : EMPTY_PROFILE.languages;
  const p: Profile = { ...stored, languages, nationality: typeof stored.nationality === "string" ? stored.nationality : "", age: amount(stored.age), budgetPerYear: amount(stored.budgetPerYear), interests: strings(stored.interests), studyFields: strings(stored.studyFields), studyText: typeof stored.studyText === "string" ? stored.studyText : undefined };
  const schoolType = migrateEducation(p.schoolType);
  const nationality = p.nationality ? (resolveCountry(p.nationality) ?? p.nationality) : "";
  const diploma = p.diploma ?? (p.austrianSchool || p.schoolType === "austrian-school-abroad" ? "austrian-matura" : "national");
  return {
    ...EMPTY_PROFILE,
    ...p,
    nationality,
    schoolType,
    diploma,
    austrianSchool: diploma === "austrian-matura",
    opportunityBudget: amount(p.opportunityBudget),
    student: isStudent(schoolType),
    studyFields: migrateSubjects(p.studyFields),
  };
}

export function profileIsSet(p: Profile): boolean {
  return Boolean(p.nationality) && p.age !== null;
}

export const EMPTY_PLAN: PlanRow[] = [];
export const EMPTY_LOG: ActivityEntry[] = [];
export const EMPTY_SAVED: string[] = [];
export const EMPTY_HIDDEN: string[] = [];

export const STORAGE = {
  profile: "hapi.profile",
  plan: "hapi.plan",
  saved: "hapi.saved",
  hidden: "hapi.hidden",
  log: "hapi.activity",
  premium: "hapi.premium",
  coach: "hapi.coach",
  cv: "hapi.cv",
  uniMarks: "hapi.uniMarks",
  events: "hapi.events",
  user: "hapi.user",
  status: "hapi.status",
  blocked: "hapi.blocked",
} as const;

export type UniMark = "apply" | "no";
export const EMPTY_MARKS: Record<string, UniMark> = {};

// How far the student is with a saved opportunity or programme; nothing stored means "todo".
export type AppStatus = "todo" | "applied" | "accepted" | "no";
export const EMPTY_STATUS: Record<string, AppStatus> = {};

export type PremiumState = { subscriptionId: string | null; status: string | null };
export const EMPTY_PREMIUM: PremiumState = { subscriptionId: null, status: null };

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

// Interests the user can pick, and the tags or types they map to in the data.
export const INTERESTS: { label: string; tags: string[]; types?: string[] }[] = [
  { label: "AI", tags: ["ai", "machine-learning", "llm", "agents", "data-science"] },
  { label: "Coding", tags: ["programming", "software", "web", "python", "javascript", "open-source", "full-stack", "coding", "algorithms", "apps", "mobile", "games", "blockchain"], types: ["hackathon"] },
  { label: "Study abroad", tags: ["study-abroad", "bachelor", "masters", "study-in-italy", "study-in-germany", "study-in-austria"], types: ["scholarship"] },
  { label: "Free travel", tags: ["travel"] },
  { label: "Certificates", tags: ["exam", "certificate"], types: ["certificate"] },
  { label: "Languages", tags: ["language-test", "languages", "linguistics", "english", "german", "italian"] },
  { label: "Networking", tags: ["networking", "community", "leadership"], types: ["conference", "community"] },
  { label: "Startups", tags: ["startup", "entrepreneurship"], types: ["startup-program"] },
  { label: "Research", tags: ["research", "science", "physics", "maths", "math", "mathematics", "biology", "genetics", "astronomy", "stem"] },
  { label: "Cybersecurity", tags: ["security", "cybersecurity", "ctf"] },
  { label: "Health", tags: ["health", "public-health", "medicine", "healthcare", "nursing", "pharmacy", "mental-health", "hospital", "psychology", "neuroscience", "veterinary", "dental", "first-aid"] },
  { label: "Sport", tags: ["sport", "football", "sport-science", "sport-management", "coaching", "olympic-movement"] },
  { label: "Arts", tags: ["arts", "art", "design", "music", "film", "photography", "theatre", "writing", "poetry", "journalism", "architecture", "fashion", "animation", "dance"] },
  { label: "Law & politics", tags: ["law", "politics", "policy", "human-rights", "diplomacy", "democracy", "parliament", "un", "united-nations", "peace", "debate", "model-un"] },
  { label: "Volunteering", tags: ["volunteering", "humanitarian", "workcamp"] },
  { label: "Environment", tags: ["environment", "climate", "sustainability", "conservation", "ecology", "biodiversity", "ocean", "wildlife", "nature", "agriculture", "energy"] },
  { label: "Business", tags: ["business", "economics", "finance", "trading", "marketing", "trade"] },
  { label: "Engineering", tags: ["engineering", "robotics", "space", "embedded", "iot"] },
  { label: "Paid work", tags: ["paid", "job"], types: ["internship", "job"] },
];

// The interests an opportunity belongs to by its tags; the tags are English, so the Albanian search looks through these names too.
export function topicsOf(tags: string[]): string[] {
  return INTERESTS.filter((i) => i.tags.some((t) => tags.includes(t))).map((i) => i.label);
}

// Newest first, at most 200 entries.
export function addLog(log: ActivityEntry[], action: string, detail: string): ActivityEntry[] {
  return [logEntry(action, detail), ...log].slice(0, 200);
}

export function logEntry(action: string, detail: string): ActivityEntry {
  return { at: new Date().toISOString(), action, detail };
}
