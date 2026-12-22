"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import { useMemo, useState } from "react";
import Link from "next/link";
import { buildEvents, isoDay, KIND_LABEL, KIND_STYLE, toIcs, type CalEvent, type CustomEvent } from "@/lib/calendar";
import { formatDay, formatDate } from "@/lib/dates";
import { EMPTY_MARKS, EMPTY_PLAN, EMPTY_PREMIUM, EMPTY_SAVED, EMPTY_STATUS, STORAGE } from "@/lib/profile";
import { useNow, useStored } from "@/lib/storage";
import { useProfile } from "@/lib/use-profile";

const NO_CUSTOM: CustomEvent[] = [];
const WEEKDAYS = () => [tr("dates.mon"), tr("dates.tue"), tr("dates.wed"), tr("dates.thu"), tr("dates.fri"), tr("dates.sat"), tr("dates.sun")];

function daysBetween(from: string, to: string): number {
  return Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86_400_000);
}

export function CalendarView() {
  const [saved, setSaved] = useStored(STORAGE.saved, EMPTY_SAVED);
  const [marks, setMarks] = useStored(STORAGE.uniMarks, EMPTY_MARKS);
  const [plan] = useStored(STORAGE.plan, EMPTY_PLAN);
  const [custom, setCustom] = useStored(STORAGE.events, NO_CUSTOM);
  const [premium] = useStored(STORAGE.premium, EMPTY_PREMIUM);
  const [profile] = useProfile();
  const [status] = useStored(STORAGE.status, EMPTY_STATUS);
  const now = useNow();
  const [cursor, setCursor] = useState<{ y: number; m: number } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", date: "", note: "" });

  const { events, undated } = useMemo(() => buildEvents(saved, marks, plan, custom, profile, status), [saved, marks, plan, custom, profile, status]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const e of events) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [events]);

  if (!now) return <p className="text-sm text-slate-500">{tr("common.loading")}</p>;
  if (!(premium.status === "ACTIVE" && premium.subscriptionId)) {
    const waiting = events.filter((e) => e.date >= isoDay(now)).length;
    return (
      <div className="relative mx-auto max-w-xl overflow-hidden rounded-2xl border border-violet-400/30 bg-panel p-8 text-center ">
        <div className="relative space-y-4">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-amber-700">{tr("common.premium")}</p>
          <h2 className="text-2xl font-bold">{tr("calendarView.yourCalendarIsPartOfHapi")}</h2>
          <p className="text-slate-600">
            {tr("calendarView.everyDeadlineYouSavedEveryProgramme")}
          </p>
          {waiting > 0 && (
            <p className="text-sm text-violet-200">
              {tr("calendarView.waitingUpcomingExtraAlreadyWaitingFor", { waiting, extra: waiting === 1 ? tr("calendarView.dateIs") : tr("calendarView.datesAre") })}
            </p>
          )}
          {storeApp() ? (
            <p className="text-sm text-slate-600">{tr("storeApp.notSoldHere")}</p>
          ) : (
            <Link href="/premium" className="premium-btn relative inline-flex items-center gap-2 overflow-hidden rounded-full px-6 py-2.5 text-sm font-semibold text-white">
              <span className="relative">{tr("common.getPremium299Month")}</span>
            </Link>
          )}
          <p className="text-xs text-slate-500">{tr("calendarView.youCanKeepAddingThingsWith")}</p>
        </div>
      </div>
    );
  }
  const today = isoDay(now);
  const view = cursor ?? { y: now.getFullYear(), m: now.getMonth() };
  const first = new Date(view.y, view.m, 1);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => isoDay(new Date(view.y, view.m, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const move = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
  };
  const upcoming = events.filter((e) => e.date >= today).slice(0, 40);
  const shown = picked ? byDay.get(picked) ?? [] : null;

  function remove(e: CalEvent) {
    if (e.source === "opportunity" && e.refId) setSaved(saved.filter((id) => id !== e.refId));
    if (e.source === "university" && e.refId) {
      const next = { ...marks };
      delete next[e.refId];
      setMarks(next);
    }
    if (e.source === "custom") setCustom(custom.filter((c) => c.id !== e.id));
  }

  function addCustom() {
    if (!form.title.trim() || !form.date) return;
    setCustom([...custom, { id: `custom-${Date.now()}`, title: form.title.trim(), date: form.date, note: form.note.trim() }]);
    setForm({ title: "", date: "", note: "" });
  }

  function exportIcs() {
    const blob = new Blob([toIcs(events, new Date(), window.location.origin)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hapi-calendar.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => move(-1)} className="rounded-lg border border-slate-300 bg-panel px-3 py-1.5 text-sm">
          ‹
        </button>
        <h2 className="w-44 text-center font-semibold first-letter:uppercase">{formatDay(first, { month: "long", year: "numeric" })}</h2>
        <button onClick={() => move(1)} className="rounded-lg border border-slate-300 bg-panel px-3 py-1.5 text-sm">
          ›
        </button>
        <button onClick={() => { setCursor(null); setPicked(today); }} className="rounded-lg border border-slate-300 bg-panel px-3 py-1.5 text-sm">
          {tr("common.today2")}
        </button>
        <button onClick={exportIcs} disabled={events.length === 0} className="ml-auto rounded bg-teal-700 px-3 py-1.5 text-sm text-white disabled:opacity-50">
          {tr("calendarView.exportToGoogleAppleOutlookIcs")}
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-panel">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-medium text-slate-500">
          {WEEKDAYS().map((d) => (
            <div key={d} className="py-1.5">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const list = d ? byDay.get(d) ?? [] : [];
            if (!d) return <div key={i} className="min-h-20 border-b border-r border-slate-100 bg-slate-50" aria-hidden="true" />;
            return (
              <button
                key={i}
                aria-label={`${formatDate(d)}${list.length ? `, ${list.length} ${list.length === 1 ? tr("calendarView.event") : tr("calendarView.events")}` : ""}`}
                aria-pressed={d === picked}
                onClick={() => d && setPicked(d === picked ? null : d)}
                className={`min-h-20 border-b border-r border-slate-100 p-1 text-left align-top ${d === picked ? "bg-teal-50" : ""} ${!d ? "bg-slate-50" : "hover:bg-slate-50"}`}
              >
                {d && (
                  <>
                    <span className={`inline-block rounded-full px-1.5 text-xs ${d === today ? "bg-teal-700 text-white" : "text-slate-500"}`}>{Number(d.slice(8))}</span>
                    <div className="mt-0.5 space-y-0.5">
                      {list.slice(0, 3).map((e) => (
                        <div key={e.id} className={`truncate rounded px-1 text-[10px] leading-4 ${KIND_STYLE[e.kind]}`} title={`${KIND_LABEL[e.kind]}: ${e.title}`}>
                          {e.title}
                        </div>
                      ))}
                      {list.length > 3 && <div className="text-[10px] text-slate-500">{tr("calendarView.countMore", { count: list.length - 3 })}</div>}
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {(Object.keys(KIND_LABEL) as (keyof typeof KIND_LABEL)[]).map((k) => (
          <span key={k} className={`rounded px-2 py-0.5 ${KIND_STYLE[k]}`}>
            {KIND_LABEL[k]}
          </span>
        ))}
      </div>

      {shown && (
        <section className="space-y-2">
          <h3 className="font-semibold">{formatDate(picked)}</h3>
          {shown.length === 0 ? <p className="text-sm text-slate-500">{tr("calendarView.nothingOnThisDay")}</p> : <ul className="space-y-2">{shown.map((e) => <EventRow key={e.id} e={e} today={today} onRemove={remove} />)}</ul>}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="space-y-2">
          <h3 className="font-semibold">{tr("common.comingUp")}</h3>
          {events.length === 0 ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {trx("calendarView.yourCalendarIsEmptyClickAdd", { b: (c) => <span className="font-medium">{c}</span>, link: (c) => <Link href="/opportunities" className="underline">{c}</Link>, b2: (c) => <span className="font-medium">{c}</span>, link2: (c) => <Link href="/universities" className="underline">{c}</Link> })}
            </p>
          ) : upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">{tr("calendarView.nothingComingUp")}</p>
          ) : (
            <ul className="space-y-2">{upcoming.map((e) => <EventRow key={e.id} e={e} today={today} onRemove={remove} />)}</ul>
          )}
        </section>

        <aside className="space-y-4">
          <section className="space-y-2 rounded-xl border border-slate-200 bg-panel p-4 text-sm">
            <h3 className="font-semibold">{tr("calendarView.addYourOwn")}</h3>
            <input className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" placeholder={tr("calendarView.eGIeltsExamSchoolExams")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input type="date" aria-label={tr("common.date")} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <input className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" placeholder={tr("calendarView.noteOptional")} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <button onClick={addCustom} disabled={!form.title.trim() || !form.date} className="rounded bg-violet-600 px-3 py-1 text-white disabled:opacity-50">
              {tr("calendarView.add")}
            </button>
          </section>

          {undated.length > 0 && (
            <section className="space-y-2 rounded-xl border border-slate-200 bg-panel p-4 text-sm">
              <h3 className="font-semibold">{tr("calendarView.noDateYet")}</h3>
              <p className="text-xs text-slate-500">{tr("calendarView.onYourListButTheDate")}</p>
              <ul className="space-y-1">
                {undated.map((u) => (
                  <li key={u.id}>
                    {u.link ? (
                      <a href={u.link} target="_blank" rel="noopener noreferrer" className="text-teal-700 hover:underline">
                        {u.title}
                      </a>
                    ) : (
                      u.title
                    )}
                    <span className="block text-xs text-slate-500">{u.why}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function EventRow({ e, today, onRemove }: { e: CalEvent; today: string; onRemove: (e: CalEvent) => void }) {
  const left = daysBetween(today, e.date);
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-panel p-2 text-sm">
      <span className="w-24 shrink-0 text-xs text-slate-500">{formatDate(e.date)}</span>
      <span className={`rounded px-1.5 py-0.5 text-xs ${KIND_STYLE[e.kind]}`}>{KIND_LABEL[e.kind]}</span>
      <span className="min-w-0 flex-1">
        {e.link?.startsWith("/") ? (
          <Link href={e.link} className="hover:underline">
            {e.title}
          </Link>
        ) : e.link ? (
          <a href={e.link} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {e.title}
          </a>
        ) : (
          e.title
        )}
        {e.note && <span className="block text-xs text-slate-500">{e.note}</span>}
      </span>
      <span className={`text-xs ${left <= 7 && left >= 0 ? "font-semibold text-rose-700" : "text-slate-500"}`}>{left === 0 ? tr("common.today") : left === 1 ? tr("calendarView.tomorrow") : left > 0 ? tr("calendarView.inLeftDays", { left }) : left === -1 ? tr("calendarView.yesterday") : tr("calendarView.valueDaysAgo", { value: -left })}</span>
      {e.source !== "plan" && e.kind !== "step" && (
        <button onClick={() => onRemove(e)} className="text-xs text-slate-500 hover:text-rose-700" title={tr("calendarView.removeFromCalendar")} aria-label={tr("calendarView.removeFromCalendar")}>
          ✕
        </button>
      )}
    </li>
  );
}
