"use client";

import { tr } from "@/lib/i18n";
import { trx } from "./rich-text";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LangSwitch } from "./lang-root";
import { WelcomeAside } from "./welcome-aside";
import { HapiMark, Wordmark } from "./logo";

import { DEMO_KEY } from "@/lib/demo";
import { useStored } from "@/lib/storage";
import { useUser, type HapiUser } from "@/lib/user";
import { useAccount } from "./account-provider";
import { AuthForm } from "./auth-form";

const noop = () => () => {};
// Pages for people who are not (yet) using Hapi: a company that sends in an opportunity is not asked for a first name.
const OPEN_PAGES = ["/privacy", "/submit"];
const GOALS: { value: NonNullable<HapiUser["goal"]>; title: string; text: string }[] = [
  { value: "universities", get title() { return tr("welcome.studyAtAUniversity"); }, get text() { return tr("welcome.bachelorProgrammesFeesEntryTestsScholarships"); } },
  { value: "opportunities", get title() { return tr("common.opportunities"); }, get text() { return tr("welcome.hackathonsCompetitionsExchangesInternships"); } },
  { value: "both", get title() { return tr("welcome.both"); }, get text() { return tr("welcome.showMeEverything"); } },
];

// First visit: ask for a name and what the student is looking for, over an animated background.
export function Welcome() {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [user, setUser] = useUser();
  const [demo] = useStored(DEMO_KEY, false);
  const path = usePathname();
  const router = useRouter();
  const account = useAccount();
  const [step, setStep] = useState<"name" | "goal" | "account" | "login">("name");
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<NonNullable<HapiUser["goal"]>>("both");
  const [stay, setStay] = useState(false);
  const [leaving, setLeaving] = useState(false);

  if (!mounted || (user.name && !stay) || demo || path.startsWith("/api") || OPEN_PAGES.includes(path)) return null;
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("demo")) return null;

  const clean = name.trim().replace(/\s+/g, " ").slice(0, 40);

  function next(e: FormEvent) {
    e.preventDefault();
    if (clean.length >= 2) setStep("goal");
  }

  function pickGoal(g: NonNullable<HapiUser["goal"]>) {
    setGoal(g);
    if (account.enabled) {
      setStay(true);
      setStep("account");
    } else finish(g);
  }

  // Close the welcome screen; a new student goes on to the profile, a returning one to the home page.
  function finish(g: NonNullable<HapiUser["goal"]> | null) {
    setLeaving(true);
    window.setTimeout(() => {
      if (g) setUser({ name: clean, goal: g, createdAt: user.createdAt ?? new Date().toISOString() });
      setStay(false);
      router.push(g ? "/profile" : "/");
    }, 450);
  }

  return (
    <div className={`fixed inset-0 z-[100] grid bg-[#f7f5f0] transition-opacity duration-500 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] ${leaving ? "opacity-0" : "welcome-screen opacity-100"}`}>
      <div className="hidden md:block">
        <WelcomeAside />
      </div>

      <div className="relative flex h-full overflow-y-auto px-6">
        <div className="absolute right-4 top-4">
          <LangSwitch />
        </div>
        <div className="m-auto w-full max-w-md py-10 text-center md:text-left">
          <div className="mb-10 flex items-center justify-center gap-2 md:hidden">
            <HapiMark size={30} />
            <Wordmark className="text-2xl" />
          </div>

          {step === "name" ? (
            <form onSubmit={next} key="name" className="space-y-6">
              <div className="welcome-in space-y-2" style={{ animationDelay: "120ms" }}>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-800">{tr("welcome.yourNextStepAbroad")}</p>
                <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                  {trx("welcome.welcomeToHapi", { b: (c) => <span className="text-gradient">{c}</span> })}
                </h1>
                <p className="text-slate-600">{tr("welcome.letsStartWithYourFirstName")}</p>
              </div>
              <div className="welcome-in space-y-3" style={{ animationDelay: "260ms" }}>
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={tr("welcome.yourFirstName")}
                  autoComplete="given-name"
                  maxLength={40}
                  className="w-full rounded-2xl border border-slate-300 bg-white px-5 py-4 text-center text-lg md:text-left"
                />
                <button type="submit" disabled={clean.length < 2} className="w-full rounded-2xl bg-teal-700 px-5 py-3.5 font-semibold text-white transition disabled:opacity-40">
                  {tr("welcome.continue")}
                </button>
              </div>
              {account.enabled && (
                <p className="welcome-in text-sm text-slate-600" style={{ animationDelay: "330ms" }}>
                  {trx("welcome.alreadyHaveAnAccountLogIn", { link: (c) => <button
                    type="button"
                    onClick={() => {
                      setStay(true);
                      setStep("login");
                    }}
                    className="font-medium text-violet-300 hover:text-teal-800"
                  >{c}</button> })}
                </p>
              )}
              <p className="welcome-in text-xs text-slate-500" style={{ animationDelay: "400ms" }}>
                {account.enabled ? tr("welcome.youCanAlsoContinueWithoutAn") : tr("welcome.savedOnlyInThisBrowserNo")}{" "}
                <Link href="/?demo=1" className="text-violet-300 underline-offset-2 hover:underline">
                  {tr("welcome.orTryItWithASample")}
                </Link>
              </p>
            </form>
          ) : step === "account" || step === "login" ? (
            <div key={step} className="welcome-in space-y-5">
              <div className="space-y-2">
                <h1 className="text-3xl font-extrabold tracking-tight">
                  {step === "login" ? (
                    <>
                      {trx("welcome.welcomeBack", { b: (c) => <span className="text-gradient">{c}</span> })}
                    </>
                  ) : (
                    <>
                      {trx("welcome.saveYourProgress", { b: (c) => <span className="text-gradient">{c}</span> })}
                    </>
                  )}
                </h1>
                <p className="text-slate-600">{step === "login" ? tr("welcome.logInToLoadYourProfile") : tr("welcome.createAFreeAccountToKeep")}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-panel p-5">
                <AuthForm start={step === "login" ? "login" : "signup"} name={clean} onDone={() => finish(step === "login" ? null : goal)} />
              </div>
              {step === "account" ? (
                <button onClick={() => finish(goal)} className="text-sm text-slate-500 hover:text-slate-900">
                  {tr("welcome.continueWithoutAnAccount")}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setStay(false);
                    setStep("name");
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  {tr("welcome.back")}
                </button>
              )}
            </div>
          ) : (
            <div key="goal" className="space-y-6">
              <div className="welcome-in space-y-2">
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {trx("welcome.niceToMeetYouClean", { clean, b: (c) => <span className="text-gradient">{c}</span> })}
                </h1>
                <p className="text-slate-600">{tr("common.whatAreYouLookingFor")}</p>
              </div>
              <div className="space-y-3">
                {GOALS.map((g, i) => (
                  <button
                    key={g.value}
                    onClick={() => pickGoal(g.value)}
                    className="welcome-in glow-card block w-full rounded-2xl border border-slate-200 bg-panel px-5 py-4 text-left"
                    style={{ animationDelay: `${120 + i * 110}ms` }}
                  >
                    <span className="font-display block font-semibold text-slate-900">{g.title}</span>
                    <span className="block text-sm text-slate-600">{g.text}</span>
                  </button>
                ))}
              </div>
              <button onClick={() => setStep("name")} className="text-xs text-slate-500 hover:text-slate-700">
                {tr("welcome.back")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
