import { tr } from "./i18n";
import { EU_FEE_COUNTRIES, resolveCountry } from "./countries";
import { formatDate } from "./dates";
import { requiredLanguages } from "./eligibility";
import type { Profile, Program } from "./types";

// The step-by-step path from "I want to apply" to "I live there", for one programme.
// Only the application deadline is official. Every other date is a suggestion worked out backwards from it.

export type RoadStep = {
  key: "language" | "test" | "apply" | "visa" | "housing" | "arrive";
  title: string;
  detail: string;
  due: string | null; // ISO day
  official: boolean;
};

// The autumn 2027 intake starts around October in most countries.
export const START = "2027-10-01";

const CERTS: Record<string, string> = {
  get English() { return tr("roadmap.ieltsAcademicToeflIbtOrCambridge"); },
  get German() { return tr("roadmap.sdGoetheZertifikatTestdafOrDsh"); },
  get Italian() { return tr("roadmap.cilsOrCeli"); },
  Spanish: "DELE",
  get French() { return tr("roadmap.delfOrDalf"); },
  get Portuguese() { return tr("roadmap.capleCelpeBras"); },
  get Hungarian() { return tr("roadmap.theUniversitysOwnLanguageTest"); },
  get Czech() { return tr("roadmap.theUniversitysOwnLanguageTest"); },
};

function shift(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function needsVisa(nationality: string, to: string): boolean {
  const country = resolveCountry(to) ?? to; // the data writes "UAE"
  if (!nationality || nationality === country) return false;
  return !(EU_FEE_COUNTRIES.includes(nationality) && EU_FEE_COUNTRIES.includes(country));
}

export function buildRoadmap(p: Program, profile: Profile): RoadStep[] {
  const steps: RoadStep[] = [];
  // Where one of several languages is enough, the one the student already speaks.
  const { anyOf, needs } = requiredLanguages(p.language ?? "");
  const speaks = (language: string) => profile.languages.find((l) => l.language === language);
  const lang = ((anyOf && needs.find((n) => speaks(n.language))) || needs[0])?.language ?? "";
  const known = speaks(lang);
  const cert = CERTS[lang] ?? tr("roadmap.anAcceptedLanguageCertificate");
  steps.push({
    key: "language",
    title: tr("roadmap.languageCertificateExtra", { extra: lang ? ` (${lang})` : "" }),
    detail: tr("roadmap.takeCertResultsTakeAboutTwo", { cert, extra: known ? tr("roadmap.youToldHapiYouAreLevel", { level: known.level }) : "" }),
    due: p.applyBy ? shift(p.applyBy, -21) : null,
    official: false,
  });
  if (p.entryTest === "yes") {
    steps.push({
      key: "test",
      title: tr("roadmap.registerForTheEntryTest"),
      detail: tr("roadmap.thisProgrammeHasAnEntryTest"),
      due: p.applyBy ? shift(p.applyBy, -14) : null,
      official: false,
    });
  }
  // Some universities take applications until just before the start, which is too late for anyone who needs a visa.
  const visa = needsVisa(profile.nationality, p.country);
  const visaDay = shift(START, -75);
  const early = visa && p.applyBy && shift(p.applyBy, 21) > shift(START, -30) ? shift(visaDay, -21) : null;
  steps.push({
    key: "apply",
    title: tr("roadmap.sendYourApplication"),
    detail: [p.applicationFeeShort ? tr("roadmap.applicationFeeApplicationfeeshort", { applicationFeeShort: p.applicationFeeShort }) : null, tr("roadmap.uploadYourSchoolCertificatesLanguageCertificate"), early ? tr("roadmap.sendItEarlierForTheVisa", { date: formatDate(early) }) : null].filter(Boolean).join(" "),
    due: p.applyBy ?? null,
    official: Boolean(p.applyBy),
  });
  if (visa) {
    steps.push({
      key: "visa",
      title: tr("roadmap.studentVisaOrResidencePermit"),
      detail: tr("roadmap.asACitizenOfNationalityYou", { nationality: profile.nationality, country: p.country }),
      due: !early && p.applyBy && shift(p.applyBy, 21) > visaDay ? shift(p.applyBy, 21) : visaDay,
      official: false,
    });
  }
  steps.push({
    key: "housing",
    title: tr("roadmap.findHousing"),
    detail: tr("roadmap.applyForAStudentDormRight"),
    due: shift(START, -60),
    official: false,
  });
  steps.push({
    key: "arrive",
    title: tr("roadmap.arriveAndEnrol"),
    detail: tr("roadmap.arriveAboutAWeekEarlyTo"),
    due: shift(START, -7),
    official: false,
  });
  // In date order; steps without a date keep their place.
  const at = (s: RoadStep) => (s.key === "apply" && early) || s.due;
  return steps.map((s, i) => ({ s, i, at: at(s) })).sort((a, b) => (a.at && b.at ? a.at.localeCompare(b.at) : 0) || a.i - b.i).map(({ s }) => s);
}
