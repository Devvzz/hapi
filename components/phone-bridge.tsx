"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { buildEvents, isoDay, KIND_LABEL, type CustomEvent } from "@/lib/calendar";
import { getLang, tr } from "@/lib/i18n";
import { storeApp, tellPhone } from "@/lib/in-app";
import { EMPTY_MARKS, EMPTY_PLAN, EMPTY_SAVED, EMPTY_STATUS, STORAGE } from "@/lib/profile";
import { useNow, useStored } from "@/lib/storage";
import { useProfile } from "@/lib/use-profile";

const NO_CUSTOM: CustomEvent[] = [];
const DAYS_BEFORE = [7, 1];
const MOST = 60; // an iPhone keeps at most 64 planned notifications per app

// Hands the iPhone app its language and the next reminders, so they arrive even when Hapi is closed. Renders nothing.
export function PhoneBridge() {
  const router = useRouter();
  const [saved] = useStored(STORAGE.saved, EMPTY_SAVED);
  const [marks] = useStored(STORAGE.uniMarks, EMPTY_MARKS);
  const [plan] = useStored(STORAGE.plan, EMPTY_PLAN);
  const [custom] = useStored(STORAGE.events, NO_CUSTOM);
  const [status] = useStored(STORAGE.status, EMPTY_STATUS);
  const [profile] = useProfile();
  const now = useNow();
  const today = now ? isoDay(now) : null;
  const ios = storeApp() === "ios";

  useEffect(() => {
    if (!ios) return;
    tellPhone({ type: "lang", lang: getLang() });
    // The tab bar of the app changes pages without loading the site again.
    const w = window as unknown as { hapiGo?: (path: string) => void };
    w.hapiGo = (path) => router.push(path);
    return () => {
      delete w.hapiGo;
    };
  }, [ios, router]);

  useEffect(() => {
    if (!ios || !today) return;
    const items = buildEvents(saved, marks, plan, custom, profile, status)
      .events.filter((e) => e.kind !== "event" && e.kind !== "results" && e.date > today)
      .flatMap((e) =>
        DAYS_BEFORE.map((n) => {
          const d = new Date(`${e.date}T12:00:00`);
          d.setDate(d.getDate() - n);
          return { id: `${e.id}-${n}`, title: `${n === 1 ? tr("common.tomorrow") : tr("reminders.inNDays", { n })}: ${KIND_LABEL[e.kind]}`, body: e.title, date: isoDay(d) };
        }),
      )
      .filter((r) => r.date > today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, MOST);
    tellPhone({ type: "reminders", items });
  }, [ios, today, saved, marks, plan, custom, profile, status]);

  return null;
}
