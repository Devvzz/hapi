"use client";

import { countryLabel, tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import Link from "next/link";
import { EDUCATION } from "@/lib/education";
import { profileIsSet } from "@/lib/profile";
import { useProfile } from "@/lib/use-profile";
import { useUser } from "@/lib/user";

function Choice({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <Link href={href} className="group block border-t-2 border-slate-900 py-5 hover:border-teal-700">
      <h3 className="text-3xl font-extrabold group-hover:text-teal-700">{title}</h3>
      <p className="mt-1 max-w-md text-slate-600">{text}</p>
    </Link>
  );
}

export function HomeStart() {
  const [profile] = useProfile();
  const [user] = useUser();
  if (!profileIsSet(profile)) {
    return (
      <section className="space-y-4">
        <h2 className="text-3xl font-extrabold">{user.name ? tr("homeStart.nameStartWithYourProfile", { name: user.name }) : tr("homeStart.startWithYourProfile")}</h2>
        <p className="max-w-2xl text-lg text-slate-600">{tr("homeStart.nationalityAgeSchoolLanguagesAndBudget")}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/profile" className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white">
            {tr("common.setUpMyProfile")}
          </Link>
          <Link href="/?demo=1" className="rounded-lg border border-slate-300 bg-white px-5 py-3">
            {tr("homeStart.tryItWithASampleStudent")}
          </Link>
        </div>
      </section>
    );
  }
  const stage = EDUCATION.find((e) => e.value === profile.schoolType)?.label ?? "";
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-3xl font-extrabold">{user.name ? tr("homeStart.nameWhatAreYouLookingFor", { name: user.name }) : tr("common.whatAreYouLookingFor")}</h2>
        <p className="text-xs text-slate-500">
          {countryLabel(profile.nationality)} · {profile.age} · {stage.toLowerCase()} ·{" "}
          <Link href="/profile" className="text-violet-300 underline underline-offset-2 hover:text-teal-800">
            {tr("homeStart.editProfile")}
          </Link>
        </p>
      </div>
      <div className="grid gap-x-10 md:grid-cols-2">
        <Choice href="/universities" title={tr("common.universities")} text={tr("homeStart.bachelorProgrammesYouCanApplyTo")} />
        <Choice href="/opportunities" title={tr("common.opportunities")} text={tr("homeStart.hackathonsCompetitionsExchangesInternshipsCertificatesAnd")} />
      </div>
      <p className="text-sm text-slate-600">
        {trx("homeStart.thenPlanTheMoneyInYour", { link: (c) => <Link href="/plan" className="text-violet-300 underline underline-offset-2 hover:text-teal-800">{c}</Link>, link2: (c) => <Link href="/calendar" className="text-violet-300 underline underline-offset-2 hover:text-teal-800">{c}</Link> })}
        .
      </p>
    </section>
  );
}
