import "server-only";
import { createHash } from "node:crypto";
import { redis } from "./redis";

// The AI is free for everyone, so its answers are counted per day: per internet address (a whole school can share one) and for all of Hapi.
// With Upstash Redis the count is exact. Without it every server instance counts for itself, which still slows down misuse.
const PER_ADDRESS = 200;
const FOR_EVERYONE = 2000;
const DAY_SECONDS = 86_400;

let day = "";
let counts = new Map<string, number>();

function addHere(key: string, today: string): number {
  if (day !== today) {
    day = today;
    counts = new Map();
  }
  const n = (counts.get(key) ?? 0) + 1;
  counts.set(key, n);
  return n;
}

async function add(key: string, today: string): Promise<number> {
  const here = addHere(key, today);
  const r = redis();
  if (!r) return here;
  try {
    const name = `hapi:ai:${today}:${key}`;
    const res = await fetch(`${r.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${r.token}` },
      body: JSON.stringify([["INCR", name], ["EXPIRE", name, DAY_SECONDS]]),
      signal: AbortSignal.timeout(2000),
    });
    const n = res.ok ? ((await res.json()) as { result?: number }[])[0]?.result : undefined;
    return typeof n === "number" ? n : here;
  } catch {
    return here;
  }
}

// Null when the AI may answer, otherwise the refusal to send back.
export async function overAiLimit(request: Request): Promise<Response | null> {
  const today = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  // Only a scrambled code of the address is kept, and a different one every day.
  const address = createHash("sha256").update(`${today}|${ip}`).digest("hex").slice(0, 24);
  // An address that is over its limit must not use up the answers of everyone else.
  if ((await add(address, today)) <= PER_ADDRESS && (await add("all", today)) <= FOR_EVERYONE) return null;
  return Response.json({ error: "Daily AI limit reached" }, { status: 429 });
}
