"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import Link from "next/link";
import { GetApp } from "./get-app";
import { HapiMark } from "./logo";
import { ShareHapi } from "./share-hapi";

const FOOTER_LINKS = [
  { href: "/about", get label() { return tr("footer.aboutHapi"); } },
  { href: "/browse", get label() { return tr("footer.browse"); } },
  { href: "/submit", get label() { return tr("submit.footer"); } },
  { href: "/stats", get label() { return tr("common.hapiInNumbers"); } },
  { href: "/premium", get label() { return tr("common.premium"); } },
  { href: "/privacy", get label() { return tr("privacy.link"); } },
];

const FOOTER_NOTES = () => [tr("footer.everyFactLinksToItsOfficial"), tr("footer.checkYourselfMeansNotConfirmedYet"), ...(storeApp() ? [] : [tr("footer.paypalRunsInSandboxModeNo")])];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 print:hidden">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:pr-24">
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <HapiMark size={28} />
            <p className="text-lg font-bold text-slate-900">{tr("footer.builtByAStudentForStudents")}</p>
          </div>
          <nav aria-label={tr("footer.footer")} className="flex flex-wrap gap-x-5 gap-y-2">
            {FOOTER_LINKS.filter((l) => !(storeApp() && l.href === "/premium")).map((l) => (
              <Link key={l.href} href={l.href} className="text-slate-700 hover:text-teal-800">
                {l.label}
              </Link>
            ))}
            <ShareHapi className="font-medium text-slate-700 hover:text-teal-800" />
          </nav>
          <GetApp />
        </div>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
          {FOOTER_NOTES().map((n) => (
            <li key={n}>
              {n}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
