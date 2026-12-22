// Whether Hapi runs inside the iPhone app or the Android app from the stores.
// The stores do not allow other payment systems for digital things, so the apps show no prices, PayPal or "Get Premium".
export type StoreApp = "ios" | "android" | null;

const KEY = "hapi.app";
const ANDROID = "io.github.devvzz.hapi";
let app: StoreApp = null; // always null on the server and until loadApp() has run

export function storeApp(): StoreApp {
  return app;
}

export function loadApp(): StoreApp {
  try {
    if (/\bHapiApp\b/.test(navigator.userAgent)) app = "ios";
    else if (new URLSearchParams(window.location.search).get("app") === "android" || document.referrer.startsWith(`android-app://${ANDROID}`)) {
      // The Android app shares its storage with Chrome, so this is remembered per tab, not for the whole browser.
      window.sessionStorage.setItem(KEY, "android");
      app = "android";
    } else if (window.sessionStorage.getItem(KEY) === "android") app = "android";
  } catch {
    // storage blocked: the address or the browser name is enough for this page view
  }
  return app;
}

type Bridge = { postMessage: (message: unknown) => void };

// Talks to the Swift side of the iPhone app (mobile/ios/Hapi/WebController.swift).
export function tellPhone(message: { type: "status" | "ask" } | { type: "lang"; lang: string } | { type: "reminders"; items: { id: string; title: string; body: string; date: string }[] }): void {
  if (app !== "ios") return;
  const w = window as unknown as { webkit?: { messageHandlers?: { hapi?: Bridge } } };
  w.webkit?.messageHandlers?.hapi?.postMessage(message);
}
