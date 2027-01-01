"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import { trx } from "./rich-text";

// The plan for later: the AI parts belong to Premium. Until there is a real payment nothing is locked and nothing is sold.
const never = () => () => {};
// The app stores do not allow a price for something that is not sold through them, so the phone apps show none.
function useInStoreApp(): boolean {
  return useSyncExternalStore(never, () => !!storeApp(), () => false);
}

const PARTS: { title: string; text: string; href?: string }[] = [
  { get title() { return tr("premium.coach"); }, get text() { return tr("premium.coachText"); }, href: "/coach" },
  { get title() { return tr("premium.chat"); }, get text() { return tr("premium.chatText"); } },
  { get title() { return tr("premium.cv"); }, get text() { return tr("premium.cvText"); }, href: "/cv" },
];

export function PremiumInfo() {
  const inStore = useInStoreApp();
  return (
    <div className="space-y-10">
      {!inStore && (
        <section>
          <p className="text-3xl font-extrabold text-slate-900">{tr("premium.freeNow")}</p>
          <p className="mt-2 max-w-2xl text-lg text-slate-700">{tr("premium.priceLater")}</p>
        </section>
      )}
      <section>
        <h2 className="mb-4 text-3xl font-extrabold">{tr("premium.inside")}</h2>
        <ul className="grid gap-x-10 md:grid-cols-3">
          {PARTS.map((p) => (
            <li key={p.title} className="border-t-2 border-slate-900 py-5">
              <h3 className="text-2xl font-bold">{p.href ? <Link href={p.href} className="hover:text-teal-700 hover:underline">{p.title}</Link> : p.title}</h3>
              <p className="mt-1 text-slate-700">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-3xl font-extrabold">{tr("premium.staysFree")}</h2>
        <p className="mt-2 max-w-2xl text-lg text-slate-700">{tr("premium.staysFreeText")}</p>
      </section>
    </div>
  );
}

// One line on the pages that belong to Premium.
export function PremiumNote() {
  if (useInStoreApp()) return null;
  return (
    <p className="text-sm text-slate-600">
      {trx("premium.note", { link: (c) => <Link href="/premium" className="font-medium text-teal-700 underline underline-offset-4">{c}</Link> })}
    </p>
  );
}
