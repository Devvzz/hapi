export type OpportunityType =
  | "hackathon" | "competition" | "certificate" | "course" | "summer-school" | "internship"
  | "job" | "scholarship" | "grant" | "conference" | "exchange" | "startup-program" | "event" | "community";

export type NationalityRule = {
  rule: "all" | "only" | "except";
  basis: "nationality" | "residence" | "either" | "not stated";
  countries: string[];
  regions: string[];
  evidence: string | null;
  checked: string;
};

export type Opportunity = {
  id: string;
  type: OpportunityType;
  title: string;
  provider: string;
  mode: "online" | "onsite" | "hybrid" | null;
  location: string | null;
  costType: "free" | "discount" | "paid" | null;
  price: { amount: number; currency: string } | null;
  discountNote: string | null;
  travelPaid: "full" | "partial" | "none" | "n/a" | null;
  certificateIncluded: boolean | null;
  eligibility: {
    minAge: number | null;
    maxAge: number | null;
    countries: string[] | null;
    students: boolean | null;
    // Who can apply now; null means it is not limited (or not stated) by education level.
    levels: ("school" | "bachelor" | "master" | "phd" | "graduate")[] | null;
    // Read from the official page: who may apply by nationality or residence.
    nationality?: NationalityRule;
    // Only for girls and women. Hapi does not ask for gender, so it is written on the card instead of filtered.
    women?: true;
  };
  applyOpens: string | null;
  deadline: string | null;
  eventDates: string | null;
  resultsDate: string | null;
  tags: string[];
  sourceUrl: string;
  lastChecked: string;
  note?: string;
};

type Range = { min: number | null; max: number | null; currency: string };

export type Program = {
  id: string;
  universityId: string;
  university: string;
  program: string | null;
  // Missing means bachelor (every programme before masters were added)
  degree?: "bachelor" | "master";
  country: string;
  city?: string;
  language: string | null;
  admission: string | null;
  dataset: "curated" | "bachelor-atlas";
  sources: string[];
  lastChecked: string | null;
  checkYourself: string[];
  // curated only
  nonEuWindow?: string | null;
  tuitionPerSemester?: { amount: number | null; currency: string; note?: string } | null;
  tuitionPerYear?: { amount: number | null; currency: string; note?: string } | null;
  // atlas only
  officialName?: string;
  fields?: string;
  years?: number;
  description?: string | null;
  tuitionNonEuPerYear?: Range & { note: string | null; confidence: "verified" | "rule" | "estimate" | "needs-check" };
  tuitionEuPerYear?: Range;
  // What citizens of these countries pay when it differs from the fee for international students.
  tuitionLocalPerYear?: (Range & { countries: string[] }) | null;
  otherFeesPerYear?: number | null;
  applicationFee?: string | null;
  deadline?: string | null;
  deadlineCycle?: string | null;
  scholarships?: string | null;
  feeRule?: string | null;
  // Clear fields for every programme; null means not published or not known yet.
  entryTest?: "yes" | "no" | null;
  applicationFeeShort?: string | null;
  applyBy?: string | null;
  type?: string;
  fixes?: string[] | null;
};

export type CostItem = {
  id: string;
  scope: string;
  item: string;
  amount: number | null;
  currency: string | null;
  period: string;
  note: string;
  sourceUrl: string | null;
  lastChecked: string;
};

export type LanguageSkill = { language: string; level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2" };

export type Profile = {
  nationality: string;
  age: number | null;
  student: boolean;
  // Detailed education status, see lib/education.ts
  schoolType: string;
  // School-leaving diploma, see DIPLOMAS in lib/education.ts
  diploma?: string;
  // Derived from diploma: an Austrian Matura from an Austrian school abroad
  austrianSchool?: boolean;
  languages: LanguageSkill[];
  // Tuition and fees per year for university
  budgetPerYear: number | null;
  // Most the student can pay for one opportunity (fees and travel)
  opportunityBudget?: number | null;
  interests: string[];
  // Study areas picked on the Universities page, see lib/fields.ts
  studyFields?: string[];
  // What the student typed, e.g. "English literature"
  studyText?: string;
  // Bachelor or master; empty means it follows from schoolType
  degree?: "bachelor" | "master";
};

export type PlanRow = {
  id: string;
  item: string;
  amount: number;
  currency: string;
  dueDate: string | null;
  status: "unpaid" | "paid";
  sourceUrl?: string | null;
};

export type ActivityEntry = { at: string; action: string; detail: string };
