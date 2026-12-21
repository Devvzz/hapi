"use client";

import { tr } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { trx } from "./rich-text";
import { profileIsSet } from "@/lib/profile";
import { useProfile } from "@/lib/use-profile";

// Asks for the profile first, because every check on these pages depends on it.
export function ProfileGate({ what, children }: { what: React.ReactNode; children: React.ReactNode }) {
  const [profile] = useProfile();
  const [browse, setBrowse] = useState(false);
  if (profileIsSet(profile) || browse) return <>{children}</>;
  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-xl border border-teal-200 bg-panel p-6 text-center">
      <h2 className="text-lg font-semibold">{tr("profileGate.firstTellHapiAboutYou")}</h2>
      <p className="text-sm text-slate-600">
        {trx("profileGate.hapiChecksWhatAgainstYourNationality", { what })}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/profile" className="rounded bg-teal-700 px-4 py-2 text-sm font-medium text-white">
          {tr("common.setUpMyProfile")}
        </Link>
        <button onClick={() => setBrowse(true)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm">
          {tr("profileGate.justBrowse")}
        </button>
      </div>
    </div>
  );
}
