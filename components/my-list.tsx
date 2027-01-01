"use client";

import { countryLabel, tr, typeLabel, titleLabel } from "@/lib/i18n";
import { trx } from "./rich-text";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { opportunities, programs } from "@/lib/data";
import { isoDay } from "@/lib/calendar";
import { daysUntil, formatDate, parseDeadline } from "@/lib/dates";
import { checkProgram } from "@/lib/eligibility";
import { isAlwaysOpen } from "@/lib/labels";
import { formatPrice } from "@/lib/price";
import { EMPTY_MARKS, EMPTY_SAVED, EMPTY_STATUS, STORAGE, type AppStatus } from "@/lib/profile";
import { useNow, useStored } from "@/lib/storage";
import { useProfile } from "@/lib/use-profile";
import type { Program } from "@/lib/types";
import { StatusPill } from "./status-pill";

const STEPS: { value: AppStatus; label: string; style: string }[] = [
  { value: "todo", get label() { return tr("myList.toApply"); }, style: "border-slate-300 bg-white text-slate-800" },
  { value: "applied", get label() { return tr("myList.applied"); }, style: "border-sky-300 bg-sky-50 text-sky-900" },
  { value: "accepted", get label() { return tr("myList.accepted"); }, style: "border-emerald-300 bg-emerald-50 text-emerald-900" },
  { value: "no", get label() { return tr("myList.notThisTime"); }, style: "border-slate-200 bg-slate-100 text-slate-600" },
];

type Item = { id: string; kind: string; title: string; href: string; deadline: string | null; anyTime?: boolean; program: boolean };

