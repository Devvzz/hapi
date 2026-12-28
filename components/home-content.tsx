"use client";

import Link from "next/link";
import { tr } from "@/lib/i18n";
import { BoardingPasses } from "./boarding-passes";
import { ClosingSoon } from "./closing-soon";
import { HomeStart } from "./home-start";
import { Reminders } from "./reminders";
import { Survey } from "./survey";
import { WhatsChanged } from "./whats-changed";

export function HomeContent({ opportunities, programmes, universities, countries }: { opportunities: number; programmes: number; universities: number; countries: number }) {
  return (
    <div className="space-y-14">
      {/* The blue runs to both edges of the window, so it is wider than the page column. */}
      <section className="mx-[calc(50%-50vw)] -mt-8 bg-[#1747c8] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-12 md:grid-cols-[1.25fr_1fr] md:py-16">
          <div>
            <h1 className="text-6xl font-extrabold leading-[0.95] !text-white sm:text-7xl lg:text-8xl">
              {tr("homeContent.yourNextStep")} {tr("homeContent.abroad")}
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed">{tr("homeContent.myOwnProblem")}</p>
            <p className="mt-4 text-[#d6e1ff]">
              {tr("homeContent.signedDevis")}{" "}
              <Link href="/about" className="whitespace-nowrap text-white underline underline-offset-4 hover:no-underline">
                {tr("homeContent.readTheStory")}
              </Link>
            </p>
          </div>
          <div className="flex justify-center md:justify-end">
            <BoardingPasses />
          </div>
        </div>
      </section>

      <HomeStart />
      <Reminders />
      <Survey />
      <ClosingSoon />
      <WhatsChanged />

      <p className="max-w-2xl text-lg text-slate-700">{tr("homeContent.whatIsInside", { opportunities, programmes, universities, countries })}</p>
    </div>
  );
}
