"use client";

import { storeApp } from "@/lib/in-app";
import { COUNTRIES } from "@/lib/countries";
import { formatDay } from "@/lib/dates";
import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import type { ResearchRun } from "@/lib/research";
import { fetchStats, type HapiStats } from "@/lib/track";

const TYPE_LABEL: Record<string, string> = {
  get hackathon() { return tr("liveStats.hackathons"); },
  get competition() { return tr("liveStats.competitions"); },
  get certificate() { return tr("liveStats.certificates"); },
  get course() { return tr("liveStats.courses"); },
  get "summer-school"() { return tr("liveStats.summerSchools"); },
  get internship() { return tr("liveStats.internships"); },
  get job() { return tr("liveStats.jobs"); },
  get scholarship() { return tr("common.scholarships"); },
  get grant() { return tr("liveStats.grants"); },
  get conference() { return tr("liveStats.conferences"); },
  get event() { return tr("liveStats.events"); },
  get exchange() { return tr("liveStats.exchanges"); },
  get "startup-program"() { return tr("liveStats.startupProgrammes"); },
};

function Bar({ label, n, total, tone = "from-violet-500 to-cyan-400" }: { label: string; n: number; total: number; tone?: string }) {
  const pct = total > 0 ? Math.round((n / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-slate-900">{label}</span>
        <span className="text-slate-600">
          {n}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full bg-gradient-to-r ${tone}`} style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
    </div>
  );
}

function Tile({ n, label, note }: { n: number | string; label: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-panel p-4">
      <p className="font-display text-3xl font-bold text-slate-900">{n}</p>
      <p className="text-sm text-slate-600">{label}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

// Users, usage, money and feedback from the anonymous counter, and the weekly AI job.
export function LiveStats() {
  const [stats, setStats] = useState<HapiStats | null | "loading">("loading");
  const [run, setRun] = useState<ResearchRun | null>(null);

  useEffect(() => {
    fetchStats().then(setStats);
    fetch("/api/changes")
      .then((r) => (r.ok ? r.json() : null))
      .then(setRun)
      .catch(() => setRun(null));
  }, []);

  const s = stats === "loading" ? null : stats;
  // Anyone can send an event to the counter, so only real country names and known types are shown.
  const countries = (s?.countries ?? []).filter((c) => (COUNTRIES as readonly string[]).includes(c.country));
  const saveTypes = (s?.saveTypes ?? []).filter((t) => t.type in TYPE_LABEL);
  const top = countries.slice(0, 6);
  const rest = countries.slice(6).reduce((t, c) => t + c.n, 0);
  const survey = (s?.surveyYes ?? 0) + (s?.surveyNo ?? 0);
  const ch = s?.aiChanges ?? {};
  const corrected = (ch["date-changed"] ?? 0) + (ch.closed ?? 0);
  const runChanges = run?.checked.filter((c) => c.change !== null).length ?? 0;

  return (
    <div className="space-y-10">
      {stats === null && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-slate-700">
          {tr("liveStats.liveCountsAppearOnceTheCounting")}
        </p>
      )}

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900">{tr("liveStats.users")}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Tile n={s?.profiles ?? "–"} label={tr("liveStats.profilesMade")} note={tr("liveStats.countedOncePerBrowser")} />
          <Tile n={s?.accounts ?? "–"} label={tr("liveStats.accounts")} note={tr("liveStats.studentsWhoSavedTheirDataOnline")} />
          <Tile n={countries.length || "–"} label={tr("liveStats.countries")} />
        </div>
        {top.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-panel p-5">
            <p className="text-sm font-medium text-slate-600">{tr("liveStats.whereStudentsComeFrom")}</p>
            {top.map((c) => (
              <Bar key={c.country} label={c.country} n={c.n} total={s!.profiles} />
            ))}
            {rest > 0 && <Bar label={tr("liveStats.otherCountries")} n={rest} total={s!.profiles} tone="from-slate-500 to-slate-400" />}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900">{tr("liveStats.usage")}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Tile n={s?.saves ?? "–"} label={tr("liveStats.itemsSaved")} />
          <Tile n={s?.findMore ?? "–"} label={tr("liveStats.searchesWithFindMoreWithAi")} />
          <Tile n={s?.chats ?? "–"} label={tr("liveStats.questionsToTheAskHapiChat")} />
        </div>
        {s && saveTypes.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-panel p-5">
            <p className="text-sm font-medium text-slate-600">{tr("liveStats.mostSavedTypes")}</p>
            {saveTypes.slice(0, 6).map((t) => (
              <Bar key={t.type} label={TYPE_LABEL[t.type]} n={t.n} total={s.saves} tone="from-cyan-400 to-emerald-400" />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900">{tr("liveStats.theWeeklyAiJob")}</h2>
        <p className="text-sm text-slate-600">{tr("liveStats.everySaturdayTheAiOpensThe")}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Tile n={s ? s.aiChecks : run ? run.checked.length : "–"} label={tr("liveStats.datesChecked")} note={s ? tr("liveStats.sinceCountingStarted") : tr("liveStats.inTheLatestRun")} />
          <Tile n={s ? corrected : run ? runChanges : "–"} label={tr("liveStats.datesCorrectedOrClosed")} note={tr("liveStats.foundByTheAiOnThe")} />
          <Tile n={s ? (ch["new-edition"] ?? 0) : run ? run.checked.filter((c) => c.change === "new-edition").length : "–"} label={tr("liveStats.newRoundsFound")} />
        </div>
        {run && (
          <p className="text-xs text-slate-500">
            {tr("liveStats.latestRunValueCountPagesChecked", { value: formatDay(new Date(run.ranAt), { day: "numeric", month: "short", year: "numeric" }), count: run.checked.length, runChanges })}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900">{tr("liveStats.money")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Tile n={s?.costPlans ?? "–"} label={tr("liveStats.costPlansStarted")} />
          {!storeApp() && <Tile n={s?.invoices ?? "–"} label={tr("liveStats.sponsorInvoicesSentWithPaypal")} note={tr("liveStats.paypalSandboxTestInvoicesNoReal")} />}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900">{tr("liveStats.feedback")}</h2>
        {survey > 0 ? (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-panel p-5">
            <p className="text-sm text-slate-600">{tr("liveStats.didHapiShowYouSomethingYou", { survey })}</p>
            <Bar label={tr("common.yes")} n={s!.surveyYes} total={survey} tone="from-emerald-400 to-cyan-400" />
            <Bar label={tr("common.notYet")} n={s!.surveyNo} total={survey} tone="from-slate-500 to-slate-400" />
          </div>
        ) : (
          <p className="text-sm text-slate-600">{tr("liveStats.afterSavingSomethingStudentsAreAsked")}</p>
        )}
      </section>

      {s?.since && <p className="text-xs text-slate-500">{tr("liveStats.countingSinceValue", { value: formatDay(new Date(s.since), { day: "numeric", month: "long", year: "numeric" }) })}</p>}
    </div>
  );
}
