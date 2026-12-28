import type { Metadata } from "next";
import { StatsContent } from "@/components/stats-content";
import { countryName } from "@/lib/countries";
import { opportunities, programs } from "@/lib/data";

export const metadata: Metadata = { title: "Hapi in numbers", description: "How many students use Hapi, from where, what they save, and what the weekly AI job found.", alternates: { canonical: "/stats" } };

export default function StatsPage() {
  const free = opportunities.filter((o) => o.costType === "free").length;
  const travel = opportunities.filter((o) => o.travelPaid === "full" || o.travelPaid === "partial").length;
  const withDeadline = opportunities.filter((o) => o.deadline).length;
  const byType = Object.entries(
    opportunities.reduce<Record<string, number>>((m, o) => {
      m[o.type] = (m[o.type] ?? 0) + 1;
      return m;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const universities = new Set(programs.map((p) => p.universityId)).size;
  const countries = new Set(programs.map((p) => countryName(p.country))).size;
  const nationalityChecked = opportunities.filter((o) => o.eligibility.nationality).length;

  return (
    <StatsContent
      total={opportunities.length}
      free={free}
      travel={travel}
      nationalityChecked={nationalityChecked}
      withDeadline={withDeadline}
      byType={byType}
      programmes={programs.length}
      universities={universities}
      countries={countries}
    />
  );
}
