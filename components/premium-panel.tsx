"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DEMO_SUBSCRIPTION } from "@/lib/demo";
import { EMPTY_LOG, EMPTY_PREMIUM, STORAGE, addLog } from "@/lib/profile";
import { useStored } from "@/lib/storage";

const FEATURES: { title: string; text: string; icon: string; href?: string }[] = [
  { get title() { return tr("common.askHapi"); }, get text() { return tr("premiumPanel.aChatAssistantThatKnowsYour"); }, icon: "M4 5h16v11H9l-5 4z M8 10h8 M8 13h5" },
  { get title() { return tr("premiumPanel.weeklyAiCoach"); }, get text() { return tr("premiumPanel.yourNextStepsEachWeekBuilt"); }, icon: "M12 3v3 M12 18v3 M3 12h3 M18 12h3 M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z" },
  { get title() { return tr("premiumPanel.cvBuilder"); }, get text() { return tr("premiumPanel.theEuropassStructureWithAiThat"); }, icon: "M7 3h7l5 5v13H7z M14 3v5h5 M10 13h6 M10 17h6", href: "/cv" },
  { get title() { return tr("premiumPanel.deadlineCalendar"); }, get text() { return tr("premiumPanel.everyDeadlineProgrammeAndPaymentSent"); }, icon: "M4 6h16v14H4z M8 3v5 M16 3v5 M4 11h16", href: "/calendar" },
];

const STATUS_TEXT: Record<string, string> = {
  get ACTIVE() { return tr("premiumPanel.premiumIsActive"); },
  get APPROVAL_PENDING() { return tr("premiumPanel.waitingForYourApprovalOnPaypal"); },
  get APPROVED() { return tr("premiumPanel.approvedPaypalIsActivatingIt"); },
  get SUSPENDED() { return tr("premiumPanel.pausedOnPaypal"); },
  get CANCELLED() { return tr("premiumPanel.cancelled"); },
  get EXPIRED() { return tr("premiumPanel.expired"); },
};

async function fetchStatus(id: string): Promise<string> {
  const res = await fetch("/api/premium/status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) throw new Error("status failed");
  return ((await res.json()) as { status: string }).status;
}

export function PremiumPanel({ children }: { children?: React.ReactNode }) {
  const [premium, setPremium] = useStored(STORAGE.premium, EMPTY_PREMIUM);
  const [, setLog] = useStored(STORAGE.log, EMPTY_LOG);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const params = useSearchParams();
  const router = useRouter();

  const saveStatus = useCallback(
    async (id: string) => {
      const status = await fetchStatus(id);
      setPremium({ subscriptionId: id, status });
    },
    [setPremium],
  );

  async function refresh(id: string) {
    setState("loading");
    try {
      await saveStatus(id);
      setState("idle");
    } catch {
      setState("error");
    }
  }

  // PayPal sends the student back with ?subscription_id=I-...; save it and check the status once.
  const returnedId = params.get("subscription_id");
  useEffect(() => {
    if (!returnedId) return;
    setLog((log) => addLog(log, tr("premiumPanel.premiumApprovedOnPaypal"), returnedId));
    router.replace("/premium");
    saveStatus(returnedId).catch(() => setState("error"));
  }, [returnedId, saveStatus, router, setLog]);

  async function subscribe() {
    setState("loading");
    try {
      const res = await fetch("/api/premium/subscribe", { method: "POST" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { subscriptionId: string; approveUrl: string };
      setPremium({ subscriptionId: data.subscriptionId, status: "APPROVAL_PENDING" });
      setLog((log) => addLog(log, tr("premiumPanel.premiumSubscriptionStarted"), data.subscriptionId));
      window.location.assign(data.approveUrl);
    } catch {
      setState("error");
    }
  }

  const active = premium.status === "ACTIVE";
  const cancelled = params.get("cancelled") === "1";

  return (
    <div className="space-y-6">
      {storeApp() && !active && <p className="text-slate-600">{tr("storeApp.notSoldHere")}</p>}
      <section className={storeApp() ? "" : "grid gap-5 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"}>
        {!storeApp() && (
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#e4e0d7] bg-white shadow-[0_18px_40px_-20px_rgba(14,27,46,0.35)]">
          <div className="flex items-center justify-between bg-[#0e1b2e] px-5 py-3 text-white">
            <span className="text-xs font-bold uppercase tracking-[0.2em]">{tr("premiumPanel.hapiPremium")}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#ffd56b" aria-hidden="true">
              <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
            </svg>
          </div>
          <div className="flex flex-1 flex-col gap-4 p-5">
            <p>
              <span className="font-display text-5xl font-extrabold text-[#0e1b2e]">€2.99</span>
              <span className="ml-1 text-sm text-slate-600">{tr("premiumPanel.aMonth")}</span>
            </p>
            <p className="text-sm text-slate-600">{tr("premiumPanel.paidWithPaypalCancelAnyTime")}</p>
            <div className="mt-auto space-y-3">
        {cancelled && !active && <p className="text-sm text-amber-700">{tr("premiumPanel.youCancelledOnPaypalNothingWas")}</p>}

              {premium.subscriptionId === DEMO_SUBSCRIPTION ? (
                <p className="text-sm text-amber-700">{tr("premiumPanel.demoModePremiumIsUnlockedWithout")}</p>
              ) : premium.subscriptionId ? (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className={`rounded px-2 py-0.5 ${active ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                    {STATUS_TEXT[premium.status ?? ""] ?? premium.status ?? tr("premiumPanel.statusUnknown")}
                  </span>
                  <span className="font-mono text-xs text-slate-500">{premium.subscriptionId}</span>
                  <button onClick={() => refresh(premium.subscriptionId!)} disabled={state === "loading"} className="text-teal-700 underline disabled:opacity-50">
                    {tr("premiumPanel.checkStatus")}
                  </button>
                  {!active && (
                    <button onClick={subscribe} disabled={state === "loading"} className="text-teal-700 underline disabled:opacity-50">
                      {tr("premiumPanel.startAgain")}
                    </button>
                  )}
                </div>
              ) : (
                <button onClick={subscribe} disabled={state === "loading"} className="w-full rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                  {state === "loading" ? tr("premiumPanel.openingPaypal") : tr("premiumPanel.subscribeWithPaypal")}
                </button>
              )}
              {state === "error" && <p className="text-sm text-rose-700">{tr("premiumPanel.paypalIsUnavailableRightNowTry")}</p>}
            </div>
          </div>
        </div>
        )}
        <ul className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex gap-3 rounded-2xl border border-[#e4e0d7] bg-white p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3ff] text-[#1f5eff]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={f.icon} />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{f.title}</p>
                <p className="text-sm text-slate-600">{f.text}</p>
                {f.href && (
                  <Link href={f.href} className="mt-1 inline-block text-sm font-medium text-teal-700 underline">
                    {tr("premiumPanel.openIt")}
                  </Link>
                )}
              </div>
            </li>
          ))}
          <li className="rounded-2xl border border-dashed border-[#cfcac0] p-4 text-sm text-slate-600 sm:col-span-2">
            {tr("premiumPanel.everyAnswerAndStepLinksTo")}
          </li>
        </ul>
      </section>

      {children}
    </div>
  );
}
