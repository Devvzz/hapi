"use client";

import { tr, type Key } from "@/lib/i18n";
import { storeApp } from "@/lib/in-app";

// Every kind of event in lib/track.ts that a visitor can cause. Add a line here when something new is counted.
const ITEMS: Key[] = ["counted.profile", "counted.save", "counted.plan", "counted.ai", "counted.invoice", "counted.survey", "counted.accounts"];

export function CountedList() {
  return (
    <section id="counted" className="scroll-mt-28 space-y-3 rounded-2xl border border-slate-200 bg-panel p-6">
      <h2 className="text-xl font-bold">{tr("counted.title")}</h2>
      <p className="text-slate-700">{tr("counted.intro")}</p>
      <ul className="list-disc space-y-2 pl-5 text-slate-700">
        {ITEMS.filter((k) => !(storeApp() && k === "counted.invoice")).map((k) => (
          <li key={k}>{tr(k)}</li>
        ))}
      </ul>
      <p className="font-medium text-slate-900">{tr("counted.never")}</p>
    </section>
  );
}
