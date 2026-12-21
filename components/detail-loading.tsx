"use client";

import { tr } from "@/lib/i18n";

// A quiet placeholder while the opportunity is looked up, so clicking into one feels instant.
export function DetailLoading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label={tr("detailLoading.loadingOpportunity")}>
      <div className="h-4 w-32 rounded bg-slate-200" />
      <div className="h-10 w-2/3 rounded bg-slate-200" />
      <div className="h-40 rounded-2xl bg-slate-200" />
    </div>
  );
}
