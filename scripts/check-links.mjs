// Opens every source link in data/ once and lists the ones whose page is gone. Run it with: npm run check:links
// Some sites block programs (401, 403, 429) or are slow, so those are only counted. It changes nothing: a person decides what to do.
import { readFileSync } from "node:fs";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const usedBy = new Map();
const add = (url, id) => usedBy.set(url, [...(usedBy.get(url) ?? []), id]);
for (const o of read("opportunities")) if (o.sourceUrl) add(o.sourceUrl, o.id);
for (const p of read("programs")) for (const url of p.sources) add(url, p.id);

const headers = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36", accept: "text/html,*/*" };
async function status(url) {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(12_000) });
    await res.body?.cancel();
    return res.status;
  } catch (e) {
    return e.cause?.code ?? e.name;
  }
}

const waiting = [...usedBy.keys()];
const total = waiting.length;
const gone = [];
let unclear = 0;
await Promise.all(
  Array.from({ length: 40 }, async () => {
    for (let url = waiting.pop(); url; url = waiting.pop()) {
      const s = await status(url);
      if (s === 404 || s === 410 || s === "ENOTFOUND") gone.push(`${s}  ${url}\n      ${usedBy.get(url).slice(0, 3).join(", ")} (${usedBy.get(url).length})`);
      else if (typeof s !== "number" || s >= 400) unclear++;
    }
  }),
);
console.log(`${total} links, ${gone.length} gone, ${unclear} blocked or slow\n${gone.sort().join("\n")}`);
process.exit(gone.length ? 1 : 0);
