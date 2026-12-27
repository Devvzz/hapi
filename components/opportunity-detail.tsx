"use client";

import { getLang, tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import { placeLabel, typeLabel } from "@/lib/i18n";
import { capitalizeName } from "@/lib/user";
import { track } from "@/lib/track";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatDate, formatEventDates } from "@/lib/dates";
import { opportunities } from "@/lib/data";
import { GROUP_LABEL } from "@/lib/education";
import { daysLeftLabel, matchOpportunity } from "@/lib/match";
import { useOpportunityTexts } from "@/lib/opportunity-texts";
import { EMPTY_LOG, EMPTY_SAVED, STORAGE, addLog, profileIsSet } from "@/lib/profile";
import { addComment, deleteComment, deleteReview, fetchComments, fetchReviews, myLikes, saveReview, setLike, timeAgo, useStats, type Comment, type Review } from "@/lib/social";
import { useNow, useStored } from "@/lib/storage";
import { shareLink } from "@/lib/share";
import { tasteFrom } from "@/lib/taste";
import { useProfile } from "@/lib/use-profile";
import type { Opportunity } from "@/lib/types";
import { useAccount } from "./account-provider";
import { SafetyButtons, useBlocked } from "./safety";
import { CalendarIcon, ChatIcon, ExternalIcon, HeartIcon, PageHero, SignInPrompt, StarPicker, Stars } from "./ui";

const MODE = { get online() { return tr("common.online"); }, get onsite() { return tr("common.onSite"); }, get hybrid() { return tr("common.hybrid"); } } as const;
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const VERDICT = () => ({ fits: [tr("common.youCanApply"), "border-emerald-400/50 bg-emerald-500/10 text-emerald-800"], check: [tr("opportunityDetail.checkFirst"), "border-amber-300/50 bg-amber-500/10 text-amber-800"], "not-eligible": [tr("common.notOpenToYou"), "border-rose-400/50 bg-rose-500/10 text-rose-800"] }) as const;

function cost(o: Opportunity): string {
  if (o.costType === "free") return tr("common.free");
  if (o.price) return `${o.price.amount.toLocaleString("en-GB")} ${o.price.currency}`;
  return tr("opportunityDetail.checkYourself");
}

function Name({ id, name }: { id: string; name: string | undefined }) {
  return (
    <Link href={`/people?id=${id}`} className="font-medium text-slate-900 hover:text-teal-800">
      {name ? capitalizeName(name) : tr("common.student")}
    </Link>
  );
}

function Avatar({ name }: { name: string | undefined }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">
      {(name ?? "?").charAt(0).toUpperCase()}
    </span>
  );
}

