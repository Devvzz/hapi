"use client";

import { tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { opportunities, programs } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { GROUP_LABEL } from "@/lib/education";
import { compareMatches, matchOpportunity } from "@/lib/match";
import { useNow } from "@/lib/storage";
import { useProfile } from "@/lib/use-profile";
import type { Opportunity } from "@/lib/types";

// Where each scholarship lets you study: from its tags, plus ids whose tags do not name a country.
const TAG_COUNTRY: Record<string, string> = {
  get italy() { return tr("scholarshipsList.italy"); }, get "study-in-italy"() { return tr("scholarshipsList.italy"); }, get austria() { return tr("scholarshipsList.austria"); }, get "study-in-austria"() { return tr("scholarshipsList.austria"); }, get germany() { return tr("scholarshipsList.germany"); },
  get "study-in-germany"() { return tr("scholarshipsList.germany"); }, get netherlands() { return tr("scholarshipsList.netherlands"); }, get switzerland() { return tr("scholarshipsList.switzerland"); }, get france() { return tr("scholarshipsList.france"); }, get "study-in-france"() { return tr("scholarshipsList.france"); },
  uk: "United Kingdom", get ireland() { return tr("scholarshipsList.ireland"); }, get japan() { return tr("scholarshipsList.japan"); }, get usa() { return tr("scholarshipsList.unitedStates"); },
};
const ID_COUNTRIES: Record<string, string[]> = {
  "stipendium-hungaricum": ["Hungary"], "turkiye-burslari": ["Turkey"], "czech-albania": ["Czechia"], "slovak-gov": ["Slovakia"],
  "slovak-nsp": ["Slovakia"], "nawa-banach": ["Poland"], "romania-gov": ["Romania"], "csc-china": ["China"],
  "visegrad-scholarship": ["Czechia", "Hungary", "Poland", "Slovakia"], "mext-albania": ["Japan"], "fulbright-al": ["United States"],
  "erasmus-mundus": ["many"],
};

function countriesOf(o: Opportunity): string[] {
  const fromTags = o.tags.map((t) => TAG_COUNTRY[t]).filter(Boolean);
  return [...new Set([...fromTags, ...(ID_COUNTRIES[o.id] ?? [])])];
}

const VERDICT = { fits: "bg-emerald-100 text-emerald-800", check: "bg-amber-100 text-amber-800", "not-eligible": "bg-rose-100 text-rose-800" } as const;
const VERDICT_TEXT = { get fits() { return tr("common.youCanApply"); }, get check() { return tr("common.check"); }, get "not-eligible"() { return tr("scholarshipsList.notForYou"); } } as const;

export function ScholarshipsList({ countries }: { countries: string[] }) {
  const [profile] = useProfile();
  const now = useNow();
  const [showAll, setShowAll] = useState(false);

  const all = useMemo(() => {
    if (!now) return [];
    return opportunities
      .filter((o) => o.type === "scholarship")
      .map((o) => ({ o, m: matchOpportunity(o, profile, now), where: countriesOf(o) }))
      .filter(({ where }) => countries.length === 0 || where.includes("many") || countries.some((c) => where.includes(c)))
      .sort((a, b) => compareMatches(a, b, "match"));
  }, [profile, now, countries]);
  const sure = all.filter(({ m }) => m.verdict === "fits");
  const national = showAll ? all : sure;

  const universityNotes = useMemo(() => {
    const seen = new Map<string, { university: string; city?: string; note: string; source: string | undefined }>();
    for (const p of programs) {
      if (countries.length > 0 && !countries.includes(p.country)) continue;
      if (!p.scholarships || seen.has(p.universityId)) continue;
      if (/^(none|almost none|no )/i.test(p.scholarships.trim())) continue;
      seen.set(p.universityId, { university: p.university, city: p.city, note: p.scholarships, source: p.sources[0] });
    }
    return [...seen.values()].sort((a, b) => a.university.localeCompare(b.university));
  }, [countries]);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{tr("scholarshipsList.scholarshipsYouApplyToDirectlyExtra", { extra: countries.length > 0 ? ` (${countries.join(", ")})` : "" })}</h2>
        {national.length === 0 && <p className="text-sm text-slate-600">{tr("scholarshipsList.noScholarshipHereThatYouCan")}</p>}
        {all.length > sure.length && (
          <p className="text-xs text-slate-500">
            {showAll ? tr("scholarshipsList.showingAllIncludingOnesThatDo") : tr("scholarshipsList.countMoreDoNotApplyTo", { count: all.length - sure.length })}{" "}
            <button onClick={() => setShowAll(!showAll)} className="underline">
              {showAll ? tr("common.showOnlyWhatICanApply") : tr("common.showThem")}
            </button>
          </p>
        )}
        <ul className="grid gap-3 md:grid-cols-2">
          {national.map(({ o, m, where }) => (
            <li key={o.id} className="space-y-1 rounded-xl border border-slate-200 bg-panel p-4 text-sm shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{o.provider}</p>
                  <h3 className="font-semibold">{o.title}</h3>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${VERDICT[m.verdict]}`}>{VERDICT_TEXT[m.verdict]}</span>
              </div>
              <p className="text-xs text-slate-600">
                {tr("scholarshipsList.studyInExtra", { extra: where.includes("many") ? tr("scholarshipsList.manyCountries") : where.join(", ") || tr("scholarshipsList.seePage") })}
                {o.eligibility.levels ? tr("scholarshipsList.forValue", { value: o.eligibility.levels.map((l) => GROUP_LABEL[l]).join(", ") }) : ""}
              </p>
              <p className="text-xs text-slate-600">
                {tr("common.deadlineDate", { date: formatDate(o.deadline) })}
                {o.applyOpens ? tr("scholarshipsList.opensDate", { date: formatDate(o.applyOpens) }) : ""}
              </p>
              {m.reasons.length > 0 && <p className="text-xs text-slate-600">{m.reasons.join(" · ")}</p>}
              {o.note && <p className="text-xs text-slate-500">{o.note}</p>}
              <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-700 underline">
                {tr("common.officialPage")}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{tr("scholarshipsList.scholarshipsAtTheUniversities")}</h2>
        <p className="text-xs text-slate-500">{tr("scholarshipsList.fromOurUniversityResearchAmountsAnd")}</p>
        {universityNotes.length === 0 && <p className="text-sm text-slate-600">{tr("scholarshipsList.noUniversityScholarshipNotesForThese")}</p>}
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-panel">
          {universityNotes.map((u) => (
            <li key={u.university} className="p-3 text-sm">
              <p className="font-medium">
                {u.university}
                {u.city ? <span className="font-normal text-slate-500"> · {u.city}</span> : null}
              </p>
              <p className="text-slate-700">{u.note}</p>
              {u.source && (
                <a href={u.source} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-700 underline">
                  {tr("scholarshipsList.universityPage")}
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
