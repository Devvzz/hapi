"use client";

import { ask } from "@/lib/ask";
import { tr } from "@/lib/i18n";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { AI_OK_KEY } from "@/lib/ai-consent";
import { DEMO_KEY, leaveDemo } from "@/lib/demo";
import { STORAGE } from "@/lib/profile";
import { capitalizeName } from "@/lib/user";
import { onStoredChange, writeRaw } from "@/lib/storage";
import { upsertProfile } from "@/lib/social";
import { accountsEnabled, supabase } from "@/lib/supabase";

// Everything a student saves in Hapi; synced as one private row per account (row-level security in Supabase).
const SYNC_KEYS = [STORAGE.profile, STORAGE.plan, STORAGE.saved, STORAGE.hidden, STORAGE.log, STORAGE.premium, STORAGE.coach, STORAGE.cv, STORAGE.uniMarks, STORAGE.events, STORAGE.user, STORAGE.status, STORAGE.blocked];
// Private things kept on this device only; removed at log-out too.
// UNSYNCED lists what was changed here and has not reached the account yet, so it survives a lost connection or a closed page.
const UNSYNCED = "hapi.unsynced";
const DEVICE_KEYS = ["hapi.chat", "hapi.notified", AI_OK_KEY, UNSYNCED];
const TABLE = "user_data";

type SyncStatus = "idle" | "syncing" | "saved" | "error";
type Result = { ok: true } | { ok: false; message: string };

type Account = {
  enabled: boolean;
  ready: boolean;
  email: string | null;
  userId: string | null;
  status: SyncStatus;
  signUp: (name: string, email: string, password: string) => Promise<Result>;
  signIn: (email: string, password: string) => Promise<Result>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
};

const AccountContext = createContext<Account | null>(null);

function inDemo(): boolean {
  try {
    return window.localStorage.getItem(DEMO_KEY) === "true";
  } catch {
    return false;
  }
}

function snapshot(): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const k of SYNC_KEYS) {
    try {
      out[k] = window.localStorage.getItem(k);
    } catch {
      out[k] = null;
    }
  }
  return out;
}

function unsynced(uid: string): string[] {
  try {
    const u = JSON.parse(window.localStorage.getItem(UNSYNCED) ?? "null") as { uid?: string; keys?: string[] } | null;
    return u?.uid === uid && Array.isArray(u.keys) ? u.keys.filter((k) => (SYNC_KEYS as string[]).includes(k)) : [];
  } catch {
    return [];
  }
}

function setUnsynced(uid: string, keys: string[]) {
  try {
    if (keys.length) window.localStorage.setItem(UNSYNCED, JSON.stringify({ uid, keys }));
    else window.localStorage.removeItem(UNSYNCED);
  } catch {
    // storage blocked: nothing is saved on this device anyway
  }
}

// The public name shown on reviews and comments: the first name from Hapi, or the one given at sign-up.
function publicName(session: Session | null): string {
  try {
    const u = JSON.parse(window.localStorage.getItem(STORAGE.user) ?? "null") as { name?: string } | null;
    if (u?.name) return capitalizeName(u.name);
  } catch {
    // ignore
  }
  return capitalizeName((session?.user.user_metadata?.name as string | undefined) ?? "");
}

