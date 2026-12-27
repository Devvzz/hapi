"use client";

import { ask } from "@/lib/ask";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { STORAGE } from "@/lib/profile";
import { report, type ReportKind } from "@/lib/social";
import { useStored } from "@/lib/storage";
import { useAccount } from "./account-provider";

export type Blocked = { id: string; name: string };
const NOBODY: Blocked[] = [];

export function useBlocked() {
  const [list, setList] = useStored(STORAGE.blocked, NOBODY);
  return {
    list,
    isBlocked: (id: string) => list.some((b) => b.id === id),
    block: (b: Blocked) => setList((l) => [...l.filter((x) => x.id !== b.id), b].slice(-200)),
    unblock: (id: string) => setList((l) => l.filter((x) => x.id !== id)),
  };
}

// "Report" and "Block" under everything another student wrote.
export function SafetyButtons({ kind, targetId, userId, name, text }: { kind: ReportKind; targetId: string; userId: string; name: string; text: string }) {
  const { userId: me } = useAccount();
  const { block } = useBlocked();
  const [note, setNote] = useState<string | null>(null);
  if (!me || me === userId) return null;

  async function send() {
    if (!(await ask({ text: tr("safety.reportQuestion"), yes: tr("safety.report"), no: tr("ask.cancel") }))) return;
    const ok = await report({ reporter: me!, kind, target_id: targetId, target_user: userId, body: text.slice(0, 1500) });
    setNote(ok ? tr("safety.reported") : tr("safety.reportFailed"));
  }

  return (
    <span className="inline-flex flex-wrap gap-3 text-xs text-slate-500">
      {note ? <span role="status">{note}</span> : <button onClick={send} className="hover:text-rose-700">{tr("safety.report")}</button>}
      <button onClick={async () => (await ask({ text: tr("safety.blockQuestion", { name }), yes: tr("safety.block"), no: tr("ask.cancel"), danger: true })) && block({ id: userId, name })} className="hover:text-rose-700">
        {tr("safety.block")}
      </button>
    </span>
  );
}

// Shown on the student's own public page.
export function BlockedList() {
  const { list, unblock } = useBlocked();
  if (list.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-bold">{tr("safety.blockedStudents")}</h2>
      <ul className="space-y-2 text-sm">
        {list.map((b) => (
          <li key={b.id} className="flex items-center gap-3">
            <span className="text-slate-900">{b.name}</span>
            <button onClick={() => unblock(b.id)} className="text-teal-700 underline">
              {tr("safety.unblock")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
