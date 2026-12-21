"use client";

import { tr } from "@/lib/i18n";
import type { Eligibility } from "@/lib/eligibility";

// Whether a programme is open to the student, as a small label.
export const STATUS: Record<Eligibility["status"], { label: string; pill: string; bar: string }> = {
  ok: { get label() { return tr("universitiesList.openToYou"); }, pill: "border-emerald-400/40 bg-emerald-500/10 text-emerald-300", bar: "before:bg-emerald-400" },
  warn: { get label() { return tr("universitiesList.checkTheRules"); }, pill: "border-amber-400/40 bg-amber-500/10 text-amber-700", bar: "before:bg-amber-400" },
  no: { get label() { return tr("common.notOpenToYou"); }, pill: "border-rose-400/40 bg-rose-500/10 text-rose-700", bar: "before:bg-rose-400/70" },
};

export function StatusPill({ status }: { status: Eligibility["status"] }) {
  const s = STATUS[status];
  return <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ${s.pill}`}>{s.label}</span>;
}
