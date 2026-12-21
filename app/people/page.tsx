import { Suspense } from "react";
import { T } from "@/components/rich-text";
import { PersonFromQuery } from "@/components/people-view";

export default function PeoplePage() {
  return (
    <Suspense fallback={<p className="pt-10 text-center text-sm text-slate-500"><T k="common.loading" /></p>}>
      <PersonFromQuery />
    </Suspense>
  );
}
