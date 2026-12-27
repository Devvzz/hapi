export type Question = { text: string; title?: string; yes: string; no?: string; danger?: boolean };
type Asker = (q: Question) => Promise<boolean>;

let asker: Asker | null = null;

// The dialog in the page layout registers itself here, so any code can ask a question.
export function setAsker(a: Asker | null) {
  asker = a;
}

// Asks in Hapi's own dialog. Without "no" it only tells something. Escape and a click outside count as no.
export function ask(q: Question): Promise<boolean> {
  return asker ? asker(q) : Promise.resolve(window.confirm(q.text));
}
