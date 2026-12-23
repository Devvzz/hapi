import { groupOf } from "./education";
import { tr } from "./i18n";
import type { Profile, Program } from "./types";

// Every subject a student might want to study, in groups. A programme belongs to a subject when the
// subject's words appear in its name or field notes (English, German and Italian names are covered).
export type Subject = { value: string; label: string; re: RegExp };
export type SubjectGroup = { label: string; subjects: Subject[] };

export const SUBJECT_GROUPS: SubjectGroup[] = [
  {
    get label() { return tr("fields.computersIt"); },
    subjects: [
      { value: "computer-science", get label() { return tr("fields.computerScience"); }, re: /informati[ck]|computer science|software|\bcs\b|computing|informatica/i },
      { value: "ai-data", get label() { return tr("fields.aiDataScience"); }, re: /artificial intelligence|\bai\b|data science|machine learning|\bdata\b|intelligenza artificiale/i },
      { value: "cybersecurity", get label() { return tr("fields.cybersecurity"); }, re: /cyber|security|sicherheit/i },
      { value: "information-systems", get label() { return tr("fields.businessItInformationSystems"); }, re: /wirtschaftsinformatik|information systems|business informatics|business it|business-tech/i },
    ],
  },
  {
    get label() { return tr("fields.engineeringArchitecture"); },
    subjects: [
      { value: "mechanical", get label() { return tr("fields.mechanicalEngineering"); }, re: /mechanical|maschinenbau|meccanica/i },
      { value: "electrical", get label() { return tr("fields.electricalElectronicEngineering"); }, re: /electr|elektro|elettronica|elettrica|telecom/i },
      { value: "civil", get label() { return tr("fields.civilEngineering"); }, re: /civil|bauingenieur|civile/i },
      { value: "chemical", get label() { return tr("fields.chemicalProcessEngineering"); }, re: /chemical engineering|verfahrenstechnik|process engineering|chimica/i },
      { value: "industrial", get label() { return tr("fields.industrialManagementEngineering"); }, re: /industrial|wirtschaftsingenieur|management engineering|gestionale/i },
      { value: "robotics", get label() { return tr("fields.roboticsMechatronics"); }, re: /robot|mechatron|automat/i },
      { value: "aerospace", get label() { return tr("fields.aerospaceAutomotive"); }, re: /aerospace|aeronaut|automotive|fahrzeug|aerospaziale/i },
      { value: "energy", get label() { return tr("fields.energyEnvironmentalEngineering"); }, re: /energy|energie|environmental engineering|ambientale/i },
      { value: "engineering-general", get label() { return tr("fields.generalEngineering"); }, re: /engineer|ingenieur|ingegneria|polytech/i },
      { value: "architecture", get label() { return tr("fields.architecture"); }, re: /architect|architettura/i },
    ],
  },
  {
    get label() { return tr("fields.mathsNaturalSciences"); },
    subjects: [
      { value: "mathematics", get label() { return tr("fields.mathematics"); }, re: /math|matematica|\bmaths\b/i },
      { value: "physics", get label() { return tr("fields.physics"); }, re: /physics|physik\b|fisica/i },
      { value: "chemistry", get label() { return tr("fields.chemistry"); }, re: /chemistry|chemie\b|chimica\b/i },
      { value: "biology", get label() { return tr("fields.biologyLifeSciences"); }, re: /biolog|life science|biotech|biowissenschaft/i },
      { value: "earth", get label() { return tr("fields.earthEnvironmentalScience"); }, re: /geolog|geoscience|earth science|environmental science|umweltwissenschaft/i },
      { value: "statistics", get label() { return tr("fields.statistics"); }, re: /statist/i },
    ],
  },
  {
    get label() { return tr("fields.businessEconomics"); },
    subjects: [
      { value: "business", get label() { return tr("fields.businessManagement"); }, re: /business|betriebswirt|\bbwl\b|management|administration|economia aziendale/i },
      { value: "economics", get label() { return tr("fields.economics"); }, re: /econom|volkswirt|\bvwl\b|economia/i },
      { value: "finance", get label() { return tr("fields.financeAccounting"); }, re: /financ|accounting|banking|finanz/i },
      { value: "marketing", get label() { return tr("fields.marketing"); }, re: /marketing/i },
      { value: "international-business", get label() { return tr("fields.internationalBusiness"); }, re: /international business|internationale betriebswirt|international management/i },
      { value: "tourism", get label() { return tr("fields.tourismHospitality"); }, re: /touris|hospitality|hotel/i },
    ],
  },
  {
    get label() { return tr("fields.medicineHealth"); },
    subjects: [
      { value: "medicine", get label() { return tr("fields.medicine"); }, re: /\bmedicine\b|humanmedizin|medicina|\bmd\b/i },
      { value: "dentistry", get label() { return tr("fields.dentistry"); }, re: /dent|zahnmedizin|odontoiatria/i },
      { value: "pharmacy", get label() { return tr("fields.pharmacy"); }, re: /pharma|farmacia/i },
      { value: "nursing", get label() { return tr("fields.nursingCare"); }, re: /nursing|pflege|infermieristica|physiotherap|midwi/i },
      { value: "nutrition", get label() { return tr("fields.nutritionFoodScience"); }, re: /nutrition|ernährung|food|lebensmittel|alimentazione/i },
      { value: "sport", get label() { return tr("fields.sportScience"); }, re: /\bsport|beweg|scienze motorie/i },
    ],
  },
  {
    get label() { return tr("fields.lawPolitics"); },
    subjects: [
      { value: "law", get label() { return tr("fields.law"); }, re: /\blaw\b|\blaws\b|jus\b|rechtswissenschaft|giurisprudenza|legal/i },
      { value: "politics", get label() { return tr("fields.politicsInternationalRelations"); }, re: /politic|international relations|internationale beziehungen|scienze politiche/i },
      { value: "public-admin", get label() { return tr("fields.publicAdministration"); }, re: /public administration|public policy|verwaltung/i },
    ],
  },
  {
    get label() { return tr("fields.socialSciencesEducation"); },
    subjects: [
      { value: "psychology", get label() { return tr("fields.psychology"); }, re: /psycholog|psicologia/i },
      { value: "sociology", get label() { return tr("fields.sociology"); }, re: /sociolog|soziolog/i },
      { value: "education", get label() { return tr("fields.educationTeaching"); }, re: /\beducation|teaching|pädagog|lehramt|scienze della formazione/i },
      { value: "communication", get label() { return tr("fields.communicationMedia"); }, re: /communication (studies|science)|media studies|journalis|kommunikationswissenschaft|scienze della comunicazione/i },
      { value: "social-work", get label() { return tr("fields.socialWork"); }, re: /social work|soziale arbeit/i },
    ],
  },
  {
    get label() { return tr("fields.languagesHumanities"); },
    subjects: [
      { value: "english", get label() { return tr("fields.englishEnglishStudies"); }, re: /english (studies|literature|language and|philology)|anglist|lingue e letterature straniere/i },
      { value: "german-studies", get label() { return tr("fields.germanStudies"); }, re: /germanist|german studies|deutsche philologie/i },
      { value: "languages", get label() { return tr("fields.languagesTranslationLinguistics"); }, re: /translation|linguist|languages|übersetz|lingue|dolmetsch/i },
      { value: "literature", get label() { return tr("fields.literature"); }, re: /literatur|letteratura|\bliterature\b/i },
      { value: "history", get label() { return tr("fields.history"); }, re: /\bhistory\b|geschichte|storia/i },
      { value: "philosophy", get label() { return tr("fields.philosophy"); }, re: /philosoph|filosofia/i },
    ],
  },
  {
    get label() { return tr("fields.artsDesign"); },
    subjects: [
      { value: "design", get label() { return tr("fields.designFashion"); }, re: /fashion|(graphic|industrial|product|interior|communication|visual|game|interaction|digital) design|^design/i },
      { value: "fine-arts", get label() { return tr("fields.fineArts"); }, re: /fine art|bildende kunst|belle arti|\bart\b/i },
      { value: "music", get label() { return tr("fields.music"); }, re: /music|musik|musica/i },
      { value: "film", get label() { return tr("fields.filmMediaProduction"); }, re: /\bfilm\b|media production|cinema(?!.*engineer)/i },
    ],
  },
  {
    get label() { return tr("fields.agricultureEnvironment"); },
    subjects: [
      { value: "agriculture", get label() { return tr("fields.agriculture"); }, re: /agricult|agrar|agraria/i },
      { value: "environment", get label() { return tr("fields.environmentSustainability"); }, re: /sustainab|nachhaltig|environment|umwelt/i },
      { value: "veterinary", get label() { return tr("fields.veterinaryMedicine"); }, re: /veterin/i },
    ],
  },
];

