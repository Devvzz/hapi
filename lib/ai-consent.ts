import { DEMO_KEY } from "./demo";
import { tr } from "./i18n";

export const AI_OK_KEY = "hapi.aiOk";

// Asks once per device before anything is sent to the AI. Demo data is made up, so it needs no question.
export function aiAllowed(): boolean {
  try {
    if (window.localStorage.getItem(DEMO_KEY) === "true" || window.localStorage.getItem(AI_OK_KEY) === "1") return true;
    if (!window.confirm(tr("privacy.aiQuestion"))) return false;
    window.localStorage.setItem(AI_OK_KEY, "1");
    return true;
  } catch {
    return window.confirm(tr("privacy.aiQuestion"));
  }
}
