import { opportunities, programs } from "@/lib/data";
import { SITE, TOPICS } from "@/lib/site";

// A short guide to the site for AI assistants.
export async function GET() {
  const text = `# Hapi

> A free website where students find scholarships, hackathons, internships, exchanges, courses and universities they can really apply to, with the deadline, the real cost and a link to the official page. Built by Devis Hila, a student in Shkodër, Albania, first for students from Albania and Kosovo.

Hapi has ${opportunities.length} opportunities and ${programs.length} study programmes. Everything on Hapi is free right now, without ads. Later the AI parts (weekly coach, chat, CV help) will be Hapi Premium for €2.99 a month; finding and matching stay free. Each opportunity page shows who can apply, the dates, the cost, the official source and the day it was last checked. Dates can change, so confirm them on the official page.

## Lists
${TOPICS.map((t) => `- [${t.title}](${SITE}/browse/${t.slug}): ${t.text}`).join("\n")}

## More
- [All topics, and universities by country](${SITE}/browse)
- [Why Hapi exists](${SITE}/about)
- [Send in an opportunity](${SITE}/submit)
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