export const SUBJECTS: Subject[] = SUBJECT_GROUPS.flatMap((g) => g.subjects);
const BY_VALUE = new Map(SUBJECTS.map((s) => [s.value, s]));

export function subjectLabel(value: string): string {
  return BY_VALUE.get(value)?.label ?? value;
}

const textOf = (p: Program) => `${p.program ?? ""} ${p.fields ?? ""}`;

// The programmes never change while the app runs, so each one is read once; sorting asks for this thousands of times.
const FOUND = new WeakMap<Program, string[]>();
export function subjectsOf(p: Program): string[] {
  let found = FOUND.get(p);
  if (!found) {
    const text = textOf(p);
    found = SUBJECTS.filter((s) => s.re.test(text)).map((s) => s.value);
    FOUND.set(p, found);
  }
  return found;
}

// Subjects a typed wish points to, e.g. "english lit" -> English, Literature.
export function subjectsFromText(text: string): string[] {
  const t = text.trim().toLowerCase();
  if (t.length < 2) return [];
  return SUBJECTS.filter((s) => s.label.toLowerCase().includes(t) || t.split(/[\s,/&]+/).some((w) => w.length >= 3 && (s.re.test(w) || s.label.toLowerCase().includes(w)))).map(
    (s) => s.value,
  );
}

// How well a programme fits what the student wants: picked subjects plus a typed wish.
// 0 means no match; higher is better. Both empty means everything fits equally (score 0, no filtering).
export function studyScore(p: Program, picked: string[], wish = ""): number {
  const mine = subjectsOf(p);
  let score = picked.filter((v) => mine.includes(v)).length;
  const w = wish.trim().toLowerCase();
  if (w.length >= 2) {
    if (textOf(p).toLowerCase().includes(w)) score += 3;
    score += subjectsFromText(w).filter((v) => mine.includes(v)).length;
  }
  return score;
}

export type Degree = "bachelor" | "master";

export function degreeOf(p: Program): Degree {
  return p.degree ?? "bachelor";
}

// Someone at school looks for a bachelor; anyone further along looks for a master.
export function degreeFor(profile: Profile): Degree {
  if (profile.degree) return profile.degree;
  const g = groupOf(profile.schoolType);
  return g === "school" || g === null ? "bachelor" : "master";
}

export function wantsSomething(picked: string[], wish = ""): boolean {
  return picked.length > 0 || wish.trim().length >= 2;
}
