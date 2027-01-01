import { useMemo } from "react";
import { opportunities } from "./data";
import { compareMatches, matchOpportunity, type Match } from "./match";
import { EMPTY_HIDDEN, EMPTY_SAVED, STORAGE, profileIsSet } from "./profile";
import { useNow, useStored } from "./storage";
import { tasteFrom } from "./taste";
import type { Opportunity } from "./types";
import { useProfile } from "./use-profile";

export type Matched = { o: Opportunity; m: Match };

// What the start page may show: with a profile only what the student can apply to, best first,
// by the same rules as the opportunities page. Without a profile everything still open.
export function useMatches(): { known: boolean; list: Matched[] } {
  const [profile] = useProfile();
  const [saved] = useStored(STORAGE.saved, EMPTY_SAVED);
  const [hiddenIds] = useStored(STORAGE.hidden, EMPTY_HIDDEN);
  const now = useNow();
  const known = profileIsSet(profile);
  const list = useMemo(() => {
    if (!now) return [];
    const hidden = opportunities.filter((o) => hiddenIds.includes(o.id) && !saved.includes(o.id));
    const taste = tasteFrom(opportunities.filter((o) => saved.includes(o.id)), hidden);
    return opportunities
      .filter((o) => !hidden.includes(o))
      .map((o) => {
        const m = matchOpportunity(o, profile, now);
        return { o, m: { ...m, score: m.score + taste(o).points } };
      })
      .filter(({ m }) => (known ? m.verdict === "fits" : !m.closed))
      .sort((a, b) => compareMatches(a, b, "match"));
  }, [now, profile, known, saved, hiddenIds]);
  return { known, list };
}

export type Pick = Matched & { kind: "soon" | "free" | "big" };

// Three to start with: one that closes within a week, one that is free, one big one (a scholarship, or travel is paid).
// Each has a real date and enough time left: two days for a small one, two weeks for a big one.
// Hapi does not ask for gender, so entries only for girls and women stay in the list but are not picked here.
export function pickThree(list: Matched[], today: string): Pick[] {
  const open = list.filter(({ o }) => !o.eligibility.women && !(o.applyOpens && o.applyOpens.slice(0, 10) > today));
  const out: Pick[] = [];
  const left = (m: Match) => m.daysLeft ?? -1; // no date: never picked
  const add = (kind: Pick["kind"], test: (x: Matched) => boolean) => {
    const found = open.find((x) => test(x) && !out.some((p) => p.o.id === x.o.id));
    if (found) out.push({ ...found, kind });
  };
  add("soon", ({ o, m }) => left(m) >= 2 && left(m) <= 7 && o.type !== "scholarship");
  add("big", ({ o, m }) => left(m) >= 14 && (o.type === "scholarship" || (o.travelPaid === "full" && o.mode !== "online")));
  add("free", ({ o, m }) => left(m) >= 7 && o.costType === "free");
  const order = { soon: 0, free: 1, big: 2 };
  return out.sort((a, b) => order[a.kind] - order[b.kind]);
}
