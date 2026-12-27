"use client";

import { aiAllowed } from "@/lib/ai-consent";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { track } from "@/lib/track";
import { useProfile } from "@/lib/use-profile";

type Found = {
  title: string;
  provider: string;
  type: string;
  deadline: string | null;
  cost: string | null;
  sourceUrl: string;
  sourceTitle: string;
};

export function FindMore() {
  const [profile] = useProfile();
  const [topic, setTopic] = useState("");
  const [items, setItems] = useState<Found[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error" | "quota">("idle");

  async function search() {
    if (!topic.trim() || !(await aiAllowed())) return;
    setState("loading");
    track("find_more");
    try {
      const res = await fetch("/api/find-more", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, country: profile.nationality || undefined }),
      });
      if (res.status === 429) {
        setState("quota");
        return;
      }
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { items: Found[] };
      setItems(data.items);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-dashed border-slate-300 bg-panel p-4">
      <h2 className="font-semibold">{tr("findMore.findMoreWithAi")}</h2>
      <p className="text-sm text-slate-600">{tr("findMore.geminiSearchesTheWebWithGoogle")}</p>
      <div className="flex flex-wrap gap-2">
        <input
          className="min-w-60 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          placeholder={tr("findMore.eGAiSummerSchoolRobotics")}
          maxLength={200}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
        />
        <button onClick={search} disabled={state === "loading"} className="rounded bg-violet-600 px-3 py-1.5 text-sm text-white disabled:opacity-50">
          {state === "loading" ? tr("findMore.searching") : tr("findMore.findMore")}
        </button>
      </div>
      {state === "error" && <p className="text-sm text-rose-700">{tr("findMore.theAiSearchIsUnavailableRight")}</p>}
      {state === "quota" && <p className="text-sm text-rose-700">{tr("findMore.theWebSearchQuotaForToday")}</p>}
      {items && items.length === 0 && <p className="text-sm text-slate-600">{tr("findMore.nothingWithASourceLinkWas")}</p>}
      {items && items.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">{tr("findMore.unverifiedCheckTheLink")}</p>
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.sourceUrl + item.title} className="rounded border border-amber-200 bg-amber-50 p-3 text-sm">
                <p className="font-medium">{item.title}</p>
                <p className="text-xs text-slate-600">
                  {tr("findMore.typeProviderDeadlineExtraCostExtra2", { type: item.type, provider: item.provider, extra: item.deadline ?? tr("common.tba"), extra2: item.cost ?? tr("common.checkYourself") })}
                </p>
                <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-700 underline">
                  {item.sourceTitle}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
