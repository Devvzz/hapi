"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import { useEffect, useState, useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

// Android and computers hand over an install prompt; it is kept until the student asks for it.
let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
function setWaiting(e: InstallEvent | null) {
  waiting = e;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const never = () => () => {};

// Safari on iPhone and iPad has no prompt, only "Add to Home Screen" in its share menu.
function onApple(): boolean {
  const n = navigator as Navigator & { standalone?: boolean };
  return n.standalone === false && (/iphone|ipad/i.test(n.userAgent) || n.maxTouchPoints > 1);
}

// Turns on offline use and offers to install Hapi. Shows nothing where it is installed already or cannot be.
export function GetApp() {
  const prompt = useSyncExternalStore(subscribe, () => waiting, () => null);
  const apple = useSyncExternalStore(never, onApple, () => false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const keep = (e: Event) => {
      e.preventDefault();
      setWaiting(e as InstallEvent);
    };
    const done = () => setWaiting(null);
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  if (storeApp() || (!prompt && !apple)) return null;
  return (
    <div className="space-y-2 text-sm">
      <button
        onClick={() => (prompt ? void prompt.prompt().finally(() => setWaiting(null)) : setHelp(!help))}
        aria-expanded={prompt ? undefined : help}
        className="rounded-xl bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
      >
        {tr("getApp.getTheApp")}
      </button>
      {help && !prompt && <p className="max-w-64 text-xs text-slate-600">{tr("getApp.onIphone")}</p>}
    </div>
  );
}
