"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import Link from "next/link";
import { GetApp } from "./get-app";
import { HapiMark } from "./logo";
import { ShareHapi } from "./share-hapi";

const FOOTER_LINKS = [
  { href: "/about", get label() { return tr("footer.aboutHapi"); } },
  { href: "/submit", get label() { return tr("submit.footer"); } },
  { href: "/stats", get label() { return tr("common.hapiInNumbers"); } },
  { href: "/premium", get label() { return tr("common.premium"); } },
  { href: "/privacy", get label() { return tr("privacy.link"); } },
];

const FOOTER_NOTES = () => [tr("footer.everyFactLinksToItsOfficial"), tr("footer.checkYourselfMeansNotConfirmedYet"), ...(storeApp() ? [] : [tr("footer.paypalRunsInSandboxModeNo")])];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white/60 print:hidden">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:pr-24">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <HapiMark size={28} />
            <div>
              <p className="font-display text-sm font-bold text-slate-900">{tr("footer.builtByAStudentForStudents")}</p>
              <p className="text-xs text-slate-500">
                {trx("footer.discoverApplyGrow", { b: (c) => <span className="text-teal-700">{c}</span>, b2: (c) => <span className="text-teal-700">{c}</span>, b3: (c) => <span className="text-[#dc4a14]">{c}</span> })}
              </p>
            </div>
          </div>
          <GetApp />
          <nav aria-label={tr("footer.footer")} className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            {FOOTER_LINKS.filter((l) => !(storeApp() && l.href === "/premium")).map((l) => (
              <Link key={l.href} href={l.href} className="text-slate-700 hover:text-teal-800">
                {l.label}
              </Link>
            ))}
            <ShareHapi className="font-medium text-slate-700 hover:text-teal-800" />
          </nav>
        </div>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
          {FOOTER_NOTES().map((n) => (
            <li key={n} className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-slate-400" aria-hidden="true" />
              {n}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
