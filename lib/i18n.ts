import en from "@/messages/en.json";
import titles from "@/data/titles.sq.json";
import sq from "@/messages/sq.json";
import { countryName } from "./countries";
import { loadApp } from "./in-app";
import type { OpportunityType } from "./types";

// Interface languages. Every text lives in messages/en.json; messages/sq.json has the same keys in Albanian.
// An empty Albanian text falls back to English, so the app always works while it is being translated.
export type Lang = "en" | "sq";
type Messages = typeof en;
export type Key = { [N in keyof Messages & string]: `${N}.${keyof Messages[N] & string}` }[keyof Messages & string];
export type Values = Record<string, string | number | null | undefined>;

const LANG_KEY = "hapi.lang";
const tables: Record<Lang, Record<string, Record<string, string>>> = { en, sq };
const listeners = new Set<() => void>();
let current: Lang = "en"; // always English on the server and until the saved choice is loaded

export function getLang(): Lang {
  return current;
}

export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function apply(lang: Lang) {
  current = lang;
  document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

export function setLang(lang: Lang) {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // storage blocked: the choice lasts for this page view only
  }
  apply(lang);
}

export function loadLang() {
  let lang: Lang = "en";
  try {
    // A shared link can choose the language ("?lang=sq"). It counts once, then the address is clean again.
    const url = new URL(window.location.href);
    const wanted = url.searchParams.get("lang");
    if (wanted !== null) {
      if (wanted === "sq" || wanted === "en") window.localStorage.setItem(LANG_KEY, wanted);
      url.searchParams.delete("lang");
      window.history.replaceState(window.history.state, "", url);
      if (wanted === "sq") lang = "sq";
    }
    if (window.localStorage.getItem(LANG_KEY) === "sq") lang = "sq";
  } catch {
    // storage blocked: stay in English
  }
  if (loadApp() || lang !== "en") apply(lang);
}

// The text for a key, before its {values} are filled in.
export function message(key: Key): string {
  const [group, name] = key.split(".");
  return tables[current][group]?.[name]?.trim() ? tables[current][group][name] : tables.en[group][name];
}

export function tr(key: Key, values: Values = {}): string {
  return message(key).replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name] ?? "") : whole));
}

export function typeLabel(type: OpportunityType): string {
  return tr(`types.${type}`);
}

// Countries are stored under their English name, so only the shown name is translated. The rarer ones stay in English.
export function countryLabel(name: string): string {
  const full = countryName(name);
  return full in en.countries ? tr(`countries.${full as keyof typeof en.countries}`) : name;
}

// Interests are saved in the profile under their English name, so only the shown name is translated.
export function interestLabel(name: string): string {
  return name in en.interests ? tr(`interests.${name as keyof typeof en.interests}`) : name;
}

// The Albanian title of an opportunity, by its English title: a changed title falls back to English.
// Names of programmes and contests stay as they are, because students need them to find the official page.
export function titleLabel(title: string): string {
  return current === "sq" ? ((titles as Record<string, string>)[title] ?? title) : title;
}

const UNI_TYPES: Record<string, Key> = { "Public uni": "uniTypes.public", "Private uni": "uniTypes.private", Private: "uniTypes.private", "Public (grande école)": "uniTypes.public" };
export function uniTypeLabel(type: string): string {
  return type in UNI_TYPES ? tr(UNI_TYPES[type]) : type;
}

// "Tirana, Albania" or "Albania and Kosovo" with the countries in the chosen language.
export function placeLabel(place: string): string {
  return place.split(", ").map((part) => part.split(" and ").map(countryLabel).join(` ${tr("common.and")} `)).join(", ");
}
