"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FEEDBACK_MAX, feedbackEnabled, sendFeedback, type Rating } from "@/lib/feedback";
import { getLang, tr } from "@/lib/i18n";
import { ShareHapi } from "./share-hapi";

const RATINGS = (): { value: Rating; label: string }[] => [
  { value: "good", label: tr("feedback.good") },
  { value: "ok", label: tr("feedback.ok") },
  { value: "bad", label: tr("feedback.bad") },
];

// "Feedback" at the bottom left of every page: one tap for a rating, an optional text, nothing personal.
export function FeedbackButton() {
  const page = usePathname();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<Rating | null>(null);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const sent = state === "sent";
  const opener = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (open) title.current?.focus();
  }, [open, sent]);

  if (!feedbackEnabled) return null;

  function close() {
    setOpen(false);
    if (sent) {
      setState("idle");
      setRating(null);
      setText("");
    }
    opener.current?.focus();
  }

  async function send() {
    if (!rating || state === "sending") return;
    setState("sending");
    setState((await sendFeedback(rating, text, page, getLang())) ? "sent" : "error");
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col items-start gap-3 print:hidden" onKeyDown={(e) => e.key === "Escape" && open && close()}>
      {open && (
        <section role="dialog" aria-labelledby="feedback-title" className="w-[min(20rem,calc(100vw-2rem))] space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <h2 id="feedback-title" ref={title} tabIndex={-1} className="font-display text-base font-semibold text-slate-900 outline-none">
              {sent ? tr("feedback.thanks") : tr("feedback.title")}
            </h2>
            <button onClick={close} aria-label={tr("feedback.close")} className="-m-2 p-2 text-slate-500 hover:text-slate-900">
              ×
            </button>
          </div>
          {sent ? (
            <>
              <p role="status" className="text-slate-700">{tr("feedback.sent")}</p>
              <ShareHapi className="w-full rounded-full border border-slate-200 px-4 py-2 font-medium text-slate-800 hover:text-teal-800" />
            </>
          ) : (
            <>
              <div className="flex gap-2" role="group" aria-labelledby="feedback-title">
                {RATINGS().map((r) => (
                  <button key={r.value} onClick={() => setRating(r.value)} aria-pressed={rating === r.value} className={`flex-1 rounded-full border px-2 py-2 ${rating === r.value ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-700 hover:text-slate-900"}`}>
                    {r.label}
                  </button>
                ))}
              </div>
              <label className="block space-y-1">
                <span className="text-slate-700">{tr("feedback.question")}</span>
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={FEEDBACK_MAX} rows={3} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 sm:text-sm" />
              </label>
              <p className="text-xs text-slate-500">{tr("feedback.anonymous")}</p>
              {state === "error" && <p role="alert" className="text-rose-700">{tr("feedback.failed")}</p>}
              <button onClick={send} disabled={!rating || state === "sending"} className="w-full rounded-full bg-teal-700 px-4 py-2 font-medium text-white disabled:opacity-50">
                {state === "sending" ? tr("feedback.sending") : tr("feedback.send")}
              </button>
            </>
          )}
        </section>
      )}
      <button ref={opener} onClick={() => (open ? close() : setOpen(true))} aria-expanded={open} className="rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-lg hover:text-teal-800">
        {tr("feedback.button")}
      </button>
    </div>
  );
}
