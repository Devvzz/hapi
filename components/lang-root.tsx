"use client";

import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { storeApp } from "@/lib/in-app";
import { getLang, loadLang, setLang, subscribeLang, tr, type Lang } from "@/lib/i18n";

function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, () => "en" as const);
}

const view = () => `${getLang()}-${storeApp()}`;

// Draws everything again when the language changes, so every text on the page follows it.
export function LangRoot({ children }: { children: ReactNode }) {
  const key = useSyncExternalStore(subscribeLang, view, () => "en-null");
  useEffect(loadLang, []);
  return <Fragment key={key}>{children}</Fragment>;
}

const LANGS: { value: Lang; name: string }[] = [
  { value: "en", name: "English" },
  { value: "sq", name: "Shqip" },
];

export function LangSwitch() {
  const lang = useLang();
  return (
    <div role="group" aria-label={tr("nav.language")} className="flex shrink-0 rounded-full border border-slate-200 bg-white p-0.5 text-xs font-semibold">
      {LANGS.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.value}
          title={l.name}
          aria-label={l.name}
          aria-pressed={lang === l.value}
          onClick={() => setLang(l.value)}
          className={`rounded-full px-2 py-1 uppercase transition ${lang === l.value ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}
        >
          {l.value}
        </button>
      ))}
    </div>
  );
}
