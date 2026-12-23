// Anonymous feedback (see supabase/feedback.sql): rating, text, page and language. No user id, name or email is sent.

export type Rating = "good" | "ok" | "bad";
export const FEEDBACK_MAX = 1000;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const feedbackEnabled = Boolean(url && key);

export async function sendFeedback(rating: Rating, body: string, page: string, lang: string): Promise<boolean> {
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url}/rest/v1/app_feedback`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ rating, body: body.trim().slice(0, FEEDBACK_MAX) || null, page: page.slice(0, 80), lang }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
