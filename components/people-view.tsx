"use client";

import { tr } from "@/lib/i18n";
import { typeLabel } from "@/lib/i18n";
import { capitalizeName } from "@/lib/user";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { opportunities } from "@/lib/data";
import { fetchPublicProfile, timeAgo, type PublicProfile, type Review } from "@/lib/social";
import { useAccount } from "./account-provider";
import { BlockedList, SafetyButtons, useBlocked } from "./safety";
import { HeartIcon, Stars } from "./ui";

type Data = { profile: PublicProfile | null; likes: string[]; reviews: Review[] };

// A student's public page: first name, what they liked and the reviews they wrote. Nothing else is shown.
export function PeopleView({ id }: { id: string }) {
  const account = useAccount();
  const [data, setData] = useState<Data | null>(null);
  const { isBlocked, unblock } = useBlocked();

  useEffect(() => {
    let live = true;
    fetchPublicProfile(id).then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [id]);

  if (!data) return <p className="pt-10 text-center text-sm text-slate-500">{tr("common.loading")}</p>;
  if (!data.profile) return <p className="pt-10 text-center text-slate-600">{tr("peopleView.thisProfileDoesNotExist")}</p>;
  if (isBlocked(id))
    return (
      <p className="pt-10 text-center text-slate-600">
        {tr("safety.youBlocked")}{" "}
        <button onClick={() => unblock(id)} className="text-teal-700 underline">
          {tr("safety.unblock")}
        </button>
      </p>
    );
  const { profile, likes, reviews } = data;
  const liked = likes.map((l) => opportunities.find((o) => o.id === l)).filter((o) => o !== undefined);
  const mine = account.userId === id;

  return (
    <div className="space-y-10">
      <header className="relative flex flex-wrap items-center gap-6 pt-4">
        <span className="welcome-in relative flex h-24 w-24 items-center justify-center rounded-3xl bg-teal-700 font-display text-4xl font-extrabold text-white ">
          {profile.display_name.charAt(0).toUpperCase()}
        </span>
        <div className="relative space-y-1">
          <p className="welcome-in text-xs font-medium uppercase tracking-[0.3em] text-violet-300">{mine ? tr("peopleView.yourPublicProfile") : tr("peopleView.studentOnHapi")}</p>
          <h1 className="welcome-in text-4xl font-extrabold tracking-tight sm:text-5xl" style={{ animationDelay: "80ms" }}>
            {capitalizeName(profile.display_name)}
          </h1>
          <p className="welcome-in text-sm text-slate-500" style={{ animationDelay: "160ms" }}>
            {tr("peopleView.joinedTimeagoCountLikedCount2Extra", { timeAgo: timeAgo(profile.created_at), count: liked.length, count2: reviews.length, extra: reviews.length === 1 ? tr("common.review") : tr("common.reviews") })}
          </p>
          <SafetyButtons kind="profile" targetId={id} userId={id} name={capitalizeName(profile.display_name)} text={profile.display_name} />
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <HeartIcon className="text-rose-700" filled /> {tr("common.liked")}
        </h2>
        {liked.length === 0 ? (
          <p className="text-sm text-slate-500">{tr("peopleView.nothingLikedYet")}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {liked.map((o, i) => (
              <li key={o.id} className="welcome-in" style={{ animationDelay: `${i * 40}ms` }}>
                <Link href={`/opportunities/${o.id}`} className="glow-card block rounded-2xl border border-slate-200 bg-panel p-4">
                  <p className="text-xs uppercase tracking-wider text-slate-500">{typeLabel(o.type)}</p>
                  <p className="font-medium text-slate-900">{o.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{tr("peopleView.reviews")}</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">{tr("peopleView.noReviewsYet")}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {reviews.map((r) => {
              const o = opportunities.find((x) => x.id === r.opportunity_id);
              return (
                <li key={r.id} className="glow-card space-y-2 rounded-2xl border border-slate-200 bg-panel p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/opportunities/${r.opportunity_id}`} className="font-medium text-slate-900 hover:text-teal-800">
                      {o?.title ?? r.opportunity_id}
                    </Link>
                    <Stars value={r.rating} />
                  </div>
                  <p className="text-xs text-slate-500">{tr("peopleView.tookPartInYear", { year: r.year })}</p>
                  <p className="whitespace-pre-line text-sm text-slate-700">{r.body}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {mine && <BlockedList />}
    </div>
  );
}

// /people?id=… : read the id from the address.
export function PersonFromQuery() {
  const id = useSearchParams().get("id");
  if (!id)
    return (
      <div className="mx-auto max-w-md space-y-3 pt-10 text-center">
        <h1 className="text-2xl font-extrabold">{tr("peopleView.noProfilePicked")}</h1>
        <p className="text-slate-600">{tr("peopleView.openAnOpportunityAndTapA")}</p>
        <Link href="/opportunities" className="inline-block rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
          {tr("peopleView.seeOpportunities")}
        </Link>
      </div>
    );
  return <PeopleView id={id} />;
}