export function OpportunityDetail({ o }: { o: Opportunity }) {
  const account = useAccount();
  const [profile] = useProfile();
  const now = useNow();
  const textsOf = useOpportunityTexts();
  const stats = useStats().get(o.id);
  const [saved, setSaved] = useStored(STORAGE.saved, EMPTY_SAVED);
  const [, setLog] = useStored(STORAGE.log, EMPTY_LOG);
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [allReviews, setReviews] = useState<Review[]>([]);
  const [allComments, setComments] = useState<Comment[]>([]);
  const blocked = useBlocked().list;
  const reviews = useMemo(() => allReviews.filter((r) => !blocked.some((b) => b.id === r.user_id)), [allReviews, blocked]);
  const comments = useMemo(() => allComments.filter((c) => !blocked.some((b) => b.id === c.user_id)), [allComments, blocked]);
  const uid = account.userId;

  const load = useCallback(async () => {
    const [r, c] = await Promise.all([fetchReviews(o.id), fetchComments(o.id)]);
    setReviews(r);
    setComments(c);
  }, [o.id]);

  useEffect(() => {
    let live = true;
    Promise.all([fetchReviews(o.id), fetchComments(o.id)]).then(([r, c]) => {
      if (!live) return;
      setReviews(r);
      setComments(c);
    });
    return () => {
      live = false;
    };
  }, [o.id]);
  useEffect(() => {
    let live = true;
    if (uid) void myLikes(uid).then((s) => live && setLiked(s.has(o.id)));
    return () => {
      live = false;
    };
  }, [uid, o.id]);

  const m = now && profileIsSet(profile) ? matchOpportunity(o, profile, now) : null;
  const inCalendar = saved.includes(o.id);
  const likes = stats?.likes ?? 0;

  // Open ones on the same subject; with a profile, only what the student can apply to.
  const similar = useMemo(() => {
    if (!now) return [];
    const taste = tasteFrom([o], []);
    return opportunities
      .map((x) => ({ o: x, m: matchOpportunity(x, profile, now), t: taste(x) }))
      .filter(({ m, t }) => t.sameTopic && !m.closed && (!profileIsSet(profile) || m.verdict === "fits"))
      .sort((a, b) => b.t.points - a.t.points || b.m.score - a.m.score)
      .slice(0, 3);
  }, [o, now, profile]);

  async function share() {
    setCopied(await shareLink(`/opportunities/${o.id}`, o.title, getLang()));
  }

  async function toggleLike() {
    if (!uid) return;
    setLiked(!liked);
    if (!(await setLike(uid, o.id, !liked))) setLiked(liked); // not saved: show it as it was
  }

  const byYear = useMemo(() => {
    const map = new Map<number, Review[]>();
    for (const r of reviews) map.set(r.year, [...(map.get(r.year) ?? []), r]);
    return [...map.entries()].sort((a, b) => b[0] - a[0]);
  }, [reviews]);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const facts: [string, string][] = [
    [tr("common.applicationsOpen"), formatDate(o.applyOpens, now !== null)],
    [tr("common.deadline"), [o.type === "community" && !o.deadline ? tr("common.joinAnyTime") : formatDate(o.deadline, now !== null), m && daysLeftLabel(m)].filter(Boolean).join(" · ")],
    [tr("common.event"), formatEventDates(o.eventDates)],
    [tr("common.results"), formatDate(o.resultsDate, now !== null)],
    [tr("common.cost"), cost(o)],
    [tr("opportunityDetail.travel"), o.travelPaid === "full" ? tr("opportunityDetail.paidByOrganiser") : o.travelPaid === "partial" ? tr("opportunityDetail.partlyPaid") : o.travelPaid === "none" ? tr("opportunityDetail.notCovered") : tr("opportunityDetail.checkYourself")],
    [tr("opportunityDetail.format"), [o.mode ? MODE[o.mode] : tr("common.tba"), o.location && placeLabel(o.location)].filter(Boolean).join(" · ")],
    [tr("opportunityDetail.whoCanApply"), o.eligibility.levels ? sentence(o.eligibility.levels.map((l) => GROUP_LABEL[l]).join(", ")) : tr("opportunityDetail.notLimitedByEducationLevel")],
  ];

  return (
    <div className="space-y-10">
      <PageHero kicker={`${typeLabel(o.type)} · ${o.provider}`} title={o.title} subtitle={textsOf(o).note}>
        <div className="flex flex-col items-end gap-2">
          {m && <span className={`rounded-full border px-3 py-1 text-sm ${VERDICT()[m.verdict][1]}`}>{VERDICT()[m.verdict][0]}</span>}
          {stats && stats.reviews > 0 && (
            <span className="flex items-center gap-2 text-sm text-slate-600">
              <Stars value={stats.avg_rating ?? 0} /> {stats.avg_rating} · {stats.reviews} {stats.reviews === 1 ? tr("common.review") : tr("common.reviews")}
            </span>
          )}
        </div>
      </PageHero>

      <div className="welcome-in flex flex-wrap gap-3" style={{ animationDelay: "260ms" }}>
        <button
          onClick={toggleLike}
          disabled={!uid}
          title={uid ? undefined : tr("opportunityDetail.logInToLike")}
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition ${liked ? "border-rose-400/60 bg-rose-500/15 text-rose-800 " : "border-slate-200 bg-panel hover:border-rose-400/50"} disabled:opacity-60`}
        >
          <HeartIcon filled={liked} /> {liked ? tr("common.liked") : tr("opportunityDetail.like")} · {likes + (liked && !stats ? 1 : 0)}
        </button>
        <button
          onClick={() => {
            setSaved(inCalendar ? saved.filter((x) => x !== o.id) : [...saved, o.id]);
            setLog((l) => addLog(l, inCalendar ? tr("opportunitiesFeed.removedFromCalendar") : tr("opportunitiesFeed.addedToCalendar"), o.title));
            if (!inCalendar) track("save", o.type);
          }}
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition ${inCalendar ? "border-cyan-300/60 bg-cyan-400/10 text-teal-800" : "border-slate-200 bg-panel hover:border-cyan-300/50"}`}
        >
          <CalendarIcon /> {inCalendar ? tr("opportunityDetail.inYourCalendar") : tr("common.addToCalendar")}
        </button>
        <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-medium text-white">
          {tr("common.officialPage")} <ExternalIcon />
        </a>
        <button onClick={share} className="rounded-xl border border-slate-200 bg-panel px-4 py-2.5 text-sm transition hover:border-slate-400">
          {copied ? tr("opportunityDetail.linkCopied") : tr("opportunityDetail.share")}
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {facts.map(([k, v], i) => (
          <div key={k} className="welcome-in rounded-2xl border border-slate-200 bg-panel p-4" style={{ animationDelay: `${300 + i * 40}ms` }}>
            <p className="text-xs uppercase tracking-wider text-slate-500">{k}</p>
            <p className="mt-1 font-medium text-slate-900">{v}</p>
          </div>
        ))}
      </section>

      {m && m.reasons.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-panel p-5">
          <h2 className="mb-2 text-lg font-bold">{tr("opportunityDetail.forYou")}</h2>
          <ul className="flex flex-wrap gap-2 text-sm">
            {m.reasons.map((r) => (
              <li key={r} className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-slate-700">
                {r}
              </li>
            ))}
          </ul>
          {o.eligibility.nationality?.evidence && <p className="mt-3 text-xs text-slate-500">{tr("opportunityDetail.fromTheOfficialPageEvidence", { evidence: o.eligibility.nationality.evidence })}</p>}
        </section>
      )}

      {similar.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{tr("opportunityDetail.similarOnes")}</h2>
          <ul className="grid gap-3 md:grid-cols-3">
            {similar.map(({ o: x }) => (
              <li key={x.id}>
                <Link href={`/opportunities/${x.id}`} className="glow-card block h-full space-y-1 rounded-2xl border border-slate-200 bg-panel p-4">
                  <span className="block text-xs uppercase tracking-wide text-slate-500">{typeLabel(x.type)} · {x.provider}</span>
                  <span className="block font-semibold text-slate-900">{x.title}</span>
                  <span className="block text-xs text-slate-600">{tr("common.deadlineDate", { date: formatDate(x.deadline) })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{tr("opportunityDetail.fromStudentsWhoTookPart")}</p>
            <h2 className="text-3xl font-extrabold">
              {trx("opportunityDetail.reviewsByYear", { b: (c) => <span className="text-gradient">{c}</span> })}
            </h2>
          </div>
          {reviews.length > 0 && (
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-panel px-5 py-3">
              <span className="font-display text-4xl font-bold text-gradient">{avg.toFixed(1)}</span>
              <div className="space-y-1">
                <Stars value={avg} />
                <p className="text-xs text-slate-500">
                  {reviews.length} {reviews.length === 1 ? tr("common.review") : tr("common.reviews")}
                </p>
              </div>
              <div className="hidden w-32 space-y-0.5 sm:block">
                {[5, 4, 3, 2, 1].map((n) => {
                  const c = reviews.filter((r) => r.rating === n).length;
                  return (
                    <div key={n} className="flex items-center gap-1 text-[10px] text-slate-500">
                      {n}
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <span className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300" style={{ width: `${(c / reviews.length) * 100}%` }} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {uid ? <ReviewForm o={o} uid={uid} mine={reviews.filter((r) => r.user_id === uid)} onSaved={load} /> : <SignInPrompt why={tr("opportunityDetail.tookPartBeforeLogInTo")} />}

        {byYear.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">{tr("opportunityDetail.noReviewsYetIfYouTook")}</p>
        ) : (
          byYear.map(([year, list]) => (
            <div key={year} className="space-y-3">
              <h3 className="flex items-center gap-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
                <span className="font-display text-2xl font-bold normal-case tracking-normal text-slate-900">{year}</span> {list.length} {list.length === 1 ? tr("common.review") : tr("common.reviews")}
                <span className="h-px flex-1 bg-gradient-to-r from-violet-500/40 to-transparent" />
              </h3>
              <ul className="grid gap-3 md:grid-cols-2">
                {list.map((r) => (
                  <li key={r.id} className="glow-card space-y-2 rounded-2xl border border-slate-200 bg-panel p-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.profiles?.display_name} />
                      <div className="min-w-0 flex-1 text-sm">
                        <Name id={r.user_id} name={r.profiles?.display_name} />
                        <p className="text-xs text-slate-500">{timeAgo(r.created_at)}</p>
                      </div>
                      <Stars value={r.rating} />
                    </div>
                    <p className="whitespace-pre-line text-sm text-slate-700">{r.body}</p>
                    <SafetyButtons kind="review" targetId={String(r.id)} userId={r.user_id} name={r.profiles?.display_name ?? tr("common.student")} text={r.body} />
                    {r.user_id === uid && (
                      <button onClick={() => deleteReview(r.id).then(load)} className="text-xs text-slate-500 hover:text-rose-700">
                        {tr("opportunityDetail.deleteMyReview")}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <Comments o={o} uid={uid} comments={comments} reload={load} />
    </div>
  );
}

function ReviewForm({ o, uid, mine, onSaved }: { o: Opportunity; uid: string; mine: Review[]; onSaved: () => void }) {
  const thisYear = new Date().getFullYear();
  const [rating, setRating] = useState(0);
  const [year, setYear] = useState(thisYear);
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done" | string>("idle");
  const existing = mine.find((r) => r.year === year);

  async function submit() {
    if (rating === 0 || body.trim().length < 10) return;
    setState("saving");
    const err = await saveReview({ user_id: uid, opportunity_id: o.id, rating, year, body: body.trim() });
    if (err) setState(err);
    else {
      setState("done");
      setBody("");
      setRating(0);
      onSaved();
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-violet-400/30 bg-panel p-5 ">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold">{tr("opportunityDetail.tookPartLeaveAReview")}</h3>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          {tr("opportunityDetail.iTookPartIn")}
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-lg border border-slate-200 px-2 py-1">
            {Array.from({ length: 7 }, (_, i) => thisYear - i).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>
      <StarPicker value={rating} onChange={setRating} />
      <textarea
        rows={3}
        maxLength={1500}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={tr("opportunityDetail.whatWasItLikeWasIt")}
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={submit} disabled={rating === 0 || body.trim().length < 10 || state === "saving"} className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
          {state === "saving" ? tr("common.saving") : existing ? tr("opportunityDetail.updateMyYearReview", { year }) : tr("opportunityDetail.postReview")}
        </button>
        <span className="text-xs text-slate-500">{state === "done" ? tr("opportunityDetail.thanksYourReviewIsLive") : state !== "idle" && state !== "saving" ? state : tr("opportunityDetail.shownWithYourFirstNameAt")}</span>
      </div>
    </div>
  );
}

function Comments({ o, uid, comments, reload }: { o: Opportunity; uid: string | null; comments: Comment[]; reload: () => void }) {
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const top = comments.filter((c) => c.parent_id === null).reverse();

  async function post(body: string, parent: number | null) {
    if (!uid || !body.trim()) return;
    const err = await addComment({ user_id: uid, opportunity_id: o.id, parent_id: parent, body: body.trim() });
    setError(err);
    if (err) return;
    if (parent) {
      setReply("");
      setReplyTo(null);
    } else setText("");
    reload();
  }

  return (
    <section id="questions" className="scroll-mt-24 space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{tr("opportunityDetail.askAndAnswer")}</p>
        <h2 className="flex items-center gap-2 text-3xl font-extrabold">
          {trx("opportunityDetail.questionsComments", { b: (c) => <span className="text-gradient">{c}</span> })}
        </h2>
      </div>
      {uid ? (
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} onKeyDown={(e) => e.key === "Enter" && post(text, null)} placeholder={tr("opportunityDetail.askSomethingOrShareATip")} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm" />
          <button onClick={() => post(text, null)} disabled={!text.trim()} className="flex items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white disabled:opacity-40">
            <ChatIcon size={16} /> {tr("opportunityDetail.post")}
          </button>
        </div>
      ) : (
        <SignInPrompt why={tr("opportunityDetail.logInToAskAQuestion")} />
      )}
      {error && <p className="text-sm text-rose-700">{error}</p>}
      {top.length === 0 && <p className="text-sm text-slate-500">{tr("opportunityDetail.noQuestionsYet")}</p>}
      <ul className="space-y-3">
        {top.map((c) => {
          const replies = comments.filter((r) => r.parent_id === c.id);
          return (
            <li key={c.id} className="space-y-3 rounded-2xl border border-slate-200 bg-panel p-4">
              <div className="flex gap-3">
                <Avatar name={c.profiles?.display_name} />
                <div className="min-w-0 flex-1 text-sm">
                  <p>
                    <Name id={c.user_id} name={c.profiles?.display_name} /> <span className="text-xs text-slate-500">· {timeAgo(c.created_at)}</span>
                  </p>
                  <p className="whitespace-pre-line text-slate-700">{c.body}</p>
                  <div className="mt-1 flex gap-3 text-xs">
                    {uid && (
                      <button onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} className="text-violet-300 hover:text-teal-800">
                        {tr("opportunityDetail.reply")}
                      </button>
                    )}
                    <SafetyButtons kind="comment" targetId={String(c.id)} userId={c.user_id} name={c.profiles?.display_name ?? tr("common.student")} text={c.body} />
                    {c.user_id === uid && (
                      <button onClick={() => deleteComment(c.id).then(reload)} className="text-slate-500 hover:text-rose-700">
                        {tr("opportunityDetail.delete")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {replies.length > 0 && (
                <ul className="ml-12 space-y-2 border-l border-violet-400/30 pl-4">
                  {replies.map((r) => (
                    <li key={r.id} className="text-sm">
                      <Name id={r.user_id} name={r.profiles?.display_name} /> <span className="text-xs text-slate-500">· {timeAgo(r.created_at)}</span>
                      <p className="whitespace-pre-line text-slate-700">{r.body}</p>
                      <SafetyButtons kind="comment" targetId={String(r.id)} userId={r.user_id} name={r.profiles?.display_name ?? tr("common.student")} text={r.body} />
                      {r.user_id === uid && (
                        <button onClick={() => deleteComment(r.id).then(reload)} className="text-xs text-slate-500 hover:text-rose-700">
                          {tr("opportunityDetail.delete")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {replyTo === c.id && (
                <div className="ml-12 flex gap-2">
                  <input autoFocus value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} onKeyDown={(e) => e.key === "Enter" && post(reply, c.id)} placeholder={tr("opportunityDetail.writeAReply")} className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                  <button onClick={() => post(reply, c.id)} disabled={!reply.trim()} className="rounded-xl bg-teal-700 px-3 text-sm text-white disabled:opacity-40">
                    {tr("opportunityDetail.reply")}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
