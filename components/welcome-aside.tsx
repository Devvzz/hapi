import { tr } from "@/lib/i18n";
import { countryName } from "@/lib/countries";
import { opportunities, programs } from "@/lib/data";
import { HapiMark, Wordmark } from "./logo";

const COUNTRIES = new Set(programs.map((p) => countryName(p.country))).size;
const UNIVERSITIES = new Set(programs.map((p) => p.universityId)).size;

// The left side of the welcome and login screen: why Hapi exists, in the words of the student who built it.
export function WelcomeAside() {
  return (
    <aside className="flex h-full flex-col justify-between gap-10 overflow-y-auto bg-[#1747c8] p-10 text-white lg:p-14">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white">
          <HapiMark size={28} />
        </span>
        <Wordmark className="!text-white text-2xl" />
      </div>
      <div className="max-w-lg">
        <p className="text-2xl leading-snug lg:text-[1.75rem]">{tr("homeContent.myOwnProblem")}</p>
        <p className="mt-6 text-lg text-[#d6e1ff]">{tr("homeContent.signedDevis")}</p>
      </div>
      <p className="max-w-lg text-[#d6e1ff]">{tr("homeContent.whatIsInside", { opportunities: opportunities.length, programmes: programs.length, universities: UNIVERSITIES, countries: COUNTRIES })}</p>
    </aside>
  );
}
