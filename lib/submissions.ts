// Entries sent in by companies, universities and students (see supabase/submissions.sql).
// They never appear on their own: each one is checked against its official page first. No name, email or account is sent.

export const SENDERS = ["company", "university", "organisation", "student"] as const;
export const KINDS = ["opportunity", "event", "programme", "correction"] as const;
export const DETAILS_MAX = 1500;

export type Submission = {
  sender: (typeof SENDERS)[number];
  kind: (typeof KINDS)[number];
  organisation: string;
  title: string;
  link: string;
  deadline: string;
  details: string;
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// "example.com/call" becomes a full web address. Anything that is not one gives null.
export function webAddress(text: string): string | null {
  const t = text.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname) && u.href.length <= 500 ? u.href : null;
  } catch {
    return null;
  }
}

export type Problem = "organisation" | "title" | "link";

export function firstProblem(s: Submission): Problem | null {
  if (s.organisation.trim().length < 2) return "organisation";
  if (s.title.trim().length < 3) return "title";
  return webAddress(s.link) ? null : "link";
}

export async function sendSubmission(s: Submission, lang: string): Promise<boolean> {
  const link = webAddress(s.link);
  if (!url || !key || !link) return false;
  try {
    const res = await fetch(`${url}/rest/v1/submissions`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        sender: s.sender,
        kind: s.kind,
        organisation: s.organisation.trim().slice(0, 120),
        title: s.title.trim().slice(0, 160),
        link,
        deadline: s.deadline || null,
        details: s.details.trim().slice(0, DETAILS_MAX) || null,
        lang,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
