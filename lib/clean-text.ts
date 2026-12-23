// For searching: "Zürich" and "zurich" are the same, and so are "Shkencë" and "shkence".
export function plain(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
}

// A first, simple filter for reviews and comments. Whatever slips through can be reported by any student.
const BAD = [
  "fuck", "fucking", "fucker", "shit", "bitch", "cunt", "whore", "slut", "nigger", "nigga", "faggot", "retard", "kys", "kill yourself",
  "kurv", "kurve", "kurva", "bythqir", "bythqire", "pidh", "pidhi", "kar", "kari", "qifsha", "qifsh", "te qifsha", "robt qifsha", "peder", "pederi",
  "hurensohn", "fotze", "schlampe", "arschloch", "wichser", "missgeburt",
];
const RE = new RegExp(`(^|[^a-z])(${BAD.join("|")})(?![a-z])`);

export function hasBadWords(text: string): boolean {
  return RE.test(text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " "));
}
