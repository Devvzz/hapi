import { groupOf } from "./education";
import { degreeOf } from "./fields";
import { tr } from "./i18n";
import { formatPrice, priceFor, type Price } from "./price";
import { LEVELS } from "./profile";
import type { Profile, Program } from "./types";

export type Eligibility = {
  status: "ok" | "warn" | "no";
  reasons: string[];
  tuitionPerYear: { min: number | null; max: number | null } | null;
  price: Price;
};

const LANGS = ["English", "German", "Italian", "French", "Spanish", "Czech", "Hungarian", "Dutch", "Portuguese", "Lithuanian", "Korean", "Japanese", "Greek", "Polish", "Finnish", "Croatian", "Estonian", "Latvian"];
// Typical level when a page does not state one: German-taught degrees usually ask for C1 (e.g. DSH-2), others B2.
const DEFAULT_LEVEL: Record<string, string> = { German: "C1" };

function rank(level: string): number {
  return LEVELS.indexOf(level as (typeof LEVELS)[number]);
}

// Reads what a programme asks for out of the research text, e.g. "German (some English)", "English (+German B1)" or "Italian/English".
export function requiredLanguages(text: string): { anyOf: boolean; needs: { language: string; level: string }[] } {
  if (/^not\b/i.test(text)) return { anyOf: false, needs: [] }; // "Not confirmed", "Not found in English": nothing known
  const extra = text.match(/\(\+([^)]*)\)/)?.[1] ?? "";
  // Notes in brackets and remarks after a semicolon do not name a teaching language.
  const main = text.replace(/\([^)]*\)/g, " ").split(";")[0].replace(/,?\s*some English/i, "");
  const inText = (t: string) => LANGS.filter((l) => t.toLowerCase().includes(l.toLowerCase()));
  const taught = inText(main);
  const found = [...new Set([...taught, ...inText(extra)])];
  const only = taught.length === 1 && !extra ? text.split(";")[0].match(/\b([ABC][12])\b/)?.[1] : undefined;
  const needs = found.map((language) => ({ language, level: text.match(new RegExp(`${language}[ (]*([ABC][12])\\b`, "i"))?.[1] ?? only ?? DEFAULT_LEVEL[language] ?? "B2" }));
  return { anyOf: !extra && !/^mixed/i.test(text) && /\/|\bor\b/i.test(main), needs };
}

// today (ISO day) also checks whether the application date is over.
export function checkProgram(p: Program, profile: Profile, today?: string | null): Eligibility {
  const reasons: string[] = [];
  let status: Eligibility["status"] = "ok";
  const worsen = (to: "warn" | "no") => {
    if (to === "no" || status === "ok") status = to;
  };

  // A master needs a finished bachelor first.
  if (degreeOf(p) === "master") {
    const group = groupOf(profile.schoolType);
    if (group === "school") {
      worsen("no");
      reasons.push(tr("eligibility.masterNeedsABachelor"));
    } else if (group === "bachelor") {
      reasons.push(tr("eligibility.masterAfterYourBachelor"));
    } else if (group === null || profile.schoolType === "working") {
      worsen("warn"); // the profile does not say whether there is a degree
      reasons.push(tr("eligibility.masterOnlyWithABachelor"));
    }
  }

  // Language
  if (p.language) {
    const { anyOf, needs } = requiredLanguages(p.language);
    const meets = needs.map((n) => {
      const mine = profile.languages.find((l) => l.language.toLowerCase() === n.language.toLowerCase());
      return { ...n, mine: mine?.level ?? null, ok: mine ? rank(mine.level) >= rank(n.level) : false };
    });
    const passed = anyOf ? meets.some((m) => m.ok) : meets.every((m) => m.ok);
    if (needs.length === 0) {
      worsen("warn");
      reasons.push(tr("eligibility.teachingLanguageLanguageCheckTheLevel", { language: p.language }));
    } else if (passed) {
      reasons.push(tr("eligibility.languageOkTaughtInLanguage", { language: p.language }));
    } else {
      const missing = meets.filter((m) => !m.ok).map((m) => `${m.language} ${m.level}${m.mine ? tr("eligibility.youHaveMine", { mine: m.mine }) : ""}`);
      const close = meets.some((m) => m.mine && rank(m.mine) === rank(m.level) - 1);
      worsen(close ? "warn" : "no");
      reasons.push(tr("eligibility.needsExtra", { extra: missing.join(anyOf ? ` ${tr("common.or")} ` : ` ${tr("common.and")} `) }));
    }
  }

  // Tuition against budget, using the fee this student would pay (living costs come on top)
  const price = priceFor(p, profile);
  const label = formatPrice(price);
  if (price.min !== null) {
    if (profile.budgetPerYear !== null && price.min > profile.budgetPerYear && !price.euFeeUnknown) {
      worsen("no");
      reasons.push(tr("eligibility.yourFeeBasisLabelYearIs", { basis: price.basis, label }));
    } else if (profile.budgetPerYear !== null && (price.max ?? price.min) > profile.budgetPerYear) {
      worsen("warn");
      reasons.push(tr("eligibility.yourFeeBasisLabelYearMay", { basis: price.basis, label }));
    } else {
      reasons.push(tr("eligibility.yourFeeBasisAboutLabelYear", { basis: price.basis, label }));
    }
  } else {
    worsen("warn");
    reasons.push(tr("eligibility.tuitionCheckYourself"));
  }

  if (price.euFeeUnknown) worsen("warn");
  const confidence = p.tuitionNonEuPerYear?.confidence;
  if (confidence === "estimate" || confidence === "needs-check") {
    worsen("warn");
    reasons.push(tr("eligibility.feeIsNotConfirmedByThe"));
  }
  if (today && p.applyBy && p.applyBy < today) {
    worsen("warn");
    reasons.push(tr("eligibility.applicationDatePassed"));
  } else if (p.deadlineCycle) {
    worsen("warn");
    reasons.push(tr("eligibility.deadlineIsFromThePreviousCycle"));
  }
  return { status, reasons, tuitionPerYear: price.min === null ? null : { min: price.min, max: price.max }, price };
}
