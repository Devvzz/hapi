import { useEffect, useState, useSyncExternalStore } from "react";
import { getLang, subscribeLang } from "./i18n";
import type { Opportunity } from "./types";

// The Albanian descriptions, by opportunity id. "of" is a fingerprint of the English text they were made from:
// when the English text changes, the old translation is not shown any more, so it can never show an outdated date.
type Texts = { note?: string; discountNote?: string };
type Table = Record<string, Texts & { of: string }>;

export function fingerprint(o: Pick<Opportunity, "note" | "discountNote">): string {
  let h = 5381;
  for (const c of `${o.note ?? ""}|${o.discountNote ?? ""}`) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0;
  return h.toString(36);
}

let table: Table | null = null;

// The texts of an opportunity in the chosen language. The Albanian file is only loaded by those who read Albanian.
export function useOpportunityTexts(): (o: Opportunity) => Texts {
  const lang = useSyncExternalStore(subscribeLang, getLang, () => "en" as const);
  const [ready, setReady] = useState(table !== null);
  useEffect(() => {
    if (lang !== "sq" || table) return;
    let gone = false;
    import("@/data/opportunities.sq.json").then((m) => {
      table = m.default as Table;
      if (!gone) setReady(true);
    }, () => {}); // offline: the English text stays
    return () => {
      gone = true;
    };
  }, [lang]);
  return (o) => {
    const own = { note: o.note, discountNote: o.discountNote ?? undefined };
    const sq = lang === "sq" && ready ? table?.[o.id] : undefined;
    return sq && sq.of === fingerprint(o) ? { ...own, ...sq } : own;
  };
}
