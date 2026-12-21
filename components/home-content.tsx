"use client";

import { tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import { BoardingPasses } from "./boarding-passes";
import { DepartureBoard } from "./departure-board";
import { HomeStart } from "./home-start";
import { Reminders } from "./reminders";
import { Survey } from "./survey";
import { WhatsChanged } from "./whats-changed";

export function HomeContent({ opportunities, programmes, universities, countries }: { opportunities: number; programmes: number; universities: number; countries: number }) {
  const rows = [
    { label: tr("common.opportunities"), value: String(opportunities), note: tr("homeContent.hackathonsSchoolsScholarships") },
    { label: tr("common.programmes"), value: String(programmes), note: tr("common.bachelorWithRealFees") },
    { label: tr("common.universities"), value: String(universities), note: tr("homeContent.inCountries", { countries }) },
    { label: tr("homeContent.costToUse"), value: "€0", note: tr("homeContent.freeNoAds") },
  ];
  return (
    <div className="space-y-14">
      <section className="relative grid items-center gap-12 pt-6 md:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          <p className="inline-block -rotate-2 rounded-md bg-[#ff6b3d] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#0e1b2e] shadow-[3px_3px_0_#0e1b2e]">
            {tr("homeContent.builtByAStudentForStudents")}
          </p>
          <h1 className="text-5xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
            {tr("homeContent.yourNextStep")}{" "}
            <span className="relative inline-block whitespace-nowrap">
              {tr("homeContent.abroad")}
              <svg viewBox="0 0 200 20" preserveAspectRatio="none" className="scribble absolute -bottom-3 left-0 h-4 w-full" aria-hidden="true">
                <path d="M3 13 C 40 4, 90 3, 130 9 S 185 15, 197 6" pathLength={1} fill="none" stroke="#ff6b3d" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
            .
          </h1>
          <p className="max-w-xl text-lg text-slate-600">
            {tr("homeContent.mostStudentsMissTheirChancesNot")}
          </p>
          <p className="font-display flex flex-wrap gap-x-3 text-xl font-semibold text-slate-800">
            <span>
              {trx("homeContent.discover", { b: (c) => <span className="text-violet-400">{c}</span> })}
            </span>
            <span>
              {trx("homeContent.apply", { b: (c) => <span className="text-teal-700">{c}</span> })}
            </span>
            <span>
              {trx("homeContent.grow", { b: (c) => <span className="text-amber-700">{c}</span> })}
            </span>
          </p>
        </div>
        <div className="flex justify-center md:justify-end">
          <BoardingPasses />
        </div>
      </section>

      <Reminders />
      <Survey />

      <DepartureBoard rows={rows} />

      <HomeStart />
      <WhatsChanged />
    </div>
  );
}
