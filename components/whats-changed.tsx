"use client";

import { tr, titleLabel } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { formatDay, formatDate } from "@/lib/dates";
import type { CheckResult, ResearchRun } from "@/lib/research";
import { useNow } from "@/lib/storage";

const CHANGE_TEXT: Record<NonNullable<CheckResult["change"]>, string> = {
  get "date-changed"() { return tr("whatsChanged.dateChanged"); },
  get closed() { return tr("whatsChanged.closed"); },
  get "new-edition"() { return tr("whatsChanged.newEdition"); },
  get unreachable() { return tr("whatsChanged.pageNotReachable"); },
};

function Check() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="rgb(52 211 153 / 0.12)" stroke="rgb(52 211 153 / 0.6)" />
      <path d="M6 10.5l2.6 2.5L14 7.5" fill="none" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function nextSaturday(now: Date): string {
  const d = new Date(now);
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  return formatDay(d, { weekday: "short", day: "numeric", month: "short" });
}

export function WhatsChanged() {
  const [run, setRun] = useState<ResearchRun | null>(null);
  const now = useNow();

  useEffect(() => {
    fetch("/api/changes")
      .then((r) => (r.ok ? (r.json() as Promise<ResearchRun>) : null))
      .then(setRun)
      .catch(() => setRun(null));
  }, []);

  const changes = run?.checked.filter((c) => c.change) ?? [];
  const confirmed = run?.checked.filter((c) => !c.change && c.status === "open") ?? [];
  const ranAt = run?.ranAt ? formatDay(new Date(run.ranAt), { day: "numeric", month: "short", year: "numeric" }) : null;

  if (!run) return null;
  return (
    <section className="overflow-hidden rounded-[1.25rem] border border-slate-200 bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 className="text-xl font-bold">{tr("whatsChanged.whatChangedThisWeek")}</h2>
        </div>
        {ranAt && (
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs text-slate-600">
            {tr("whatsChanged.lastCheck")} · {ranAt}
          </span>
        )}
      </div>

      <div className="space-y-6 p-6">
        {(
          <div className="grid grid-cols-3 gap-3">
            {[
              { n: run.checked.length, label: tr("whatsChanged.officialPagesReRead") },
              { n: changes.length, label: changes.length === 1 ? tr("whatsChanged.changeFound") : tr("whatsChanged.changesFound") },
              { n: now ? nextSaturday(now) : tr("dates.sat"), label: tr("whatsChanged.nextCheck") },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3">
                <p className="font-display text-2xl font-bold">{s.n}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <div>
          {run && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">{tr("whatsChanged.deadlinesConfirmed")}</h3>
              <ul className="space-y-2">
                {changes.map((c) => (
                  <li key={c.id} className="flex items-start gap-3 rounded-xl border border-amber-300/30 bg-amber-50 px-3 py-2 text-sm">
                    <span className="mt-0.5 rounded-full bg-amber-300/20 px-2 text-xs text-amber-800">{CHANGE_TEXT[c.change!]}</span>
                    <span className="flex-1">
                      {titleLabel(c.title)}
                      {c.change === "date-changed" && <span className="block text-xs text-slate-500">{tr("whatsChanged.nowDateWasDate2", { date: formatDate(c.foundDeadline), date2: formatDate(c.storedDeadline) })}</span>}
                    </span>
                    <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-300 hover:text-teal-800">
                      {tr("whatsChanged.source")}
                    </a>
                  </li>
                ))}
                {confirmed.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm">
                    <Check />
                    <span className="min-w-0 flex-1 truncate text-slate-800">{titleLabel(c.title)}</span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{formatDate(c.storedDeadline)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
