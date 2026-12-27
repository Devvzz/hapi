"use client";

import { aiAllowed } from "@/lib/ai-consent";
import { countryName } from "@/lib/countries";
import { plain } from "@/lib/clean-text";
import { countryLabel, getLang, tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import Link from "next/link";
import { useMemo, useState } from "react";
import { costs, FOCUS_COUNTRIES, programs } from "@/lib/data";
import { checkProgram, type Eligibility } from "@/lib/eligibility";
import { formatPrice } from "@/lib/price";
import { formatDate } from "@/lib/dates";
import { diplomaLabel } from "@/lib/education";
import { degreeFor, degreeOf, studyScore, subjectLabel, subjectsOf, wantsSomething } from "@/lib/fields";
import { EMPTY_LOG, EMPTY_MARKS, EMPTY_PLAN, STORAGE, addLog, profileIsSet, type UniMark } from "@/lib/profile";
import { isoDay } from "@/lib/calendar";
import { useNow, useStored } from "@/lib/storage";
import { useProfile } from "@/lib/use-profile";
import type { PlanRow, Program } from "@/lib/types";
import { ScholarshipsList } from "./scholarships-list";
import { STATUS, StatusPill } from "./status-pill";
import { StudyPicker } from "./study-picker";

const RANK: Record<Eligibility["status"], number> = { ok: 0, warn: 1, no: 2 };
const HAS_MASTERS = programs.some((p) => degreeOf(p) === "master");
const OTHER_COUNTRIES = [...new Set(programs.map((p) => countryName(p.country)))].filter((c) => !FOCUS_COUNTRIES.includes(c)).sort();

type Explanation = { summary: string; nextSteps: string[] };

// Research notes like "None", "Check" or only "Erasmus+" (exchange funding) do not count as offering scholarships.
function hasScholarships(note: string | null): boolean {
  const t = (note ?? "").trim();
  return t !== "" && !/^(none|almost none|no|check)\b/i.test(t) && !/^erasmus\+?\.?$/i.test(t);
}
// Cities the data writes in the local or the English way; the search finds both.
const CITY_NAMES = ["Vienna Wien Vjenë", "Munich München Mynih", "Cologne Köln", "Nuremberg Nürnberg", "Milan Milano", "Rome Roma Romë", "Turin Torino", "Florence Firenze", "Venice Venezia", "Naples Napoli", "Padua Padova", "Prague Praha", "Lisbon Lisboa", "Geneva Genève", "Zurich Zürich"];
function cityNames(city: string | undefined): string {
  const words = plain(city ?? "").split(/[^a-z]+/);
  return CITY_NAMES.filter((names) => plain(names).split(" ").some((n) => words.includes(n))).join(" ");
}
type Row = { p: Program; e: Eligibility };
type Uni = { id: string; name: string; city?: string; country: string; type?: string; rows: Row[]; best: Eligibility["status"]; cheapest: number | null; dearest: number | null; cheapestLabel: string | null; scholarships: string | null; feeRule: string | null };

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition-all duration-200 ${
    on ? "border-transparent bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:text-slate-900"
  }`;

// Pick one or many countries. Nothing picked means "not sure yet": every country is shown.
function CountryPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (c: string) => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c]);
  const extra = value.filter((c) => !FOCUS_COUNTRIES.includes(c));
  const left = OTHER_COUNTRIES.filter((c) => !value.includes(c)).sort((a, b) => countryLabel(a).localeCompare(countryLabel(b)));
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-panel p-4">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-violet-300">{tr("universitiesList.whereDoYouWantToStudy")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => onChange([])} className={chip(value.length === 0)} aria-pressed={value.length === 0}>
          {tr("common.notSureYetShowAll")}
        </button>
        {[...FOCUS_COUNTRIES, ...extra].map((c) => (
          <button key={c} onClick={() => toggle(c)} className={chip(value.includes(c))} aria-pressed={value.includes(c)}>
            {countryLabel(c)}
            {value.includes(c) && <span className="ml-1.5 opacity-80">×</span>}
          </button>
        ))}
        {left.length > 0 && (
          <select
            aria-label={tr("universitiesList.addAnotherCountry")}
            className="rounded-full border border-dashed border-slate-200 bg-transparent px-3 py-1 text-sm text-slate-600"
            value=""
            onChange={(e) => e.target.value && onChange([...value, e.target.value])}
          >
            <option value="">{tr("universitiesList.moreCountries")}</option>
            {left.map((c) => (
              <option key={c} value={c}>{countryLabel(c)}</option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

export function UniversitiesList() {
  const [tab, setTab] = useState<"unis" | "scholarships">("unis");
  const [profile, setProfile] = useProfile();
  const [countries, setCountries] = useState<string[]>([]);
  const fields = profile.studyFields ?? [];
  const wish = profile.studyText ?? "";
  const degree = degreeFor(profile);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["unis", tr("universitiesList.universitiesAndProgrammes")],
            ["scholarships", tr("common.scholarships")],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-1.5 text-sm ${tab === key ? "bg-teal-700 text-white" : "border border-slate-300 bg-panel"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "unis" && <StudyPicker profile={profile} onChange={setProfile} />}
      <CountryPicker value={countries} onChange={setCountries} />
      {!profileIsSet(profile) ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-sm text-slate-600">
          {trx("universitiesList.youAreBrowsingWithoutAProfile", { link: (c) => <Link href="/profile" className="font-medium text-teal-700 underline">{c}</Link> })}
        </p>
      ) : (
      <p className="text-xs text-slate-500">
        {tr("universitiesList.pricesAreForYouExtra", { extra: profile.nationality ? tr("universitiesList.nationalityPassport", { nationality: countryLabel(profile.nationality) }) : tr("universitiesList.addYourNationality") })}
        {profile.diploma && profile.diploma !== "national" ? `, ${diplomaLabel(profile.diploma).split(" (")[0]}` : ""}
        {profile.budgetPerYear !== null ? tr("universitiesList.budgetValueYear", { value: profile.budgetPerYear.toLocaleString("en-GB") }) : ""}.
      </p>
      )}
      {tab === "unis" ? <Universities countries={countries} fields={fields} wish={wish} degree={degree} /> : <ScholarshipsList countries={countries} />}
    </div>
  );
}

function Universities({ countries, fields, wish, degree }: { countries: string[]; fields: string[]; wish: string; degree: "bachelor" | "master" }) {
  const [profile] = useProfile();
  const known = profileIsSet(profile);
  const [plan, setPlan] = useStored(STORAGE.plan, EMPTY_PLAN);
  const [, setLog] = useStored(STORAGE.log, EMPTY_LOG);
  const [marks, setMarks] = useStored(STORAGE.uniMarks, EMPTY_MARKS);
  const [status, setStatus] = useState<"all" | "ok" | "warn" | "mine">("all");
  const [sort, setSort] = useState<"fit" | "price" | "priceHigh" | "name">("fit");
  const [withScholarships, setWithScholarships] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(15);
  const now = useNow();
  const today = now ? isoDay(now) : null;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [explained, setExplained] = useState<Record<string, Explanation | "loading" | "error">>({});

  const unis = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean);
    const groups = new Map<string, Row[]>();
    const wanting = wantsSomething(fields, wish);
    // Each programme's score once, not again for every comparison while sorting.
    const scores = new Map<Program, number>();
    const score = (p: Program) => scores.get(p) ?? 0;
    for (const p of programs) {
      if (status !== "mine" && degreeOf(p) !== degree) continue; // the student's own list shows both, like its count
      if (countries.length > 0 && !countries.includes(countryName(p.country))) continue;
      if (wanting) {
        scores.set(p, studyScore(p, fields, wish));
        if (score(p) === 0) continue;
      }
      if (words.length > 0) {
        const text = plain(`${p.university} ${p.program ?? ""} ${p.officialName ?? ""} ${p.fields ?? ""} ${p.city ?? ""} ${cityNames(p.city)} ${p.country} ${countryName(p.country)} ${countryLabel(p.country)} ${subjectsOf(p).map(subjectLabel).join(" ")}`);
        if (!words.every((w) => text.includes(w))) continue;
      }
      const e = checkProgram(p, profile, today);
      if (status === "ok" && e.status !== "ok") continue;
      if (status === "warn" && e.status === "no") continue;
      if (status === "mine" && marks[p.id] !== "apply") continue;
      if (status !== "mine" && marks[p.id] === "no") continue;
      const list = groups.get(p.universityId) ?? [];
      list.push({ p, e });
      groups.set(p.universityId, list);
    }
    const out: Uni[] = [...groups.entries()].map(([id, rows]) => {
      rows.sort((a, b) => score(b.p) - score(a.p) || (known ? RANK[a.e.status] - RANK[b.e.status] : 0) || (a.e.price.min ?? 1e9) - (b.e.price.min ?? 1e9));
      const first = rows[0].p;
      const priced = rows.filter((r) => r.e.price.min !== null).sort((a, b) => a.e.price.min! - b.e.price.min!);
      return {
        id,
        name: first.university,
        city: first.city,
        country: first.country,
        type: first.type,
        rows,
        best: rows[0].e.status,
        cheapest: priced[0]?.e.price.min ?? null,
        dearest: priced.at(-1)?.e.price.min ?? null,
        cheapestLabel: priced[0] ? formatPrice(priced[0].e.price) : null,
        scholarships: rows.map((r) => r.p.scholarships).find(Boolean) ?? null,
        feeRule: rows.map((r) => r.p.feeRule).find(Boolean) ?? null,
      };
    });
    return out.filter((u) => !withScholarships || hasScholarships(u.scholarships)).sort((a, b) => {
      if (sort === "price") return (a.cheapest ?? 1e9) - (b.cheapest ?? 1e9);
      if (sort === "priceHigh") return (b.dearest ?? -1) - (a.dearest ?? -1);
      if (sort === "name") return a.name.localeCompare(b.name);
      return (
        score(b.rows[0].p) - score(a.rows[0].p) || (known ? RANK[a.best] - RANK[b.best] : 0) || (a.cheapest ?? 1e9) - (b.cheapest ?? 1e9)
      );
    });
  }, [profile, known, today, countries, fields, wish, degree, status, sort, query, withScholarships, marks]);

  function mark(p: Program, value: UniMark) {
    const next = { ...marks };
    if (next[p.id] === value) delete next[p.id];
    else next[p.id] = value;
    setMarks(next);
    if (next[p.id]) setLog((l) => addLog(l, value === "apply" ? tr("universitiesList.wantToApply") : tr("universitiesList.notInterested"), `${p.university}: ${p.program ?? ""}`));
  }
  const hiddenCount = Object.values(marks).filter((m) => m === "no").length;
  const myCount = Object.values(marks).filter((m) => m === "apply").length;

  async function explain(p: Program, e: Eligibility) {
    if (!(await aiAllowed())) return;
    setExplained((x) => ({ ...x, [p.id]: "loading" }));
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang: getLang(), programId: p.id, profile, status: e.status, reasons: e.reasons }),
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as Explanation;
      setExplained((x) => ({ ...x, [p.id]: data }));
    } catch {
      setExplained((x) => ({ ...x, [p.id]: "error" }));
    }
  }

  function planProgram(p: Program, e: Eligibility) {
    const add: PlanRow[] = [];
    const tuition = e.price.max ?? e.price.min;
    if (tuition !== null) {
      add.push({ id: `tuition-${p.id}`, item: tr("universitiesList.tuitionYear1UniversityExtra", { university: p.university, extra: p.program ? `, ${p.program}` : "" }), amount: tuition, currency: "EUR", dueDate: null, status: "unpaid", sourceUrl: p.sources[0] ?? null });
    }
    for (const c of costs.filter((c) => c.scope === p.country && c.amount !== null && c.period !== "semester" && c.period !== "year")) {
      add.push({ id: `cost-${c.id}`, item: c.item, amount: c.amount!, currency: c.currency ?? "EUR", dueDate: null, status: "unpaid", sourceUrl: c.sourceUrl });
    }
    const fresh = add.filter((r) => !plan.some((x) => x.id === r.id));
    setPlan([...plan, ...fresh]);
    setLog((l) => addLog(l, tr("universitiesList.plannedProgramme"), tr("universitiesList.universityCountCostRowsAdded", { university: p.university, count: fresh.length })));
  }

  const totalProgrammes = unis.reduce((n, u) => n + u.rows.length, 0);

  if (degree === "master" && !HAS_MASTERS) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-panel p-6 text-center">
        <p className="font-display text-lg font-bold text-slate-900">{tr("universitiesList.masterProgrammesAreComing")}</p>
        <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
          {tr("universitiesList.hapiHasCheckedBachelorProgrammesSo")}
        </p>
      </div>
    );
  }

  const wanted = [...fields.map(subjectLabel), ...(wish.trim() ? [`"${wish.trim()}"`] : [])];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-panel p-4 text-sm">
        <select aria-label={tr("universitiesList.whichProgrammesToShow")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="all">{tr("universitiesList.allProgrammes")}</option>
          {known && <option value="ok">{tr("universitiesList.onlyWhereICanApply")}</option>}
          {known && <option value="warn">{tr("universitiesList.openCheckTheRules")}</option>}
          <option value="mine">{tr("universitiesList.myListWantToApplyMycount", { myCount })}</option>
        </select>
        <select aria-label={tr("universitiesList.sortUniversities")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="fit">{known ? tr("universitiesList.sortBestFit") : tr("universitiesList.sortCheapestFirst")}</option>
          {known && <option value="price">{tr("universitiesList.sortCheapestForMe")}</option>}
          <option value="priceHigh">{tr("universitiesList.sortMostExpensive")}</option>
          <option value="name">{tr("universitiesList.sortName")}</option>
        </select>
        <input className="flex-[1_1_14rem] rounded-lg border border-slate-300 bg-white px-3 py-1.5" placeholder={tr("universitiesList.searchUniversityProgrammeFieldCity")} value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={withScholarships} onChange={(e) => setWithScholarships(e.target.checked)} />
          {tr("universitiesList.offersScholarships")}
        </label>
        <span className="self-center text-slate-600">
          {tr("universitiesList.countUniversitiesTotalprogrammesProgrammes", { count: unis.length, totalProgrammes })}
          {hiddenCount > 0 && status !== "mine" ? tr("universitiesList.hiddencountMarkedNotInterestedAreHidden", { hiddenCount }) : ""}
        </span>
      </div>

      {unis.length === 0 && wanted.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-panel p-6 text-center text-sm text-slate-600">{tr("universitiesList.nothingMatches")}</p>}
      {unis.length === 0 && wanted.length > 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-panel p-6 text-center">
          <p className="font-display text-lg font-bold text-slate-900">{tr("universitiesList.noProgrammesForValueInHapi", { value: wanted.join(", ") })}</p>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
            {tr("universitiesList.hapiStartedWithComputerScienceEngineering")}
          </p>
        </div>
      )}

      <ul className="space-y-3">
        {unis.slice(0, limit).map((u, i) => {
          const okCount = u.rows.filter((r) => r.e.status === "ok").length;
          const isOpen = open[u.id] ?? false;
          return (
            <li key={u.id} className={`welcome-in relative overflow-hidden rounded-2xl border border-slate-200 bg-panel before:absolute before:inset-y-0 before:left-0 before:w-1 ${known ? STATUS[u.best].bar : "before:bg-slate-200"}`} style={{ animationDelay: `${(i % 15) * 35}ms` }}>
              <button onClick={() => setOpen((o) => ({ ...o, [u.id]: !isOpen }))} className="flex w-full flex-wrap items-start justify-between gap-3 p-4 text-left">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{u.name}</h2>
                    {known && <StatusPill status={u.best} />}
                  </div>
                  <p className="text-sm text-slate-600">
                    {[u.city, countryLabel(u.country), u.type].filter(Boolean).join(" · ")} · {known ? tr("universitiesList.okcountOfCountProgrammesOpenTo", { okCount, count: u.rows.length }) : `${u.rows.length} ${u.rows.length === 1 ? tr("universitiesList.programme") : tr("universitiesList.programmes")}`}
                    {u.rows.some((r) => marks[r.p.id] === "apply") ? tr("universitiesList.countOnYourList", { count: u.rows.filter((r) => marks[r.p.id] === "apply").length }) : ""}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-medium">{u.cheapestLabel === null ? tr("universitiesList.feeCheckYourself") : tr("universitiesList.fromCheapestlabelYear", { cheapestLabel: u.cheapestLabel })}</p>
                  <p className="text-xs text-teal-700">{isOpen ? tr("universitiesList.hideProgrammes") : tr("universitiesList.showProgrammes")}</p>
                </div>
              </button>
              {hasScholarships(u.scholarships) && (
                <p className="mx-4 -mt-2 mb-3 rounded bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900">
                  <span className="font-medium">{tr("universitiesList.scholarships")} </span>
                  {u.scholarships}
                </p>
              )}
              {isOpen && (
                <div className="space-y-3 border-t border-slate-100 p-4">
                  {u.feeRule && (
                    <details className="text-xs text-slate-600">
                      <summary className="cursor-pointer font-medium">{tr("universitiesList.howFeesWorkHere")}</summary>
                      <p className="mt-1">{u.feeRule}</p>
                    </details>
                  )}
                  {u.rows.map(({ p, e }) => {
                    const ex = explained[p.id];
                    const planned = plan.some((r) => r.id === `tuition-${p.id}`);
                    return (
                      <div key={p.id} className={`relative overflow-hidden rounded-lg border border-slate-200 p-3 pl-4 before:absolute before:inset-y-0 before:left-0 before:w-0.5 ${known ? STATUS[e.status].bar : "before:bg-slate-200"}`}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-medium">{p.program ?? tr("universitiesList.programmeToChoose")}</h3>
                              {known && <StatusPill status={e.status} />}
                            </div>
                            <p className="text-xs text-slate-600">
                              {p.language ?? tr("universitiesList.languageCheckYourself")}
                              {p.years ? tr("universitiesList.yearsYears", { years: p.years }) : ""}
                            </p>
                          </div>
                          <div className="text-right text-sm">
                            <p className="font-medium">
                              {e.price.confirmed ? "" : "≈ "}
                              {tr("universitiesList.valueYear", { value: formatPrice(e.price) })}
                            </p>
                            <p className="text-xs text-slate-500">
                              {e.price.basis}
                              {e.price.confirmed ? "" : tr("universitiesList.estimate")}
                            </p>
                          </div>
                        </div>
                        <dl className="mt-2 grid grid-cols-3 gap-2 rounded bg-slate-50 p-2 text-xs">
                          <div>
                            <dt className="text-slate-500">{tr("universitiesList.entryTest")}</dt>
                            <dd className="font-medium">{p.entryTest === "yes" ? tr("common.yes") : p.entryTest === "no" ? tr("universitiesList.no") : "—"}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{tr("universitiesList.applicationFee")}</dt>
                            <dd className="font-medium">{p.applicationFeeShort ?? "—"}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-500">{tr("common.applyBy")}</dt>
                            <dd className="font-medium">{p.applyBy ? formatDate(p.applyBy) : "—"}{p.applyBy && today && p.applyBy < today ? <span className="block text-rose-700">{tr("universitiesList.passed")}</span> : null}</dd>
                          </div>
                        </dl>
                        <ul className="mt-2 list-inside list-disc text-sm text-slate-700">
                          {e.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                          {e.price.notes.map((n) => (
                            <li key={n} className="text-slate-600">
                              {n}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-1 text-xs text-slate-500">
                          {tr("universitiesList.deadlineExtra", { extra: p.deadline ?? p.nonEuWindow ?? tr("common.checkYourself") })}
                          {p.admission ? tr("universitiesList.admissionAdmission", { admission: p.admission }) : ""}
                        </p>
                        {p.checkYourself.length > 0 && <p className="text-xs text-amber-800">{tr("universitiesList.checkYourselfValue", { value: p.checkYourself.join("; ") })}</p>}
                        {ex && ex !== "loading" && ex !== "error" && (
                          <div className="mt-2 rounded bg-teal-50 p-3 text-sm text-teal-900">
                            <p>{ex.summary}</p>
                            {ex.nextSteps.length > 0 && (
                              <ol className="mt-1 list-inside list-decimal">
                                {ex.nextSteps.map((s) => (
                                  <li key={s}>{s}</li>
                                ))}
                              </ol>
                            )}
                          </div>
                        )}
                        {ex === "error" && <p className="mt-2 text-sm text-rose-700">{tr("universitiesList.aiIsBusyTheReasonsAbove")}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                          <button onClick={() => mark(p, "apply")} className={`rounded px-2 py-1 ${marks[p.id] === "apply" ? "bg-amber-400 text-[#1a1300]" : "border border-amber-500 text-amber-800"}`}>
                            {marks[p.id] === "apply" ? tr("universitiesList.onMyList") : tr("universitiesList.wantToApply")}
                          </button>
                          <button onClick={() => mark(p, "no")} className={`rounded px-2 py-1 ${marks[p.id] === "no" ? "bg-slate-200 text-slate-800" : "border border-slate-300 text-slate-600"}`}>
                            {marks[p.id] === "no" ? tr("universitiesList.markedNotInterested") : tr("universitiesList.notInterested")}
                          </button>
                          <button onClick={() => explain(p, e)} disabled={ex === "loading"} className="rounded border border-teal-700 px-2 py-1 text-teal-800 disabled:opacity-50">
                            {ex === "loading" ? tr("universitiesList.explaining") : tr("universitiesList.explainInPlainEnglish")}
                          </button>
                          <button onClick={() => planProgram(p, e)} disabled={planned} className="rounded bg-teal-700 px-2 py-1 text-white disabled:opacity-50">
                            {planned ? tr("universitiesList.inCostPlan") : tr("universitiesList.planTheCost")}
                          </button>
                          <span className="ml-auto flex gap-2 text-xs">
                            {p.sources.slice(0, 2).map((s, i) => (
                              <a key={s} href={s} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">
                                {tr("universitiesList.sourceValue", { value: i + 1 })}
                              </a>
                            ))}
                            <span className="text-slate-500">{p.lastChecked ? tr("universitiesList.checkedLastchecked", { lastChecked: p.lastChecked }) : tr("universitiesList.researchDateUnknown")}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {unis.length > limit && (
        <button onClick={() => setLimit(limit + 15)} className="rounded-lg border border-slate-300 bg-panel px-4 py-2 text-sm">
          {tr("universitiesList.showMoreUniversities")}
        </button>
      )}
    </div>
  );
}
