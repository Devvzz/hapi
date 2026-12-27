"use client";

import { aiAllowed } from "@/lib/ai-consent";
import { getLang, tr } from "@/lib/i18n";
import { useState } from "react";
import { track } from "@/lib/track";
import { EMPTY_LOG, EMPTY_PLAN, STORAGE, addLog } from "@/lib/profile";
import { useStored } from "@/lib/storage";
import type { PlanRow } from "@/lib/types";

type Draft = { sponsorName: string; sponsorEmail: string; rowIds: string[]; message: string };
type Sent = { id: string; sponsorName: string; items: string; total: string; url: string };

// A WhatsApp link with a ready message; the student chooses who to send it to.
function whatsappLink(s: Sent): string {
  const text = tr("sponsorPanel.hiSponsornameCouldYouHelpMe", { sponsorName: s.sponsorName, items: s.items, total: s.total, url: s.url });
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function WhatsAppButton({ sent }: { sent: Sent }) {
  return (
    <a href={whatsappLink(sent)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-[#06281a] transition hover:brightness-110">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z" />
      </svg>
      {tr("sponsorPanel.shareOnWhatsapp")}
    </a>
  );
}

const PAID = new Set(["PAID", "MARKED_AS_PAID"]);
const OVER = new Set(["CANCELLED", "REFUNDED", "MARKED_AS_REFUNDED"]); // nobody will pay these any more

function toPlanStatus(paypalStatus: string): PlanRow["status"] {
  if (PAID.has(paypalStatus)) return "paid";
  return "invoiced";
}

export function SponsorPanel() {
  const [plan, setPlan] = useStored(STORAGE.plan, EMPTY_PLAN);
  const [, setLog] = useStored(STORAGE.log, EMPTY_LOG);
  const [command, setCommand] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<"draft" | "send" | "refresh" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);

  const unpaid = plan.filter((r) => r.status === "unpaid");
  // Invoices sent but not paid yet, so the student can remind the sponsor on WhatsApp.
  const waiting: Sent[] = [...new Set(plan.filter((r) => r.status === "invoiced" && r.invoiceId).map((r) => r.invoiceId!))].map((id) => {
    const rows = plan.filter((r) => r.invoiceId === id);
    const sum = rows.reduce((t, r) => t + r.amount, 0);
    return { id, sponsorName: rows[0].sponsor || tr("common.sponsor"), items: rows.map((r) => r.item).join(", "), total: `${sum.toLocaleString("en-GB")} ${rows[0].currency}`, url: `https://www.sandbox.paypal.com/invoice/p/#${id}` };
  });
  // Rows the student marked as paid stay paid, so only open invoices are asked about (at most 50 at once).
  const invoiceIds = waiting.map((w) => w.id).slice(0, 50);

  async function makeDraft() {
    if (!(await aiAllowed())) return;
    setBusy("draft");
    setError(null);
    try {
      const res = await fetch("/api/sponsor/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang: getLang(), command, rows: unpaid.slice(0, 100).map(({ id, item, amount, currency, status }) => ({ id, item, amount, currency, status })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setDraft({ sponsorName: data.sponsorName, sponsorEmail: data.sponsorEmail ?? "", rowIds: data.rowIds, message: data.message });
      setLog((l) => addLog(l, tr("sponsorPanel.draftedInvoice"), tr("sponsorPanel.forSponsorname", { sponsorName: data.sponsorName })));
    } catch {
      setError(tr("sponsorPanel.couldNotDraft"));
    } finally {
      setBusy(null);
    }
  }

  async function approve() {
    if (!draft) return;
    const rows = plan.filter((r) => draft.rowIds.includes(r.id));
    setBusy("send");
    setError(null);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approved: true,
          sponsorName: draft.sponsorName,
          sponsorEmail: draft.sponsorEmail,
          note: draft.message,
          lines: rows.map((r) => ({ name: r.item, amount: r.amount, currency: r.currency })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(tr(data.error === "currency" ? "sponsorPanel.currencyNotPossible" : "sponsorPanel.paypalError", { currency }));
        return;
      }
      const sum = rows.reduce((s, r) => s + r.amount, 0);
      track("invoice", rows[0]?.currency ?? null);
      setSent({ id: data.invoiceId, sponsorName: draft.sponsorName, items: rows.map((r) => r.item).join(", "), total: `${sum.toLocaleString("en-GB")} ${rows[0]?.currency ?? "EUR"}`, url: data.payerUrl });
      setPlan((all) => all.map((r) => (draft.rowIds.includes(r.id) ? { ...r, sponsor: draft.sponsorName, status: toPlanStatus(data.status), invoiceId: data.invoiceId } : r)));
      setLog((l) => addLog(l, tr("sponsorPanel.sentPaypalInvoice"), `${data.invoiceId} to ${draft.sponsorName} (${draft.sponsorEmail}), status ${data.status}`));
      setDraft(null);
      setCommand("");
    } catch {
      setError(tr("sponsorPanel.paypalError"));
    } finally {
      setBusy(null);
    }
  }

  async function refresh() {
    setBusy("refresh");
    setError(null);
    try {
      const res = await fetch("/api/invoices/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: invoiceIds }),
      });
      const data = (await res.json()) as { results: { id: string; status: string }[] };
      if (!res.ok) throw new Error();
      setPlan((all) =>
        all.map((r) => {
          const found = data.results.find((x) => x.id === r.invoiceId);
          if (!found || found.status === "UNKNOWN" || r.status === "paid") return r;
          return OVER.has(found.status) ? { ...r, status: "unpaid", invoiceId: null } : { ...r, status: toPlanStatus(found.status) };
        }),
      );
      setLog((l) => addLog(l, tr("sponsorPanel.refreshedPayments"), data.results.map((x) => `${x.id}: ${x.status}`).join(", ")));
    } catch {
      setError(tr("sponsorPanel.couldNotRefreshFromPaypal"));
    } finally {
      setBusy(null);
    }
  }

  const selected = draft ? plan.filter((r) => draft.rowIds.includes(r.id)) : [];
  const currency = selected[0]?.currency ?? "EUR";
  const total = selected.reduce((s, r) => s + r.amount, 0);
  const validEmail = draft ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.sponsorEmail) : false;

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-panel p-4">
      <h2 className="font-semibold">{tr("sponsorPanel.familySponsorshipWithPaypal")}</h2>
      <p className="text-sm text-slate-600">
        {tr("sponsorPanel.askHapiInYourOwnWords")}
      </p>
      <div className="flex flex-wrap gap-2">
        <input className="min-w-64 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm" maxLength={500} value={command} onChange={(e) => setCommand(e.target.value)} placeholder={tr("sponsorPanel.whoShouldSponsorWhichCost")} />
        <button onClick={makeDraft} disabled={!command.trim() || unpaid.length === 0 || busy !== null} className="rounded bg-teal-700 px-3 py-1.5 text-sm text-white disabled:opacity-50">
          {busy === "draft" ? tr("sponsorPanel.drafting") : tr("sponsorPanel.draftInvoice")}
        </button>
        <button onClick={refresh} disabled={invoiceIds.length === 0 || busy !== null} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50">
          {busy === "refresh" ? tr("sponsorPanel.refreshing") : tr("sponsorPanel.refreshPayments")}
        </button>
      </div>
      {unpaid.length === 0 && <p className="text-xs text-slate-500">{tr("sponsorPanel.addAnUnpaidCostToThe")}</p>}
      {waiting.length > 0 && !sent && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{tr("sponsorPanel.waitingForPayment")}</p>
          {waiting.map((w) => (
            <div key={w.url} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <span>
                {w.sponsorName}: {w.items} · {w.total}
              </span>
              <WhatsAppButton sent={w} />
            </div>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-rose-700">{error}</p>}

      {sent && (
        <div className="space-y-2 rounded-lg border border-emerald-400/40 bg-emerald-500/10 p-4 text-sm">
          <p className="font-medium text-slate-900">{tr("sponsorPanel.invoiceSentToSponsornameSEmail", { sponsorName: sent.sponsorName })}</p>
          <p className="text-slate-600">{tr("sponsorPanel.wantToMakeSureTheySee")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <WhatsAppButton sent={sent} />
            <button onClick={() => navigator.clipboard?.writeText(sent.url)} className="rounded-full border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:text-slate-900">
              {tr("sponsorPanel.copyPaymentLink")}
            </button>
            <button onClick={() => setSent(null)} className="text-xs text-slate-500 hover:text-slate-900">
              {tr("sponsorPanel.done")}
            </button>
          </div>
        </div>
      )}

      {draft && (
        <div className="space-y-3 rounded-lg border-2 border-amber-300 bg-amber-50 p-4 text-sm">
          <p className="font-semibold text-amber-900">{tr("sponsorPanel.approveThisInvoice")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-medium">{tr("common.sponsor")}</span>
              <input className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={draft.sponsorName} onChange={(e) => setDraft({ ...draft, sponsorName: e.target.value })} />
            </label>
            <label className="space-y-1">
              <span className="font-medium">{tr("sponsorPanel.sponsorEmail")}</span>
              <input className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" value={draft.sponsorEmail} onChange={(e) => setDraft({ ...draft, sponsorEmail: e.target.value })} placeholder={tr("sponsorPanel.neededToSendTheInvoice")} />
            </label>
          </div>
          <fieldset className="space-y-1">
            <legend className="font-medium">{tr("sponsorPanel.costsOnThisInvoice")}</legend>
            {unpaid.map((r) => (
              <label key={r.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.rowIds.includes(r.id)}
                  onChange={(e) => setDraft({ ...draft, rowIds: e.target.checked ? [...draft.rowIds, r.id] : draft.rowIds.filter((id) => id !== r.id) })}
                />
                {r.item}: {r.amount.toLocaleString("en-GB")} {r.currency}
              </label>
            ))}
          </fieldset>
          <label className="block space-y-1">
            <span className="font-medium">{tr("sponsorPanel.messagePreview")}</span>
            <textarea className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" rows={3} value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} />
          </label>
          <p className="font-medium">{tr("sponsorPanel.totalValueCurrencyPaypalSandboxNo", { value: total.toLocaleString("en-GB"), currency })}</p>
          <div className="flex gap-2">
            <button onClick={approve} disabled={busy !== null || selected.length === 0 || !validEmail || new Set(selected.map((r) => r.currency)).size > 1} className="rounded bg-emerald-700 px-3 py-1.5 text-white disabled:opacity-50">
              {busy === "send" ? tr("sponsorPanel.sending") : tr("sponsorPanel.approveAndSend")}
            </button>
            <button onClick={() => { setDraft(null); setLog((l) => addLog(l, tr("sponsorPanel.cancelledDraft"), draft.sponsorName)); }} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5">
              {tr("sponsorPanel.cancel")}
            </button>
          </div>
          {!validEmail && <p className="text-xs text-rose-700">{tr("sponsorPanel.addTheSponsorsEmailToSend")}</p>}
        </div>
      )}
    </section>
  );
}