// Everything the student saved, opportunities and programmes together, and how far each application is.
export function MyList() {
  const [saved, setSaved] = useStored(STORAGE.saved, EMPTY_SAVED);
  const [marks, setMarks] = useStored(STORAGE.uniMarks, EMPTY_MARKS);
  const [status, setStatus] = useStored(STORAGE.status, EMPTY_STATUS);
  const [comparing, setComparing] = useState(false);
  const now = useNow();

  const mine = useMemo(() => programs.filter((p) => marks[p.id] === "apply"), [marks]);
  const items = useMemo(() => {
    const list: Item[] = [
      ...opportunities.filter((o) => saved.includes(o.id)).map((o) => ({ id: o.id, kind: `${typeLabel(o.type)} · ${o.provider}`, title: titleLabel(o.title), href: `/opportunities/${o.id}`, deadline: o.deadline, anyTime: isAlwaysOpen(o), program: false })),
      ...mine.map((p) => ({ id: p.id, kind: `${p.university} · ${p.city ?? countryLabel(p.country)}`, title: p.program ?? p.university, href: p.sources[0] ?? "/universities", deadline: p.applyBy ?? null, program: true })),
    ];
    const step = (i: Item) => STEPS.findIndex((s) => s.value === (status[i.id] ?? "todo"));
    const at = (i: Item) => parseDeadline(i.deadline)?.getTime() ?? Infinity;
    // Still to do first, the closest open deadline on top, passed ones after the open ones.
    const past = (i: Item) => (now && at(i) < now.getTime() ? 1 : 0);
    return list.sort((a, b) => step(a) - step(b) || past(a) - past(b) || (at(a) === at(b) ? a.title.localeCompare(b.title) : at(a) - at(b)));
  }, [saved, mine, status, now]);

  if (!now) return null;

  function remove(i: Item) {
    if (i.program) setMarks((m) => Object.fromEntries(Object.entries(m).filter(([id]) => id !== i.id)));
    else setSaved((s) => s.filter((id) => id !== i.id));
    setStatus((s) => Object.fromEntries(Object.entries(s).filter(([id]) => id !== i.id)));
  }

  function left(i: Item): { text: string; tone: string } {
    if ((status[i.id] ?? "todo") !== "todo") return { text: "", tone: "" };
    const d = parseDeadline(i.deadline);
    if (i.anyTime) return { text: tr("common.joinAnyTime"), tone: "text-slate-500" };
    if (!d) return { text: tr("myList.noDateYet"), tone: "text-slate-500" };
    if (d < now!) return { text: tr("myList.passedDate", { date: formatDate(i.deadline) }), tone: "text-rose-700" };
    const n = daysUntil(d, now!);
    const when = n === 0 ? tr("common.today2") : n === 1 ? tr("common.tomorrow") : tr("reminders.inNDays", { n });
    return { text: `${when} · ${formatDate(i.deadline)}`, tone: n <= 7 ? "font-medium text-rose-700" : "text-slate-600" };
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-panel p-5" aria-label={tr("myList.myList")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">{tr("myList.myList")}</h2>
          <p className="text-sm text-slate-600">{tr("myList.everythingYouSaved")}</p>
        </div>
        {mine.length > 1 && (
          <button onClick={() => setComparing(!comparing)} aria-expanded={comparing} className="rounded-xl border border-teal-700 px-3 py-1.5 text-sm font-medium text-teal-800">
            {comparing ? tr("myList.closeComparison") : tr("myList.compareProgrammes")}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-600">
          {trx("myList.empty", { link: (c) => <Link href="/opportunities" className="text-teal-700 underline">{c}</Link>, link2: (c) => <Link href="/universities" className="text-teal-700 underline">{c}</Link> })}
        </p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {items.map((i) => {
            const at = status[i.id] ?? "todo";
            const l = left(i);
            return (
              <li key={i.id} data-id={i.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 py-3 ${at === "no" ? "opacity-70" : ""}`}>
                <div className="min-w-0 flex-[1_1_16rem]">
                  <p className="text-xs text-slate-500">{i.kind}</p>
                  {i.href.startsWith("/") ? (
                    <Link href={i.href} className="font-medium text-slate-900 hover:text-teal-800">{i.title}</Link>
                  ) : (
                    <a href={i.href} target="_blank" rel="noopener noreferrer" className="font-medium text-slate-900 hover:text-teal-800">{i.title}</a>
                  )}
                  {l.text && <p className={`text-xs ${l.tone}`}>{l.text}</p>}
                </div>
                <select
                  aria-label={tr("myList.statusOfTitle", { title: i.title })}
                  value={at}
                  onChange={(e) => setStatus((s) => ({ ...s, [i.id]: e.target.value as AppStatus }))}
                  className={`rounded-full border px-3 py-1 text-sm ${STEPS.find((s) => s.value === at)!.style}`}
                >
                  {STEPS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <button onClick={() => remove(i)} aria-label={tr("myList.removeTitle", { title: i.title })} className="text-sm text-slate-500 hover:text-rose-700">✕</button>
              </li>
            );
          })}
        </ul>
      )}

      {comparing && mine.length > 1 && <Compare list={mine} today={isoDay(now)} />}
    </section>
  );
}

// The programmes on the list next to each other, with the price this student would pay.
function Compare({ list, today }: { list: Program[]; today: string }) {
  const [profile] = useProfile();
  const checked = list.map((p) => ({ p, e: checkProgram(p, profile, today) }));
  const none = tr("common.checkYourself");
  const rows: [string, (x: (typeof checked)[number]) => ReactNode][] = [
    [tr("myList.canYouApply"), ({ e }) => <StatusPill status={e.status} />],
    [tr("myList.feeAYear"), ({ e }) => <span className="font-semibold text-slate-900">{e.price.confirmed ? "" : "≈ "}{formatPrice(e.price)}</span>],
    [tr("myList.where"), ({ p }) => [p.city, countryLabel(p.country)].filter(Boolean).join(", ")],
    [tr("common.applyBy"), ({ p }) => (p.applyBy ? formatDate(p.applyBy) : none)],
    [tr("universitiesList.entryTest"), ({ p }) => (p.entryTest === "yes" ? tr("common.yes") : p.entryTest === "no" ? tr("universitiesList.no") : none)],
    [tr("universitiesList.applicationFee"), ({ p }) => p.applicationFeeShort ?? none],
    [tr("myList.language"), ({ p }) => p.language ?? none],
    [tr("myList.years"), ({ p }) => p.years ?? none],
    [tr("common.scholarships"), ({ p }) => p.scholarships ?? none],
  ];
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label={tr("myList.compareProgrammes")}>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="bg-slate-50">
            <td className="sticky left-0 bg-slate-50 p-3" />
            {checked.map(({ p }) => (
              <th key={p.id} scope="col" className="min-w-48 p-3 align-top font-semibold text-slate-900">
                {p.program ?? p.university}
                <span className="block text-xs font-normal text-slate-600">{p.university}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cell]) => (
            <tr key={label} className="border-t border-slate-200">
              <th scope="row" className="sticky left-0 bg-white p-3 align-top text-xs font-medium text-slate-500">{label}</th>
              {checked.map((x) => (
                <td key={x.p.id} className="p-3 align-top text-slate-700">{cell(x)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