function friendly(message: string): string {
  if (/invalid login credentials/i.test(message)) return tr("accountProvider.emailOrPasswordIsNotRight");
  if (/already registered|already been registered/i.test(message)) return tr("accountProvider.thereIsAlreadyAnAccountWith");
  if (/password/i.test(message) && /6|short|weak/i.test(message)) return tr("accountProvider.useAPasswordWithAtLeast");
  if (/rate limit/i.test(message)) return tr("accountProvider.tooManyTriesWaitAMinute");
  if (/email/i.test(message) && /invalid/i.test(message)) return tr("accountProvider.thatEmailAddressDoesNotLook");
  return tr("accountProvider.somethingWentWrongTryAgainIn");
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!accountsEnabled);
  const [status, setStatus] = useState<SyncStatus>("idle");
  const timer = useRef<number | null>(null);
  const userId = session?.user.id ?? null;

  // Brings this device and the account together. What changed here since the last sync goes up, everything else comes down,
  // so two devices do not overwrite each other. A new account starts from what is on this device.
  const sync = useCallback(async (uid: string): Promise<boolean> => {
    const sb = supabase();
    if (!sb || inDemo()) return true;
    setStatus("syncing");
    const { data, error } = await sb.from(TABLE).select("data").eq("user_id", uid).maybeSingle();
    if (error) {
      setStatus("error");
      return false;
    }
    if (inDemo()) return true;
    const remote = (data?.data ?? null) as Record<string, string | null> | null;
    const known = remote !== null && Object.values(remote).some((v) => v !== null);
    const mine = snapshot();
    const changed = known ? unsynced(uid) : SYNC_KEYS;
    if (known) writeRaw(Object.fromEntries(SYNC_KEYS.filter((k) => !changed.includes(k) && (remote[k] ?? null) !== mine[k]).map((k) => [k, remote[k] ?? null])));
    if (changed.length > 0) {
      const next = { ...remote, ...Object.fromEntries(changed.map((k) => [k, mine[k]])) };
      const { error: failed } = await sb.from(TABLE).upsert({ user_id: uid, data: next, updated_at: new Date().toISOString() });
      if (failed) {
        setStatus("error");
        return false;
      }
      if (inDemo()) return true;
      // Anything edited again while this was on its way stays on the list.
      const after = snapshot();
      setUnsynced(uid, unsynced(uid).filter((k) => after[k] !== mine[k]));
    }
    setStatus("saved");
    return true;
  }, []);

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    const afterSignIn = async (s: Session) => {
      await sync(s.user.id);
      await upsertProfile(s.user.id, publicName(s));
    };
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
      if (data.session) void afterSignIn(data.session);
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_IN" && s) void afterSignIn(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [sync]);

  // Every change saved in the app is sent to the account a moment later.
  useEffect(() => {
    if (!userId) return;
    return onStoredChange((key) => {
      if (!(SYNC_KEYS as string[]).includes(key) || inDemo()) return;
      if (key === STORAGE.user) void upsertProfile(userId, publicName(null));
      setUnsynced(userId, [...new Set([...unsynced(userId), key])]);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void sync(userId), 1200);
    });
  }, [userId, sync]);

  // Back online: send what is still waiting.
  useEffect(() => {
    if (!userId) return;
    const again = () => void sync(userId);
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, [userId, sync]);

  const signUp = useCallback(async (name: string, email: string, password: string): Promise<Result> => {
    const sb = supabase();
    if (!sb) return { ok: false, message: tr("common.accountsAreNotSwitchedOn") };
    if (password.length < 8) return { ok: false, message: tr("accountProvider.useAPasswordWithAtLeast") };
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } });
    if (error) return { ok: false, message: friendly(error.message) };
    if (!data.session) return { ok: false, message: tr("accountProvider.checkYourInboxToConfirmYour") };
    return { ok: true };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<Result> => {
    const sb = supabase();
    if (!sb) return { ok: false, message: tr("common.accountsAreNotSwitchedOn") };
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return error ? { ok: false, message: friendly(error.message) } : { ok: true };
  }, []);

  // Signing out also clears this device, so the next person on a shared computer starts fresh.
  const signOut = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    if (timer.current) window.clearTimeout(timer.current);
    if (inDemo()) leaveDemo(); // the student's own data is waiting in the demo's backup copy
    if (userId && !(await sync(userId)) && !(await ask({ text: tr("accountMenu.logOutAnyway"), yes: tr("accountMenu.signOut"), no: tr("ask.cancel"), danger: true }))) return;
    await sb.auth.signOut();
    writeRaw(Object.fromEntries([...SYNC_KEYS, ...DEVICE_KEYS].map((k) => [k, null])));
    setStatus("idle");
  }, [userId, sync]);

  // Removes the account and everything saved in it for good (supabase/safety.sql), then clears this device.
  const deleteAccount = useCallback(async (): Promise<boolean> => {
    const sb = supabase();
    if (!sb) return false;
    if (timer.current) window.clearTimeout(timer.current);
    const { error } = await sb.rpc("delete_my_account");
    if (error) return false;
    if (inDemo()) leaveDemo();
    await sb.auth.signOut({ scope: "local" });
    writeRaw(Object.fromEntries([...SYNC_KEYS, ...DEVICE_KEYS].map((k) => [k, null])));
    setStatus("idle");
    return true;
  }, []);

  return (
    <AccountContext.Provider value={{ enabled: accountsEnabled, ready, email: session?.user.email ?? null, userId, status, signUp, signIn, signOut, deleteAccount }}>
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount(): Account {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount outside AccountProvider");
  return ctx;
}
