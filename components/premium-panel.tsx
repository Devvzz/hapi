"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DEMO_SUBSCRIPTION } from "@/lib/demo";
import { EMPTY_LOG, EMPTY_PREMIUM, STORAGE, addLog } from "@/lib/profile";
import { useStored } from "@/lib/storage";

const FEATURES: { title: string; text: string; href?: string }[] = [
  { get title() { return tr("common.askHapi"); }, get text() { return tr("premiumPanel.aChatAssistantThatKnowsYour"); } },
  { get title() { return tr("premiumPanel.weeklyAiCoach"); }, get text() { return tr("premiumPanel.yourNextStepsEachWeekBuilt"); } },
  { get title() { return tr("premiumPanel.cvBuilder"); }, get text() { return tr("premiumPanel.theEuropassStructureWithAiThat"); }, href: "/cv" },
  { get title() { return tr("premiumPanel.deadlineCalendar"); }, get text() { return tr("premiumPanel.everyDeadlineProgrammeAndPaymentSent"); }, href: "/calendar" },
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
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#d8dee8] bg-white shadow-[0_2px_0_#d8dee8]">
          <div className="flex items-center justify-between bg-[#0e1b2e] px-5 py-3 text-white">
            <span className="font-bold">{tr("premiumPanel.hapiPremium")}</span>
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
        <div>
          <dl className="border-t-2 border-slate-900">
            {FEATURES.map((f) => (
              <div key={f.title} className="grid gap-x-6 gap-y-1 border-b border-slate-200 py-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="font-bold">{f.title}</dt>
                <dd className="text-slate-700">
                  {f.text}
                  {f.href && (
                    <Link href={f.href} className="ml-2 font-medium text-teal-700 underline underline-offset-4">
                      {tr("premiumPanel.openIt")}
                    </Link>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-slate-600">{tr("premiumPanel.everyAnswerAndStepLinksTo")}</p>
        </div>
      </section>

      {children}
    </div>
  );
}
