"use client";

import Link from "next/link";
import { useMemo } from "react";
import { isoDay } from "@/lib/calendar";
import { tr, typeLabel, titleLabel } from "@/lib/i18n";
import { deadlineLabel } from "@/lib/labels";
import { daysLeftLabel } from "@/lib/match";
import { useNow } from "@/lib/storage";
import { pickThree, useMatches, type Pick } from "@/lib/use-matches";

const KIND: Record<Pick["kind"], string> = {
  get soon() { return tr("firstThree.soon"); },
  get free() { return tr("firstThree.free"); },
  get big() { return tr("firstThree.big"); },
};

// Three to start with instead of the whole list, only for those with a profile.
export function FirstThree() {
  const { known, list } = useMatches();
  const now = useNow();
  const picks = useMemo(() => (now ? pickThree(list, isoDay(now)) : []), [list, now]);
  if (!known || picks.length === 0) return null;
  return (
    <section>
      <h2 className="mb-4 text-3xl font-extrabold">{tr("firstThree.title")}</h2>
      <ul className="grid gap-x-10 md:grid-cols-3">
        {picks.map(({ o, m, kind }) => {
          const left = daysLeftLabel(m);
          return (
            <li key={o.id} className="border-t-2 border-slate-900 py-5">
              <p className="font-bold text-teal-700">{KIND[kind]}</p>
              <h3 className="mt-1 text-2xl font-bold leading-tight">
                <Link href={`/opportunities/${o.id}`} className="hover:text-teal-700 hover:underline">{titleLabel(o.title)}</Link>
              </h3>
              <p className="mt-2 text-slate-600 first-letter:uppercase">{typeLabel(o.type)} · {o.provider}</p>
              <p className="mt-1">
                {tr("opportunitiesFeed.deadline")} {deadlineLabel(o)}
                {left && <span className="font-bold text-[#b93a0e]"> · {left}</span>}
              </p>
            </li>
          );
        })}
      </ul>
      <Link href="/opportunities" className="font-medium text-teal-700 underline underline-offset-4">
        {tr("firstThree.showAll", { count: list.length })}
      </Link>
    </section>
  );
}
