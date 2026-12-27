import { tr } from "./i18n";
import { EU_FEE_COUNTRIES, paysEuFees, resolveCountry } from "./countries";
import { toEur } from "./currency";
import type { Profile, Program } from "./types";

export type Price = {
  min: number | null;
  max: number | null;
  basis: string; // which fee applies to this student
  notes: string[];
  confirmed: boolean;
  euFeeUnknown: boolean; // an EU/EEA student is shown the non-EU fee because the page gives no other
};

type Range = { min: number | null; max: number | null } | null;

// Every price is compared with a budget in euro and shown in euro, so amounts in pounds, crowns or dollars are converted.
function inEuro(r: { min: number | null; max: number | null; currency: string }): Range {
  const euro = (n: number | null) => (n === null ? null : r.currency === "EUR" ? n : toEur(n, r.currency));
  return { min: euro(r.min), max: euro(r.max) };
}

const SLOVENIA_LOCAL_FEE = ["Bosnia and Herzegovina", "Kosovo", "Montenegro", "North Macedonia", "Serbia"];

function range(p: Program, eu: boolean): Range {
  if (eu) {
    if (p.tuitionEuPerYear) return inEuro(p.tuitionEuPerYear);
    // Curated entries list the non-EU fee; EU/EEA citizens pay nothing in Austria and Germany.
    if (p.dataset === "curated" && (p.country === "Austria" || p.country === "Germany")) return { min: 0, max: 0 };
  }
  if (p.tuitionNonEuPerYear) return inEuro(p.tuitionNonEuPerYear);
  if (p.tuitionPerYear) return inEuro({ min: p.tuitionPerYear.amount, max: p.tuitionPerYear.amount, currency: p.tuitionPerYear.currency });
  if (p.tuitionPerSemester?.amount != null) return inEuro({ min: p.tuitionPerSemester.amount * 2, max: p.tuitionPerSemester.amount * 2, currency: p.tuitionPerSemester.currency });
  return null;
}

// The tuition this student would pay per year, based on nationality and school.
export function priceFor(p: Program, profile: Profile): Price {
  const eu = profile.nationality ? paysEuFees(profile.nationality) : false;
  const notes: string[] = [];
  let r = range(p, eu);
  let basis = eu ? tr("price.euEeaFee") : profile.nationality ? tr("price.nonEuFee") : tr("price.nonEuFeeAddYourNationality");

  if (!eu && profile.austrianSchool && p.country === "Austria") {
    const euRange = range(p, true);
    if (r && euRange) r = { min: euRange.min, max: r.max };
    basis = tr("price.nonEuFeeLowerWithEqual");
    notes.push(tr("price.graduatesOfAustrianSchoolsAbroadCan"));
  }
  // Slovenian public universities let citizens of these Western Balkan countries study for the EU (local) fee.
  if (!eu && p.country === "Slovenia" && SLOVENIA_LOCAL_FEE.includes(profile.nationality)) {
    const euRange = range(p, true);
    if (euRange) r = euRange;
    basis = tr("price.localFeeWesternBalkansAgreement");
    notes.push(tr("price.citizensOfNationalityPayTheSame", { nationality: profile.nationality }));
  }
  const local = p.tuitionLocalPerYear;
  const isLocal = Boolean(local?.countries.includes(profile.nationality));
  if (local && isLocal) {
    r = inEuro(local);
    basis = tr("price.localFee");
  }
  if (p.country === "Italy") notes.push(tr("price.inItalyTheFeeUsuallyDepends"));
  if (p.country === "Switzerland") notes.push(tr("price.mostSwissUniversitiesChargeMoreIf"));

  // In an EU/EEA country the only fee found is the one for other nationalities: an EU/EEA student usually pays less.
  const euFeeUnknown = eu && r?.min != null && !p.tuitionEuPerYear && p.dataset !== "curated" && EU_FEE_COUNTRIES.includes(resolveCountry(p.country) ?? p.country);
  if (euFeeUnknown) basis = tr("price.nonEuFeeYoursMayBeLower");
  const currency = (isLocal ? local?.currency : p.tuitionNonEuPerYear?.currency) ?? "EUR";
  if (currency !== "EUR" && r?.min) notes.push(tr("price.convertedFromCurrency", { currency }));

  const extra = p.otherFeesPerYear ? (currency === "EUR" ? p.otherFeesPerYear : (toEur(p.otherFeesPerYear, currency) ?? 0)) : 0;
  const min = r?.min != null ? r.min + extra : null;
  const max = r?.max != null ? r.max + extra : min;
  const confidence = p.tuitionNonEuPerYear?.confidence;
  const confirmed = r !== null && (isLocal || (confidence !== "estimate" && confidence !== "needs-check")) && !euFeeUnknown;
  return { min, max, basis, notes, confirmed, euFeeUnknown };
}

export function formatPrice(price: Price): string {
  if (price.min === null) return tr("common.checkYourself");
  const f = (n: number) => `€${Math.round(n).toLocaleString("en-GB")}`;
  return price.max !== null && price.max !== price.min ? `${f(price.min)}–${f(price.max)}` : f(price.min);
}
