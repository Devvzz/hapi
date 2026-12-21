"use client";

import { Fragment, type ReactNode } from "react";
import { message, tr, type Key, type Values } from "@/lib/i18n";

type Wrap = (content: ReactNode) => ReactNode;
type RichValues = Record<string, ReactNode | Wrap>;

function fill(text: string, values: RichValues): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/<(\w+)>([\s\S]*?)<\/\1>|\{(\w+)\}/g)) {
    out.push(text.slice(last, m.index));
    const value = values[m[1] ?? m[3]];
    if (m[1]) out.push(typeof value === "function" ? value(fill(m[2], values)) : m[2]);
    else out.push(typeof value === "function" ? null : value);
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out.map((part, i) => <Fragment key={i}>{part}</Fragment>);
}

// Like tr(), for texts with links or styled words in them: "Fill in <link>your profile</link> first."
export function trx(key: Key, values: RichValues): ReactNode {
  return fill(message(key), values);
}

// A translated text that server-rendered pages can use.
export function T({ k, values }: { k: Key; values?: Values }) {
  return tr(k, values);
}
