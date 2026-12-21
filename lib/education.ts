import { tr } from "./i18n";

// Where a student is now, and which application group that puts them in.
export type Group = "school" | "bachelor" | "master" | "phd" | "graduate";

export const EDUCATION = [
  { value: "middle-school", get label() { return tr("education.middleSchoolLowerSecondaryAbout11"); }, group: "school" },
  { value: "gymnasium", get label() { return tr("education.highSchoolGymnasiumGeneralSecondary"); }, group: "school" },
  { value: "htl", get label() { return tr("education.htlOrOther5YearTechnical"); }, group: "school" },
  { value: "vocational", get label() { return tr("education.vocationalSchoolBhsBmsProfessionalHigh"); }, group: "school" },
  { value: "ib", get label() { return tr("education.internationalSchoolIbDiploma"); }, group: "school" },
  { value: "school-leaver", get label() { return tr("education.finishedSchoolNotAtUniversityYet"); }, group: "school" },
  { value: "bachelor", get label() { return tr("education.bachelorStudent"); }, group: "bachelor" },
  { value: "bachelor-done", get label() { return tr("education.finishedABachelorsDegree"); }, group: "graduate" },
  { value: "master", get label() { return tr("education.mastersStudent"); }, group: "master" },
  { value: "master-done", get label() { return tr("education.finishedAMastersDegree"); }, group: "graduate" },
  { value: "phd", get label() { return tr("education.phdStudentOrResearcher"); }, group: "phd" },
  { value: "working", get label() { return tr("education.workingNotStudying"); }, group: "graduate" },
  { value: "other", get label() { return tr("education.other"); }, group: null },
] as const satisfies readonly { value: string; label: string; group: Group | null }[];

export type Education = (typeof EDUCATION)[number]["value"];

export const GROUP_LABEL: Record<Group, string> = {
  get school() { return tr("education.schoolPupils"); },
  get bachelor() { return tr("education.bachelorStudents"); },
  get master() { return tr("education.mastersStudents"); },
  get phd() { return tr("education.phdStudents"); },
  get graduate() { return tr("education.graduates"); },
};

export function groupOf(e: string): Group | null {
  return EDUCATION.find((x) => x.value === e)?.group ?? null;
}

export function isStudent(e: string): boolean {
  return ["middle-school", "gymnasium", "htl", "vocational", "ib", "bachelor", "master", "phd"].includes(e);
}

// Profiles saved before the detailed list used four broad values.
export function migrateEducation(old: string): Education {
  if (old === "secondary" || old === "austrian-school-abroad") return "gymnasium";
  if (old === "university") return "bachelor";
  return EDUCATION.some((x) => x.value === old) ? (old as Education) : "other";
}

// The school-leaving diploma. Some countries treat diplomas from their own schools abroad like local ones.
export const DIPLOMAS: { value: string; label: string }[] = [
  { value: "national", get label() { return tr("education.theStateSchoolLeavingExamOf"); } },
  { value: "austrian-matura", get label() { return tr("education.austrianMaturaReifeprFungAustrianSchool"); } },
  { value: "german-abitur", get label() { return tr("education.germanAbiturGermanSchoolAbroad"); } },
  { value: "italian-maturita", get label() { return tr("education.italianMaturitItalianSchoolAbroad"); } },
  { value: "ib", get label() { return tr("education.ibDiplomaInternationalBaccalaureate"); } },
  { value: "a-levels", get label() { return tr("education.aLevelsBritishCurriculum"); } },
  { value: "us-diploma", get label() { return tr("education.americanHighSchoolDiplomaWithSat"); } },
  { value: "other", get label() { return tr("education.otherOrNotSureYet"); } },
];

export function diplomaLabel(value: string | undefined): string {
  return DIPLOMAS.find((d) => d.value === value)?.label ?? DIPLOMAS[0].label;
}
