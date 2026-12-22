"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import Link from "next/link";
import { DepartureBoard } from "./departure-board";
import { PassportStamps } from "./passport-stamps";
import { PageHero } from "./ui";

const PRINCIPLES = [
  {
    icon: <path d="M9 12l2 2 4-4M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />,
    tone: "bg-emerald-400 text-emerald-300",
    get title() { return tr("aboutContent.checkedWithSources"); },
    get text() { return tr("aboutContent.everyOpportunityAndProgrammeWasResearched"); },
  },
  {
    icon: <path d="M4 6h16M4 12h10M4 18h6M17 14l3 3-3 3" />,
    tone: "bg-cyan-400 text-teal-700",
    get title() { return tr("aboutContent.rulesFirstAiSecond"); },
    get text() { return tr("aboutContent.codeDecidesWhoCanApplyWhat"); },
  },
  {
    icon: <path d="M4 5h16l-6 8v6l-4-2v-4z" />,
    tone: "bg-violet-400 text-violet-300",
    get title() { return tr("common.onlyWhatYouCanApplyTo"); },
    get text() { return tr("aboutContent.yourNationalityAgeSchoolAndBudget"); },
  },
  {
    icon: <path d="M12 20s-7-4.4-9.2-8.6C1.3 8.5 3 5 6.4 5c2 0 3.3 1.1 4 2.3h3.2C14.3 6.1 15.6 5 17.6 5 21 5 22.7 8.5 21.2 11.4 19 15.6 12 20 12 20z" />,
    tone: "bg-amber-400 text-amber-700",
    get title() { return tr("aboutContent.familyCanHelpSafely"); },
    get text() { return tr("aboutContent.askARelativeToSponsorA"); },
  },
];

const STACK = ["Next.js", "TypeScript", "Tailwind CSS", "Google Gemini", "Vercel AI SDK", "PayPal Agent Toolkit", "Supabase", "AG Grid", "Vercel"];

export function AboutContent({ opportunities, programmes, universities, confirmed }: { opportunities: number; programmes: number; universities: number; confirmed: number }) {
  const numbers = [
    { label: tr("common.opportunities"), value: String(opportunities), note: tr("aboutContent.checkedByHand") },
    { label: tr("common.programmes"), value: String(programmes), note: tr("common.bachelorWithRealFees") },
    { label: tr("common.universities"), value: String(universities), note: tr("aboutContent.officialPagesOnly") },
    { label: tr("aboutContent.nationalityRules"), value: String(confirmed), note: tr("aboutContent.readFromTheSource") },
  ];

  return (
    <div className="space-y-20">
      <PageHero
        kicker={tr("aboutContent.ourStory")}
        title={tr("aboutContent.builtByAStudent")}
        highlight={tr("aboutContent.forStudents")}
        subtitle={tr("aboutContent.hapiExistsBecauseTalentIsEverywhere")}
      >
        <div className="hidden md:block">
          <PassportStamps />
        </div>
      </PageHero>

      <section className="grid items-start gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{tr("aboutContent.whyHapi")}</p>
          <h2 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            {trx("aboutContent.opportunitiesShouldNotDependOnWho", { b: (c) => <span className="text-gradient">{c}</span> })}
          </h2>
        </div>
        <div className="space-y-4 text-lg leading-relaxed text-slate-700">
          <p>
            {tr("aboutContent.hapiStartedAsMyOwnProblem")}
          </p>
          <p>
            {tr("aboutContent.thenFriendsStartedAskingForIt")}
          </p>
          <p className="font-display text-xl font-bold text-slate-900">
            {trx("aboutContent.discoverApplyGrow", { b: (c) => <span className="text-gradient">{c}</span> })}
          </p>
        </div>
      </section>

      <DepartureBoard rows={numbers} />

      <section className="space-y-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{tr("aboutContent.whatMakesItDifferent")}</p>
          <h2 className="text-3xl font-extrabold sm:text-4xl">
            {trx("aboutContent.fourPromises", { b: (c) => <span className="text-gradient">{c}</span> })}
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="promise relative flex gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-panel p-6 hover:border-slate-300">
              <span className={`edge absolute left-0 top-0 h-10 w-1 ${p.tone.split(" ")[0]}`} />
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 ${p.tone.split(" ")[1]}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {p.icon}
                </svg>
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold text-slate-900">{p.title}</h3>
                <p className="mt-2 text-slate-600">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-panel p-6">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{tr("aboutContent.howItIsBuilt")}</p>
          <p className="text-slate-700">
            {tr("aboutContent.theDataWasResearchedBeforeThe")}
          </p>
          <div className="flex flex-wrap gap-2">
            {STACK.filter((t) => !(storeApp() && t.startsWith("PayPal"))).map((t) => (
              <span key={t} className="rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-sm text-violet-200">
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-panel p-6">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{tr("aboutContent.yourData")}</p>
          <ul className="space-y-2 text-slate-700">
            <li>{tr("aboutContent.withoutAnAccountEverythingStaysIn")}</li>
            <li>{tr("aboutContent.withAnAccountYourDataIs")}</li>
            <li>{tr("aboutContent.reviewsAndCommentsShowYourFirst")}</li>
            <li>{tr("aboutContent.forTheStatisticsPageHapiCounts")}</li>
            {!storeApp() && <li>{tr("aboutContent.paypalRunsInSandboxModeFor")}</li>}
          </ul>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[1.5rem] border border-violet-400/30 bg-gradient-to-br from-violet-600/20 via-white to-cyan-500/10 p-8 text-center sm:p-12">
        <div className="relative space-y-4">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{tr("aboutContent.madeBy")}</p>
          <h2 className="text-3xl font-extrabold sm:text-4xl">{tr("aboutContent.devisHila")}</h2>
          <p className="mx-auto max-w-xl text-slate-600">{tr("aboutContent.founderAndDeveloperNoTeamNo")}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/profile" className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white">
              {tr("aboutContent.findMyNextStep")}
            </Link>
            <a href="https://github.com/Devvzz/hapi" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm hover:border-violet-400/60">
              {tr("aboutContent.sourceCodeOnGithub")}
            </a>
            <Link href="/stats" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm hover:border-violet-400/60">
              {tr("common.hapiInNumbers")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
