"use client";

import { Fragment } from "react";
import { tr, type Key } from "@/lib/i18n";
import { trx } from "./rich-text";
import { storeApp } from "@/lib/in-app";
import { CountedList } from "./counted-list";
import { PageHero } from "./ui";

// Where students can write about privacy, reports or deleting an account.
const CONTACT = "https://github.com/Devvzz/hapi/issues";

const SECTIONS: { id: string; title: Key; items: Key[] }[] = [
  { id: "saved", title: "privacy.savedTitle", items: ["privacy.savedDevice", "privacy.savedAccount", "privacy.savedPublic", "privacy.savedCount", "privacy.savedFeedback", "privacy.savedSubmission"] },
  { id: "others", title: "privacy.othersTitle", items: ["privacy.othersSupabase", "privacy.othersGemini", "privacy.othersPaypal", "privacy.othersNoAds"] },
  { id: "delete", title: "privacy.deleteTitle", items: ["privacy.deleteHow", "privacy.deleteWhat", "privacy.deleteDevice"] },
  { id: "rules", title: "privacy.rulesTitle", items: ["privacy.rulesKind", "privacy.rulesHonest", "privacy.rulesReport"] },
  { id: "age", title: "privacy.ageTitle", items: ["privacy.ageText"] },
];

export function PrivacyContent() {
  return (
    <div className="space-y-8">
      <PageHero kicker={tr("privacy.kicker")} title={tr("privacy.title")} highlight={tr("privacy.highlight")} subtitle={tr("privacy.subtitle")} />
      {SECTIONS.map((s) => (
        <Fragment key={s.id}>
        <section id={s.id} className="scroll-mt-28 space-y-3 rounded-2xl border border-slate-200 bg-panel p-6">
          <h2 className="text-xl font-bold">{tr(s.title)}</h2>
          <ul className="list-disc space-y-2 pl-5 text-slate-700">
            {s.items.filter((k) => !(storeApp() && k === "privacy.othersPaypal")).map((k) => (
              <li key={k}>{tr(k)}</li>
            ))}
          </ul>
        </section>
        {s.id === "saved" && <CountedList />}
        </Fragment>
      ))}
      <p className="text-sm text-slate-600">
        {trx("privacy.contact", { link: (c) => <a href={CONTACT} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">{c}</a> })}
      </p>
    </div>
  );
}
