"use client";

import { tr } from "@/lib/i18n";
import type { Eligibility } from "@/lib/eligibility";

// Whether a programme is open to the student: a coloured dot and plain words.
export const STATUS: Record<Eligibility["status"], { label: string; text: string; dot: string }> = {
  ok: { get label() { return tr("universitiesList.openToYou"); }, text: "text-emerald-800", dot: "bg-emerald-600" },
  warn: { get label() { return tr("universitiesList.checkTheRules"); }, text: "text-amber-800", dot: "bg-amber-500" },
  no: { get label() { return tr("common.notOpenToYou"); }, text: "text-rose-800", dot: "bg-rose-600" },
};

export function StatusPill({ status }: { status: Eligibility["status"] }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-sm ${s.text}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.label}
    </span>
  );
}
