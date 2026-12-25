"use client";

import { useState } from "react";
import { getLang, tr } from "@/lib/i18n";
import { shareLink } from "@/lib/share";

// Sends Hapi to a friend: the phone's own share menu, or a copied link where there is none.
export function ShareHapi({ className }: { className: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" onClick={async () => setCopied(await shareLink("/", "Hapi", getLang(), tr("shareHapi.text")))} className={className}>
      <span aria-live="polite">{copied ? tr("opportunityDetail.linkCopied") : tr("shareHapi.button")}</span>
    </button>
  );
}
