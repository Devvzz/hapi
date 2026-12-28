"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import Link from "next/link";
import { PassportStamps } from "./passport-stamps";

const PRINCIPLES = [
  { get title() { return tr("aboutContent.checkedWithSources"); }, get text() { return tr("aboutContent.everyOpportunityAndProgrammeWasResearched"); } },
  { get title() { return tr("aboutContent.rulesFirstAiSecond"); }, get text() { return tr("aboutContent.codeDecidesWhoCanApplyWhat"); } },
  { get title() { return tr("common.onlyWhatYouCanApplyTo"); }, get text() { return tr("aboutContent.yourNationalityAgeSchoolAndBudget"); } },
  { get title() { return tr("aboutContent.wholeCost"); }, get text() { return tr("aboutContent.wholeCostText"); } },
];

const STACK = ["Next.js", "TypeScript", "Tailwind CSS", "Google Gemini", "Vercel AI SDK", "PayPal Agent Toolkit", "Supabase", "AG Grid", "Vercel"];

export function AboutContent({ opportunities, programmes, universities, confirmed }: { opportunities: number; programmes: number; universities: number; confirmed: number }) {
  return (
    <div className="space-y-16">
      <div className="grid gap-10 pt-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="max-w-2xl">
          <h1 className="text-5xl font-extrabold leading-none sm:text-6xl">{tr("aboutContent.whyHapi")}</h1>
          <div className="mt-8 space-y-5 text-xl leading-relaxed text-slate-900">
            <p>{tr("aboutContent.hapiStartedAsMyOwnProblem")}</p>
            <p>{tr("aboutContent.thenFriendsStartedAskingForIt")}</p>
            <p className="font-bold">{tr("homeContent.signedDevis")}</p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/profile" className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white">
              {tr("aboutContent.findMyNextStep")}
            </Link>
            <a href="https://github.com/Devvzz/hapi" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-teal-700">
              {tr("aboutContent.sourceCodeOnGithub")}
            </a>
            <Link href="/stats" className="underline underline-offset-4 hover:text-teal-700">
              {tr("common.hapiInNumbers")}
            </Link>
          </div>
        </div>
        <div className="hidden md:block">
          <PassportStamps />
        </div>
      </div>

      <section>
        <h2 className="text-3xl font-extrabold">{tr("aboutContent.whatMakesItDifferent")}</h2>
        <dl className="mt-5 border-t-2 border-slate-900">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="grid gap-x-8 gap-y-1 border-b border-slate-200 py-5 md:grid-cols-[17rem_minmax(0,1fr)]">
              <dt className="text-lg font-bold">{p.title}</dt>
              <dd className="max-w-2xl text-lg text-slate-700">{p.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 max-w-2xl text-slate-600">{tr("aboutContent.numbersInOneLine", { opportunities, programmes, universities, confirmed })}</p>
      </section>

      <section className="grid gap-12 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-2xl font-extrabold">{tr("aboutContent.howItIsBuilt")}</h2>
          <p className="text-slate-700">{tr("aboutContent.theDataWasResearchedBeforeThe")}</p>
          <p className="text-slate-600">{STACK.filter((t) => !(storeApp() && t.startsWith("PayPal"))).join(", ")}.</p>
        </div>
        <div className="space-y-3">
          <h2 className="text-2xl font-extrabold">{tr("aboutContent.yourData")}</h2>
          <ul className="list-disc space-y-2 pl-5 text-slate-700">
            <li>{tr("aboutContent.withoutAnAccountEverythingStaysIn")}</li>
            <li>{tr("aboutContent.withAnAccountYourDataIs")}</li>
            <li>{tr("aboutContent.reviewsAndCommentsShowYourFirst")}</li>
            <li>{tr("aboutContent.forTheStatisticsPageHapiCounts")}</li>
            {!storeApp() && <li>{tr("aboutContent.paypalRunsInSandboxModeFor")}</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}
