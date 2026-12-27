"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { getLang, tr } from "@/lib/i18n";
import { DETAILS_MAX, firstProblem, KINDS, SENDERS, sendSubmission, type Problem, type Submission } from "@/lib/submissions";

const EMPTY: Submission = { sender: "company", kind: "opportunity", organisation: "", title: "", link: "", deadline: "", details: "" };
const FIELD = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 sm:text-sm";

function Choice<V extends string>({ name, legend, options, value, onChange }: { name: "sender" | "kind"; legend: string; options: readonly V[]; value: V; onChange: (v: V) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium text-slate-900">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className={`cursor-pointer rounded-full border px-4 py-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal-700 ${value === o ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 text-slate-700 hover:text-slate-900"}`}>
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="sr-only" />
            {tr(`submit.${name}_${o}` as Parameters<typeof tr>[0])}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string | false; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block pb-0.5 font-medium text-slate-900">{label}</label>
      {children}
      {error ? <p id={`${id}-note`} className="text-rose-700">{error}</p> : hint && <p id={`${id}-note`} className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

// The form for companies, universities and students. What they send is checked by hand before it appears in Hapi.
export function SubmitForm() {
  const [entry, setEntry] = useState<Submission>(EMPTY);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const thanks = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const set = (change: Partial<Submission>) => {
    setEntry((e) => ({ ...e, ...change }));
    setProblem(null);
  };

  useEffect(() => {
    if (state === "sent") thanks.current?.focus();
  }, [state]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    const p = firstProblem(entry);
    setProblem(p);
    if (p) {
      form.current?.querySelector<HTMLInputElement>(`#submit-${p}`)?.focus();
      return;
    }
    setState("sending");
    setState((await sendSubmission(entry, getLang())) ? "sent" : "error");
  }

  if (state === "sent") {
    return (
      <section className="max-w-2xl space-y-3 rounded-2xl border border-slate-200 bg-panel p-6">
        <h2 ref={thanks} tabIndex={-1} className="font-display text-2xl font-semibold text-slate-900 outline-none">{tr("submit.thanks")}</h2>
        <p className="text-slate-700">{tr("submit.sent")}</p>
        <div className="flex flex-wrap gap-3 text-sm font-medium">
          <button
            onClick={() => {
              setEntry({ ...EMPTY, sender: entry.sender, organisation: entry.organisation });
              setState("idle");
            }}
            className="rounded-full bg-teal-700 px-5 py-2.5 text-white"
          >
            {tr("submit.another")}
          </button>
          <Link href="/opportunities" className="rounded-full border border-slate-300 px-5 py-2.5 text-slate-800 hover:text-teal-800">{tr("submit.toOpportunities")}</Link>
        </div>
      </section>
    );
  }

  const text = (name: "organisation" | "title" | "link") => ({
    id: `submit-${name}`,
    value: entry[name],
    onChange: (e: { target: { value: string } }) => set({ [name]: e.target.value }),
    className: FIELD,
    "aria-invalid": problem === name,
    "aria-describedby": `submit-${name}-note`,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <form ref={form} onSubmit={submit} noValidate className="space-y-5 rounded-2xl border border-slate-200 bg-panel p-5 text-sm sm:p-6">
        <Choice name="sender" legend={tr("submit.whoAreYou")} options={SENDERS} value={entry.sender} onChange={(sender) => set({ sender })} />
        <Choice name="kind" legend={tr("submit.whatIsIt")} options={KINDS} value={entry.kind} onChange={(kind) => set({ kind })} />
        <Field id="submit-organisation" label={tr("submit.organisation")} hint={tr("submit.organisationHint")} error={problem === "organisation" && tr("submit.organisationMissing")}>
          <input {...text("organisation")} maxLength={120} autoComplete="organization" />
        </Field>
        <Field id="submit-title" label={tr("submit.title")} hint={tr("submit.titleHint")} error={problem === "title" && tr("submit.titleMissing")}>
          <input {...text("title")} maxLength={160} />
        </Field>
        <Field id="submit-link" label={tr("submit.link")} hint={tr("submit.linkHint")} error={problem === "link" && tr("submit.linkMissing")}>
          <input {...text("link")} type="url" inputMode="url" maxLength={500} placeholder="https://" />
        </Field>
        <Field id="submit-deadline" label={tr("submit.deadline")}>
          <input id="submit-deadline" type="date" value={entry.deadline} onChange={(e) => set({ deadline: e.target.value })} className={`${FIELD} sm:max-w-52`} />
        </Field>
        <Field id="submit-details" label={tr("submit.details")} hint={tr("submit.detailsHint")}>
          <textarea id="submit-details" rows={5} maxLength={DETAILS_MAX} value={entry.details} onChange={(e) => set({ details: e.target.value })} className={FIELD} aria-describedby="submit-details-note" />
        </Field>
        {state === "error" && <p role="alert" className="text-rose-700">{tr("submit.failed")}</p>}
        <button disabled={state === "sending"} className="rounded-full bg-teal-700 px-6 py-3 font-medium text-white disabled:opacity-50">
          {state === "sending" ? tr("feedback.sending") : tr("submit.send")}
        </button>
      </form>
      <aside className="space-y-4 text-sm text-slate-700">
        <section className="space-y-2 rounded-2xl border border-slate-200 bg-panel p-5">
          <h2 className="font-display text-lg font-semibold text-slate-900">{tr("submit.howItWorks")}</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>{tr("submit.step1")}</li>
            <li>{tr("submit.step2")}</li>
            <li>{tr("submit.step3")}</li>
          </ol>
        </section>
        <p className="px-1">{tr("submit.fair")}</p>
        <p className="px-1">{tr("submit.privacy")}</p>
      </aside>
    </div>
  );
}
