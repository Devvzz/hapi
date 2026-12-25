import type { Lang } from "./i18n";

// Opens the share menu, or copies the link. True only when the link was copied, so the button can say so.
// A link shared from the Albanian version opens in Albanian (see loadLang).
export async function shareLink(path: string, title: string, lang: Lang, text?: string): Promise<boolean> {
  const url = `${window.location.origin}${path}${lang === "en" ? "" : `?lang=${lang}`}`;
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return false;
    }
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false; // closed the share menu, or copying is not allowed
  }
}
