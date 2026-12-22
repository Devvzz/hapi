"use client";

import { tr } from "@/lib/i18n";
import { typeLabel } from "@/lib/i18n";
import { CountedList } from "./counted-list";
import { LiveStats } from "./live-stats";
import type { OpportunityType } from "@/lib/types";
import { PageHero } from "./ui";

type Props = { total: number; free: number; travel: number; nationalityChecked: number; withDeadline: number; byType: [string, number][]; programmes: number; universities: number; countries: number };

export function StatsContent({ total, free, travel, nationalityChecked, withDeadline, byType, programmes, universities, countries }: Props) {
  return (
    <div className="space-y-10">
      <PageHero
        kicker={tr("common.hapiInNumbers")}
        title={tr("statsContent.whatHapi")}
        highlight={tr("statsContent.does")}
        subtitle={tr("statsContent.liveNumbersAboutTheDataThe")}
      />

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900">{tr("common.opportunities")}</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { n: total, l: tr("statsContent.inTheDatabase") },
            { n: free, l: tr("statsContent.freeToTakePart") },
            { n: travel, l: tr("statsContent.withTravelFullyOrPartlyPaid") },
            { n: nationalityChecked, l: tr("statsContent.nationalityRulesReadFromTheOfficial") },
          ].map((t) => (
            <div key={t.l} className="rounded-2xl border border-slate-200 bg-panel p-4">
              <p className="font-display text-3xl font-bold text-slate-900">{t.n}</p>
              <p className="text-sm text-slate-600">{t.l}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-x-8 gap-y-2 rounded-2xl border border-slate-200 bg-panel p-5 sm:grid-cols-2">
          {byType.map(([type, n]) => (
            <div key={type} className="flex items-center gap-3 text-sm">
              <span className="w-36 shrink-0 capitalize text-slate-900">{typeLabel(type as OpportunityType)}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full rounded-full bg-teal-700" style={{ width: `${(n / byType[0][1]) * 100}%` }} />
              </span>
              <span className="w-8 text-right text-slate-600">{n}</span>
            </div>
          ))}
        </div>
        <p className="text-sm text-slate-600">
          {tr("statsContent.plusProgrammesBachelorProgrammesAtUniversities", { programmes, universities, countries, withDeadline })}
        </p>
      </section>

      <LiveStats />

      <CountedList />
    </div>
  );
}
