"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { opportunities } from "@/lib/data";
import { getLang, titleLabel, tr } from "@/lib/i18n";
import { TOPICS } from "@/lib/site";

// The name of the page in Albanian, or null when the English one stays.
function albanianName(path: string): string | null {
  const [, first, second] = path.split("/");
  if (!first) return tr("tabs.home");
  if (second && first === "opportunities") {
    const o = opportunities.find((x) => x.id === second);
    return o ? `${titleLabel(o.title)} – Hapi` : null;
  }
  if (second && first === "browse") {
    const t = TOPICS.find((x) => x.slug === second);
    return t ? `${t.title} – Hapi` : null;
  }
  const names: Record<string, string> = {
    opportunities: tr("common.opportunities"), universities: tr("common.universities"), browse: tr("browse.title"), about: tr("nav.about"), privacy: tr("privacy.link"),
    stats: tr("common.hapiInNumbers"), submit: tr("submit.footer"), profile: tr("nav.profile"), calendar: tr("nav.calendar"), plan: tr("nav.plan"), coach: tr("nav.coach"), cv: "CV",
  };
  return first in names ? `${names[first]} – Hapi` : null;
}

// The server writes the name of the browser tab in English; this translates it for those who read Albanian.
export function TabTitle() {
  const path = usePathname();
  useEffect(() => {
    if (getLang() !== "sq") return;
    const name = albanianName(path);
    if (!name) return;
    let english = document.title;
    const put = () => {
      if (document.title === name) return;
      english = document.title;
      document.title = name;
    };
    put();
    const watch = new MutationObserver(put); // the page sets its English name again after loading
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      watch.disconnect();
      if (document.title === name) document.title = english;
    };
  }, [path]);
  return null;
}
