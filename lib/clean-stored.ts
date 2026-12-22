import { EMPTY_CV, type Cv } from "./cv";
import { STORAGE } from "./profile";

// Saved data can be damaged: an old version, a half-written value or a browser extension. Because it is synced, one bad
// value would break the page on every device, so each value is brought into its expected shape and unusable parts are dropped.

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, or = "") => (typeof v === "string" ? v : or);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const objects = (v: unknown) => list(v).filter(isObj);
const texts = (v: unknown) => list(v).filter((x): x is string => typeof x === "string");
const only = (allowed: string[]) => (v: unknown) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => allowed.includes(x as string))) : {});

// Fills missing or wrongly typed fields from a blank version of the same thing.
function shape<T extends object>(v: unknown, blank: T): T {
  const o = isObj(v) ? v : {};
  return { ...o, ...Object.fromEntries(Object.entries(blank).map(([k, b]) => [k, typeof o[k] === typeof b && Array.isArray(o[k]) === Array.isArray(b) && o[k] !== null ? o[k] : b])) } as T;
}

function cv(v: unknown): Cv {
  const c = shape(v, EMPTY_CV);
  const place = { id: "", city: "", country: "", from: "", to: "", ongoing: false };
  const rows = <T extends { id: string }>(l: unknown, blank: T) => objects(l).map((x, i) => shape(x, { ...blank, id: `row-${i}` }));
  return {
    ...c,
    work: rows(c.work, { ...place, role: "", employer: "", activities: "" }),
    education: rows(c.education, { ...place, title: "", organisation: "", eqf: "", subjects: "" }),
    extras: rows(c.extras, { id: "", heading: "", title: "", date: "", description: "" }),
    languages: objects(c.languages).map((x) => shape<Cv["languages"][number]>(x, { language: "", listening: "B1", reading: "B1", production: "B1", interaction: "B1", writing: "B1", certificate: "" })),
  };
}

const CLEAN: Record<string, (v: unknown) => unknown> = {
  [STORAGE.saved]: texts,
  [STORAGE.hidden]: texts,
  "hapi.notified": texts,
  [STORAGE.uniMarks]: only(["apply", "no"]),
  [STORAGE.status]: only(["todo", "applied", "accepted", "no"]),
  [STORAGE.plan]: (v) =>
    objects(v)
      .filter((r) => text(r.id) && text(r.item))
      .map((r) => ({
        ...r,
        amount: Math.max(0, Number(r.amount) || 0),
        currency: /^[A-Z]{3}$/.test(text(r.currency)) ? r.currency : "EUR",
        dueDate: text(r.dueDate) || null,
        sponsor: text(r.sponsor),
        status: ["unpaid", "invoiced", "paid"].includes(text(r.status)) ? r.status : "unpaid",
        invoiceId: text(r.invoiceId) || null,
      })),
  [STORAGE.events]: (v) =>
    objects(v)
      .filter((e) => text(e.id) && text(e.title) && /^\d{4}-\d{2}-\d{2}$/.test(text(e.date)) && !Number.isNaN(Date.parse(text(e.date))))
      .map((e) => ({ ...e, note: text(e.note) })),
  [STORAGE.log]: (v) => objects(v).filter((e) => !Number.isNaN(Date.parse(text(e.at)))).map((e) => ({ at: e.at, action: text(e.action), detail: text(e.detail) })),
  "hapi.chat": (v) => objects(v).filter((m) => (m.role === "user" || m.role === "assistant") && text(m.content)),
  [STORAGE.user]: (v) => ({ ...(isObj(v) ? v : {}), name: isObj(v) ? text(v.name) : "" }),
  [STORAGE.coach]: (v) => (isObj(v) && Array.isArray(v.steps) && !Number.isNaN(Date.parse(text(v.createdAt))) ? { ...v, summary: text(v.summary), steps: objects(v.steps) } : null),
  [STORAGE.cv]: cv,
};

export function cleanStored<T>(key: string, value: unknown, fallback: T): T {
  const clean = CLEAN[key];
  if (clean) return clean(value) as T;
  if (fallback === null) return value as T;
  if (typeof value !== typeof fallback || Array.isArray(value) !== Array.isArray(fallback)) return fallback;
  return (Array.isArray(value) ? value.filter((x) => x !== null) : value) as T;
}
