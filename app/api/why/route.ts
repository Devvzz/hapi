import { generateText, Output } from "ai";
import { z } from "zod";
import { RULES, answerIn, withModel } from "@/lib/ai";
import { opportunities } from "@/lib/data";
import { matchOpportunity } from "@/lib/match";
import { langSchema, profileSchema } from "@/lib/schemas";
import type { Profile } from "@/lib/types";

const bodySchema = z.object({
  lang: langSchema,
  ids: z.array(z.string().max(80)).max(8),
  profile: profileSchema,
});

const outputSchema = z.object({
  lines: z.array(z.object({ id: z.string(), line: z.string().describe("One sentence, max 25 words, on why it fits this student") })),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request" }, { status: 400 });
  const profile = parsed.data.profile as Profile;

  const items = parsed.data.ids
    .map((id) => opportunities.find((o) => o.id === id))
    .filter((o) => o !== undefined)
    .map((o) => {
      const m = matchOpportunity(o, profile, new Date());
      return { id: o.id, title: o.title, type: o.type, about: o.note, tags: o.tags, matchingInterests: m.hits };
    });
  // Without a shared interest there is nothing honest to explain.
  const explainable = items.filter((i) => i.matchingInterests.length > 0);
  if (explainable.length === 0) return Response.json({ lines: [] });

  try {
    const result = await withModel((call) =>
      generateText({
        ...call,
        system: RULES + answerIn(parsed.data.lang),
        output: Output.object({ schema: outputSchema }),
        prompt: `Student profile: ${JSON.stringify({ ...profile, nationality: profile.nationality || "unknown" })}
Opportunities (the code already checked that the student can apply): ${JSON.stringify(explainable)}
For each opportunity id, write one line that tells the student what they would do or get there and how that connects to one of the matching interests. Be concrete and use only the facts in "about" and the title. A deadline, a date, a nationality, an age or "open to everyone" is not a reason why something fits, so never mention those. Do not start every line the same way. Never write an id. Do not add new facts.`,
      }),
    );
    const lines = (result.output?.lines ?? []).filter((l) => explainable.some((i) => i.id === l.id) && !/deadline|\bafat/i.test(l.line));
    return Response.json({ lines });
  } catch {
    return Response.json({ error: "AI unavailable" }, { status: 503 });
  }
}
