"use client";

import { useEffect, useRef, useState } from "react";
import { setAsker, type Question } from "@/lib/ask";

// One dialog for the whole app, instead of the browser's own pop-ups. The dialog element keeps the focus inside.
export function AskDialog() {
  const box = useRef<HTMLDialogElement>(null);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const closing = useRef(false); // the close event comes later and must not answer the next question
  const [q, setQ] = useState<Question | null>(null);

  useEffect(() => {
    setAsker((next) => {
      answer.current?.(false);
      setQ(next);
      return new Promise((resolve) => (answer.current = resolve));
    });
    return () => setAsker(null);
  }, []);

  useEffect(() => {
    if (!q) return;
    if (!box.current?.open) box.current?.showModal();
    box.current?.querySelector<HTMLElement>("[data-first]")?.focus();
  }, [q]);

  function done(yes: boolean) {
    const reply = answer.current;
    answer.current = null;
    if (box.current?.open) {
      closing.current = true;
      box.current.close();
    }
    setQ(null);
    reply?.(yes);
  }

  return (
    <dialog
      ref={box}
      aria-labelledby={q?.title ? "ask-title" : "ask-text"}
      aria-describedby={q?.title ? "ask-text" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        done(false);
      }}
      onClose={() => {
        if (closing.current) closing.current = false;
        else done(false);
      }}
      onMouseDown={(e) => e.target === e.currentTarget && done(false)}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/60"
    >
      {q && (
        <div className="space-y-4 p-6">
          {q.title && (
            <h2 id="ask-title" className="font-display text-xl font-semibold">
              {q.title}
            </h2>
          )}
          <p id="ask-text" className="text-sm leading-relaxed text-slate-700">
            {q.text}
          </p>
          <div className="flex flex-wrap justify-end gap-2 text-sm">
            {q.no && (
              <button type="button" data-first={q.danger || undefined} onClick={() => done(false)} className="rounded-full border border-slate-200 px-5 py-2.5 font-medium text-slate-800 hover:border-slate-400">
                {q.no}
              </button>
            )}
            <button type="button" data-first={!q.danger || undefined} onClick={() => done(true)} className={`rounded-full px-5 py-2.5 font-medium text-white ${q.danger ? "bg-rose-700 hover:bg-rose-800" : "bg-slate-900 hover:bg-slate-700"}`}>
              {q.yes}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
