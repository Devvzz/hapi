"use client";

import { ask } from "@/lib/ask";
import { tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useUser } from "@/lib/user";
import { useAccount } from "./account-provider";
import { AuthForm } from "./auth-form";

const STATUS_TEXT = { idle: "", get syncing() { return tr("common.saving"); }, get saved() { return tr("accountMenu.allChangesSaved"); }, get error() { return tr("accountMenu.couldNotSaveRetryingOnNext"); } } as const;

// The avatar in the top bar: who is signed in, sync status, and sign in / out.
export function AccountMenu() {
  const [user] = useUser();
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<null | "signup" | "login">(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  if (!user.name && !account.email) return null;
  const initial = (user.name || account.email || "?").charAt(0).toUpperCase();

  return (
    <div ref={box} className="relative shrink-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 py-1 pl-1 pr-3 text-sm text-slate-700 hover:border-violet-400/60"
        aria-expanded={open}
      >
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
          {initial}
          {account.email && <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" />}
        </span>
        <span className="hidden max-w-24 truncate xl:inline">{user.name || tr("accountMenu.account")}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-72 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-xl backdrop-blur-xl">
          <div>
            <p className="font-display font-semibold text-slate-900">{user.name || tr("accountMenu.yourAccount")}</p>
            <p className="text-xs text-slate-500">{account.email ?? tr("accountMenu.savedOnThisDeviceOnly")}</p>
            {account.email && STATUS_TEXT[account.status] && (
              <p className={`mt-1 text-xs ${account.status === "error" ? "text-rose-700" : "text-emerald-700"}`}>{STATUS_TEXT[account.status]}</p>
            )}
          </div>
          <Link href="/profile" onClick={() => setOpen(false)} className="block rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100">
            {tr("accountMenu.myProfile")}
          </Link>
          {account.userId && (
            <Link href={`/people?id=${account.userId}`} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100">
              {tr("accountMenu.myPublicPageLikesAndReviews")}
            </Link>
          )}
          {account.enabled && !account.email && (
            <div className="space-y-2 rounded-xl border border-violet-400/30 bg-violet-500/10 p-3">
              <p className="text-xs text-slate-700">{tr("accountMenu.createAnAccountToKeepYour")}</p>
              <div className="flex gap-2">
                <button onClick={() => { setDialog("signup"); setOpen(false); }} className="flex-1 rounded-lg bg-teal-700 py-1.5 text-xs font-medium text-white">
                  {tr("common.createAccount")}
                </button>
                <button onClick={() => { setDialog("login"); setOpen(false); }} className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs">
                  {tr("common.logIn")}
                </button>
              </div>
            </div>
          )}
          {account.email && (
            <button
              onClick={async () => {
                setOpen(false);
                await account.signOut();
              }}
              className="w-full rounded-lg border border-slate-200 py-1.5 text-slate-700 hover:border-rose-400/50 hover:text-rose-800"
            >
              {tr("accountMenu.signOut")}
            </button>
          )}
          {account.email && (
            <button
              onClick={async () => {
                if (!(await ask({ text: tr("accountMenu.deleteQuestion"), yes: tr("accountMenu.deleteAccount"), no: tr("ask.cancel"), danger: true }))) return;
                setOpen(false);
                await ask({ text: (await account.deleteAccount()) ? tr("accountMenu.deleted") : tr("accountMenu.deleteFailed"), yes: tr("ask.ok") });
              }}
              className="w-full py-1 text-xs text-slate-500 underline hover:text-rose-800"
            >
              {tr("accountMenu.deleteAccount")}
            </button>
          )}
        </div>
      )}

      {dialog && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && setDialog(null)}>
          <div className="welcome-in w-full max-w-sm space-y-4 rounded-3xl border border-violet-400/40 bg-white p-6 ">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{tr("accountMenu.yourHapiAccount")}</h2>
              <button onClick={() => setDialog(null)} className="text-slate-500 hover:text-slate-900" aria-label={tr("accountMenu.close")}>
                ✕
              </button>
            </div>
            <AuthForm start={dialog} onDone={() => setDialog(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
