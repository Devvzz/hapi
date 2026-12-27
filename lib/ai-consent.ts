import { ask } from "./ask";
import { DEMO_KEY } from "./demo";
import { tr } from "./i18n";

export const AI_OK_KEY = "hapi.aiOk";

// Asks once per device before anything is sent to the AI. Demo data is made up, so it needs no question.
export async function aiAllowed(): Promise<boolean> {
  try {
    if (window.localStorage.getItem(DEMO_KEY) === "true" || window.localStorage.getItem(AI_OK_KEY) === "1") return true;
  } catch {}
  if (!(await ask({ title: tr("ask.aiTitle"), text: tr("privacy.aiQuestion"), yes: tr("ask.aiYes"), no: tr("ask.notNow") }))) return false;
  try {
    window.localStorage.setItem(AI_OK_KEY, "1");
  } catch {}
  return true;
}
