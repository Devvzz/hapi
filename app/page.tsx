import { HomeContent } from "@/components/home-content";
import { countryName } from "@/lib/countries";
import { opportunities, programs } from "@/lib/data";

export default function Home() {
  const universities = new Set(programs.map((p) => p.universityId)).size;
  const countries = new Set(programs.map((p) => countryName(p.country))).size;
  return <HomeContent opportunities={opportunities.length} programmes={programs.length} universities={universities} countries={countries} />;
}
