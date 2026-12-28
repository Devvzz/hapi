"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { opportunities } from "@/lib/data";
import { daysUntil, formatDay, parseDeadline } from "@/lib/dates";
import { tr, typeLabel } from "@/lib/i18n";
import { useNow } from "@/lib/storage";

const FIRST = 8;

// The departures board: every deadline of the next 7 days, one line each, the nearest first.
export function ClosingSoon() {
  const now = useNow();
  const [all, setAll] = useState(false);
  const rows = useMemo(() => {
    if (!now) return [];
    return opportunities
      .map((o) => ({ o, date: parseDeadline(o.deadline) }))
      .filter((x): x is { o: (typeof opportunities)[number]; date: Date } => x.date !== null && x.date >= now && daysUntil(x.date, now) <= 7)
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((x) => ({ ...x, days: daysUntil(x.date, now) }));
  }, [now]);

  if (rows.length === 0) return null;
  return (
    <section>
      <h2 className="mb-4 text-3xl font-extrabold">{tr("whatsChanged.closingInTheNext7Days")}</h2>
      <ul className="border-t-2 border-slate-900">
        {(all ? rows : rows.slice(0, FIRST)).map(({ o, date, days }) => (
          <li key={o.id} className="border-b border-slate-200">
            <Link href={`/opportunities/${o.id}`} className="grid grid-cols-[4.25rem_minmax(0,1fr)] items-baseline gap-x-4 py-3 hover:bg-slate-100 sm:grid-cols-[5rem_minmax(0,1fr)_9rem_7rem] sm:px-2">
              <span className="text-lg font-bold tabular-nums">{formatDay(date, { day: "numeric", month: "short" })}</span>
              <span className="text-lg leading-snug">{o.title}</span>
              <span className="hidden text-slate-600 first-letter:uppercase sm:block">{typeLabel(o.type)}</span>
              <span className={`col-start-2 text-sm sm:col-start-auto sm:text-right sm:text-base ${days <= 2 ? "font-bold text-[#b93a0e]" : "text-slate-600"}`}>
                {days === 0 ? tr("match.today") : days === 1 ? tr("match.tomorrow") : tr("match.inDays", { days })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {rows.length > FIRST && !all && (
        <button onClick={() => setAll(true)} className="mt-4 font-medium text-teal-700 underline underline-offset-4">
          {tr("closingSoon.showAll", { count: rows.length })}
        </button>
      )}
    </section>
  );
}
