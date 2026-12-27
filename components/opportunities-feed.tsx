"use client";

import { aiAllowed } from "@/lib/ai-consent";
import { getLang, tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import { interestLabel, placeLabel, typeLabel } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { plain } from "@/lib/clean-text";
import { track } from "@/lib/track";
import Link from "next/link";
import { opportunities } from "@/lib/data";
import { formatDate, formatEventDates } from "@/lib/dates";
import { compareMatches, costOf, daysLeftLabel, isLocal, matchOpportunity, type Match, type SortKey } from "@/lib/match";
import { EMPTY_HIDDEN, EMPTY_LOG, EMPTY_PLAN, EMPTY_SAVED, STORAGE, addLog, profileIsSet, topicsOf } from "@/lib/profile";
import { useNow, useStored } from "@/lib/storage";
import { useProfile } from "@/lib/use-profile";
import { useStats } from "@/lib/social";
import { tasteFrom } from "@/lib/taste";
import { useOpportunityTexts } from "@/lib/opportunity-texts";
import type { Opportunity, OpportunityType } from "@/lib/types";
import { FindMore } from "./find-more";
import { ChatIcon, CalendarIcon, HeartIcon, Stars } from "./ui";

const MODE = { get online() { return tr("common.online"); }, get onsite() { return tr("common.onSite"); }, get hybrid() { return tr("common.hybrid"); } } as const;

const TYPES: OpportunityType[] = [
  "hackathon", "competition", "certificate", "course", "summer-school", "internship", "job",
  "scholarship", "grant", "conference", "exchange", "startup-program", "event", "community",
];

const PRICE_LIMITS = [0, 50, 100, 300]; // euro

const VERDICT_STYLE: Record<Match["verdict"], string> = {
  fits: "bg-emerald-100 text-emerald-800",
  check: "bg-amber-100 text-amber-800",
  "not-eligible": "bg-rose-100 text-rose-800",
};
const VERDICT_TEXT: Record<Match["verdict"], string> = { get fits() { return tr("opportunitiesFeed.fitsYou"); }, get check() { return tr("common.check"); }, get "not-eligible"() { return tr("opportunitiesFeed.notEligible"); } };

type Filters = { type: string; maxPrice: number | null; sortKey: SortKey; travelOnly: boolean; certOnly: boolean; onlineOnly: boolean; soonOnly: boolean; localOnly: boolean; showAll: boolean; query: string; limit: number };
const START: Filters = { type: "all", maxPrice: null, sortKey: "match", travelOnly: false, certOnly: false, onlineOnly: false, soonOnly: false, localOnly: false, showAll: false, query: "", limit: 30 };

// The filters stay as they were when the student opens an item and comes back.
let last: Filters = START;
const lastFilters = () => last;
function remember(next: Filters) {
  last = next;
}

function costLabel(o: Opportunity): string {
  if (o.costType === null) return tr("opportunitiesFeed.costCheckYourself");
  if (o.costType === "free") return tr("common.free");
  const price = o.price ? `${o.price.amount.toLocaleString("en-GB")} ${o.price.currency}` : tr("opportunitiesFeed.priceCheckYourself");
  return o.costType === "discount" ? tr("opportunitiesFeed.discountPrice", { price }) : tr("opportunitiesFeed.paidPrice", { price });
}

function travelLabel(o: Opportunity): string | null {
  if (o.travelPaid === "full") return tr("common.travelPaid");
  if (o.travelPaid === "partial") return tr("opportunitiesFeed.travelPartlyPaid");
  if (o.travelPaid === "none") return tr("opportunitiesFeed.travelNotCovered");
  return null;
}

export function OpportunitiesFeed() {
  const [profile] = useProfile();
  const [saved, setSaved] = useStored(STORAGE.saved, EMPTY_SAVED);
  const [hiddenIds, setHiddenIds] = useStored(STORAGE.hidden, EMPTY_HIDDEN);
  const [plan, setPlan] = useStored(STORAGE.plan, EMPTY_PLAN);
  const [, setLog] = useStored(STORAGE.log, EMPTY_LOG);

  const [f, setF] = useState(lastFilters);
  const { type, maxPrice, sortKey, travelOnly, certOnly, onlineOnly, soonOnly, localOnly, showAll, query, limit } = f;
  // Every change starts the list from the top again, unless it only shows more of it.
  const set = (patch: Partial<Filters>) => {
    const next = { ...f, limit: START.limit, ...patch };
    remember(next);
    setF(next);
  };
  const filtered = (Object.keys(START) as (keyof Filters)[]).some((k) => k !== "limit" && k !== "sortKey" && k !== "showAll" && f[k] !== START[k]);
  const [viewHidden, setViewHidden] = useState(false);
  const [why, setWhy] = useState<Record<string, string>>({});
  const [explained, setExplained] = useState("");
  const [whyState, setWhyState] = useState<"idle" | "loading" | "error">("idle");
  const now = useNow();
  const stats = useStats();
  const textsOf = useOpportunityTexts();

  // An item saved after it was hidden counts as saved.
  const hiddenItems = useMemo(() => opportunities.filter((o) => hiddenIds.includes(o.id) && !saved.includes(o.id)), [hiddenIds, saved]);
  const taste = useMemo(() => tasteFrom(opportunities.filter((o) => saved.includes(o.id)), hiddenItems), [saved, hiddenItems]);

  // Only what the student can surely apply to: eligible, open and within budget. The rest stays hidden unless asked for.
  const { ranked, hidden } = useMemo(() => {
    if (!now) return { ranked: [], hidden: 0 };
    const words = plain(query).split(/\s+/).filter(Boolean);
    if (viewHidden) return { ranked: hiddenItems.map((o) => ({ o, m: matchOpportunity(o, profile, now) })), hidden: 0 };
    const matching = opportunities
      .map((o) => {
        const m = matchOpportunity(o, profile, now);
        return { o, m: { ...m, score: m.score + taste(o).points } };
      })
      .filter(({ o, m }) => {
        if (hiddenItems.includes(o)) return false;
        if (type !== "all" && o.type !== type) return false;
        // An unknown price stays in the list, marked "check yourself", unless only free ones are wanted.
        if (maxPrice !== null && (costOf(o) ?? (maxPrice === 0 ? 1 : 0)) > maxPrice) return false;
        if (travelOnly && o.travelPaid !== "full" && o.travelPaid !== "partial") return false;
        if (certOnly && !o.certificateIncluded) return false;
        if (localOnly && !isLocal(o)) return false;
        if (onlineOnly && o.mode !== "online") return false;
        if (soonOnly && (m.daysLeft === null || m.closed || m.daysLeft > 30)) return false;
        if (words.length === 0) return true;
        const text = plain(`${o.title} ${o.provider} ${o.tags.join(" ")} ${getLang() === "en" ? "" : topicsOf(o.tags).map(interestLabel).join(" ")} ${o.location ?? ""} ${o.type} ${typeLabel(o.type)}`);
        return words.every((w) => text.includes(w));
      })
      .sort((a, b) => compareMatches(a, b, sortKey));
    // Without a profile Hapi cannot say what fits, so everything still open is shown without labels.
    const sure = matching.filter(({ m }) => (profileIsSet(profile) ? m.verdict === "fits" : !m.closed));
    return { ranked: showAll ? matching : sure, hidden: matching.length - sure.length };
  }, [now, profile, type, maxPrice, sortKey, showAll, travelOnly, certOnly, onlineOnly, soonOnly, localOnly, query, viewHidden, hiddenItems, taste]);

  const budget = profile.opportunityBudget ?? null;
  const priceLimits = budget === null || PRICE_LIMITS.includes(budget) ? PRICE_LIMITS : [...PRICE_LIMITS, budget].sort((a, b) => a - b);

  const visible = ranked.slice(0, limit);
  // Only these have a real reason to explain: the student can apply and it is about something they like.
  const topFits = visible.filter(({ m }) => m.verdict === "fits" && m.hits.length > 0).slice(0, 8);
  const topKey = `${getLang()} ${topFits.map(({ o }) => o.id).join(" ")}`; // the button comes back when the list, the profile or the language changes
  const profileKey = JSON.stringify(profile);
  const known = profileIsSet(profile);
  const profileEmpty = !profile.nationality && profile.age === null && profile.interests.length === 0;

  function toggleSaved(o: Opportunity) {
    const isSaved = saved.includes(o.id);
    setSaved(isSaved ? saved.filter((id) => id !== o.id) : [...saved, o.id]);
    if (!isSaved) track("save", o.type);
    setLog((l) => addLog(l, isSaved ? tr("opportunitiesFeed.removedFromCalendar") : tr("opportunitiesFeed.addedToCalendar"), o.title));
  }

  function toggleHidden(o: Opportunity) {
    const isHidden = hiddenIds.includes(o.id);
    setHiddenIds(isHidden ? hiddenIds.filter((id) => id !== o.id) : [...hiddenIds, o.id]);
    if (isHidden && hiddenItems.length === 1) setViewHidden(false); // the last one is back in the list
  }

  function addCost(o: Opportunity) {
    if (!o.price) return;
    setPlan([
      ...plan,
      {
        id: `opp-${o.id}`,
        item: o.title,
        amount: o.price.amount,
        currency: o.price.currency,
        dueDate: o.deadline?.slice(0, 10) ?? null,
        status: "unpaid",
        sourceUrl: o.sourceUrl,
      },
    ]);
    setLog((l) => addLog(l, tr("common.addedCost"), `${o.title}: ${o.price!.amount} ${o.price!.currency}`));
  }

  async function explainTop() {
    if (!(await aiAllowed())) return;
    setWhyState("loading");
    try {
      const res = await fetch("/api/why", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang: getLang(), profile, ids: topFits.map(({ o }) => o.id) }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as { lines: { id: string; line: string }[] };
      setWhy((w) => ({ ...w, ...Object.fromEntries(data.lines.map((l) => [l.id, l.line])) }));
      setExplained(topKey + profileKey);
      setWhyState("idle");
    } catch {
      setWhyState("error");
    }
  }

  return (
    <div className="space-y-5">
      {profileEmpty && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {trx("opportunitiesFeed.fillInYourProfileToGet", { link: (c) => <Link href="/profile" className="underline">{c}</Link> })}
        </p>
      )}

      <p className="text-sm text-slate-600">
        {trx("submit.cta", { link: (c) => <Link href="/submit" className="font-medium text-teal-700 underline">{c}</Link> })}
      </p>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-panel p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <input className="rounded-lg border border-slate-300 bg-white px-3 py-1.5" placeholder={tr("opportunitiesFeed.searchEGAiViennaScholarship")} value={query} onChange={(e) => set({ query: e.target.value })} />
        <select aria-label={tr("opportunitiesFeed.typeOfOpportunity")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={type} onChange={(e) => set({ type: e.target.value })}>
          <option value="all">{tr("opportunitiesFeed.allTypes")}</option>
          {TYPES.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
        </select>
        <select aria-label={tr("opportunitiesFeed.highestPrice")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={maxPrice ?? "any"} onChange={(e) => set({ maxPrice: e.target.value === "any" ? null : Number(e.target.value) })}>
          <option value="any">{tr("opportunitiesFeed.anyPrice")}</option>
          {priceLimits.map((n) => (
            <option key={n} value={n}>
              {n === 0 ? tr("common.freeOnly") : tr(n === budget ? "opportunitiesFeed.upToYourLimit" : "opportunitiesFeed.upTo", { amount: n.toLocaleString("en-GB") })}
            </option>
          ))}
        </select>
        <select aria-label={tr("opportunitiesFeed.sortOpportunities")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={sortKey} onChange={(e) => set({ sortKey: e.target.value as SortKey })}>
          <option value="match">{tr("opportunitiesFeed.sortBestMatch")}</option>
          <option value="deadline">{tr("opportunitiesFeed.sortDeadlineSoonest")}</option>
          <option value="cost">{tr("opportunitiesFeed.sortCheapest")}</option>
        </select>
        {([
          ["localOnly", tr("opportunitiesFeed.nearYou")],
          ["travelOnly", tr("common.travelPaid")],
          ["certOnly", tr("opportunitiesFeed.certificateIncluded")],
          ["onlineOnly", tr("common.online")],
          ["soonOnly", tr("opportunitiesFeed.deadlineIn30Days")],
        ] as const).map(([key, label]) => (
          <label key={label} className="flex items-center gap-2">
            <input type="checkbox" checked={f[key]} onChange={(e) => set({ [key]: e.target.checked })} />
            {label}
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-slate-600">
          {!now ? tr("common.loading") : viewHidden ? tr("opportunitiesFeed.countHidden", { count: ranked.length }) : !known ? tr("opportunitiesFeed.countOpportunities", { count: ranked.length }) : showAll ? tr("opportunitiesFeed.countResultsIncludingOnesToCheck", { count: ranked.length }) : tr("opportunitiesFeed.countYouCanApplyTo", { count: ranked.length })}
        </span>
        {(hiddenItems.length > 0 || viewHidden) && (
          <button onClick={() => setViewHidden(!viewHidden)} aria-pressed={viewHidden} className="text-slate-600 underline">
            {viewHidden ? tr("opportunitiesFeed.backToTheList") : tr("opportunitiesFeed.hiddenCount", { count: hiddenItems.length })}
          </button>
        )}
        {!known && (
          <Link href="/profile" className="font-medium text-teal-700 underline">
            {tr("opportunitiesFeed.addYourProfileToSeeWhich")}
          </Link>
        )}
        {filtered && !viewHidden && (
          <button onClick={() => set({ ...START, sortKey, showAll })} className="text-slate-600 underline">
            {tr("opportunitiesFeed.clearFilters")}
          </button>
        )}
        {known && !viewHidden && topFits.length > 0 && explained !== topKey + profileKey && <button onClick={explainTop} disabled={whyState === "loading"} className="rounded bg-teal-700 px-3 py-1.5 text-white disabled:opacity-50">
          {whyState === "loading" ? tr("opportunitiesFeed.writing") : tr("opportunitiesFeed.whyDoMyTopMatchesFit")}
        </button>}
        {whyState === "error" && <span className="text-rose-700">{tr("opportunitiesFeed.aiIsBusyTheRuleBased")}</span>}
      </div>

      {now && ranked.length === 0 && !viewHidden && <p className="rounded-2xl border border-dashed border-slate-300 bg-panel p-6 text-center text-sm text-slate-600">{tr("opportunitiesFeed.nothingFound")}</p>}

      <ul className="grid gap-4 md:grid-cols-2">
        {visible.map(({ o, m }, i) => {
          const isSaved = saved.includes(o.id);
          const costAdded = plan.some((r) => r.id === `opp-${o.id}`);
          const travel = travelLabel(o);
          return (
            <li key={o.id} className="welcome-in glow-card flex flex-col gap-2 rounded-2xl border border-slate-200 bg-panel p-4" style={{ animationDelay: `${(i % 12) * 35}ms` }}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{typeLabel(o.type)} · {o.provider}</p>
                  <h2 className="font-semibold">
                    <Link href={`/opportunities/${o.id}`} className="hover:text-teal-800">
                      {o.title}
                    </Link>
                  </h2>
                </div>
                {known && <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${VERDICT_STYLE[m.verdict]}`}>{m.verdict === "fits" && m.hits.length === 0 ? tr("opportunitiesFeed.youCanApply") : VERDICT_TEXT[m.verdict]}</span>}
              </div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600">
                {o.applyOpens && <div><dt className="inline font-medium">{tr("opportunitiesFeed.opens")} </dt><dd className="inline">{formatDate(o.applyOpens)}</dd></div>}
                <div><dt className="inline font-medium">{tr("opportunitiesFeed.deadline")} </dt><dd className="inline">{o.type === "community" && !o.deadline ? tr("common.joinAnyTime") : formatDate(o.deadline)}{daysLeftLabel(m) && <strong className="font-medium text-rose-700"> · {daysLeftLabel(m)}</strong>}</dd></div>
                {o.eventDates && <div><dt className="inline font-medium">{tr("opportunitiesFeed.event")} </dt><dd className="inline">{formatEventDates(o.eventDates)}</dd></div>}
                {o.resultsDate && <div><dt className="inline font-medium">{tr("opportunitiesFeed.results")} </dt><dd className="inline">{formatDate(o.resultsDate)}</dd></div>}
              </dl>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded bg-slate-100 px-2 py-0.5">{costLabel(o)}</span>
                {travel && <span className="rounded bg-slate-100 px-2 py-0.5">{travel}</span>}
                {o.certificateIncluded && <span className="rounded bg-slate-100 px-2 py-0.5">{tr("opportunitiesFeed.certificate")}</span>}
                <span className="rounded bg-slate-100 px-2 py-0.5">{o.mode ? MODE[o.mode] : tr("opportunitiesFeed.formatTba")}{o.location ? ` · ${placeLabel(o.location)}` : ""}</span>
              </div>
              {why[o.id] && <p className="rounded bg-teal-50 p-2 text-sm text-teal-900">{why[o.id]}</p>}
              {known && m.reasons.length > 0 && <p className="text-xs text-slate-600">{m.reasons.join(" · ")}</p>}
              {!viewHidden && taste(o).sameTopic && <p className="text-xs font-medium text-teal-800">{tr("opportunitiesFeed.likeWhatYouSaved")}</p>}
              {o.discountNote && <p className="text-xs text-slate-600">{textsOf(o).discountNote}</p>}
              {o.note && <p className="text-xs text-slate-500">{textsOf(o).note}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-sm">
                <button onClick={() => toggleSaved(o)} className="rounded border border-teal-700 px-2 py-1 text-teal-800">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarIcon size={14} /> {isSaved ? tr("opportunitiesFeed.inCalendar") : tr("common.addToCalendar")}
                  </span>
                </button>
                {!isSaved && (
                  <button onClick={() => toggleHidden(o)} title={viewHidden ? undefined : tr("opportunitiesFeed.hideAndShowFewer")} className="rounded border border-slate-300 px-2 py-1 text-slate-700 hover:border-slate-400">
                    {viewHidden ? tr("opportunitiesFeed.showAgain") : tr("opportunitiesFeed.hide")}
                  </button>
                )}
                {o.price && (o.costType === "paid" || o.costType === "discount") && (
                  <button onClick={() => addCost(o)} disabled={costAdded} className="rounded bg-teal-700 px-2 py-1 text-white disabled:opacity-50">
                    {costAdded ? tr("opportunitiesFeed.costInPlan") : tr("opportunitiesFeed.addCostToMyPlan")}
                  </button>
                )}
                <Link href={`/opportunities/${o.id}`} className="inline-flex items-center gap-2 rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:border-violet-400/60">
                  {stats.get(o.id)?.likes ? <><HeartIcon size={13} className="text-rose-700" /> {stats.get(o.id)!.likes}</> : null}
                  {stats.get(o.id)?.reviews ? (
                    <>
                      <Stars value={stats.get(o.id)!.avg_rating ?? 0} size={12} /> {stats.get(o.id)!.avg_rating}
                    </>
                  ) : null}
                  <span className="text-violet-300">{tr("opportunitiesFeed.reviewsDetails")}</span>
                </Link>
                <Link href={`/opportunities/${o.id}#questions`} className="inline-flex items-center gap-1.5 rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:text-teal-800">
                  <ChatIcon size={13} /> {tr("opportunitiesFeed.askOrComment")}
                </Link>
                <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="ml-auto text-xs text-teal-700 underline">
                  {tr("opportunitiesFeed.sourceCheckedLastchecked", { lastChecked: o.lastChecked })}
                </a>
              </div>
            </li>
          );
        })}
      </ul>
      {ranked.length > limit && (
        <button onClick={() => set({ limit: limit + 30 })} className="rounded-lg border border-slate-300 bg-panel px-4 py-2 text-sm">
          {tr("opportunitiesFeed.showMore")}
        </button>
      )}
      {now && hidden > 0 && (
        <p className="text-xs text-slate-500">
          {showAll
            ? tr("opportunitiesFeed.showingEverythingIncludingOnesThatDo")
            : tr(known ? "opportunitiesFeed.hiddenMoreDoNotApplyTo" : "opportunitiesFeed.moreAreClosed", { hidden })}{" "}
          <button onClick={() => set({ showAll: !showAll })} className="underline">
            {showAll ? tr("common.showOnlyWhatICanApply") : tr("common.showThem")}
          </button>
        </p>
      )}
      <FindMore />
    </div>
  );
}
