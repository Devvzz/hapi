import Link from "next/link";
import { T } from "@/components/rich-text";

export default function NotFound() {
  return (
    <div className="max-w-xl space-y-5 py-16">
      <h1 className="text-5xl font-extrabold"><T k="notFound.title" /></h1>
      <p className="text-lg text-slate-700"><T k="notFound.text" /></p>
      <Link href="/opportunities" className="inline-block rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white"><T k="homeStart.exploreOpportunities" /></Link>
    </div>
  );
}
