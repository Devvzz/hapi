"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AccountMenu } from "./account-menu";
import { LangSwitch } from "./lang-root";
import { Logo } from "./logo";

const LINKS: { href: string; label: string; extra?: boolean }[] = [
  { href: "/profile", get label() { return tr("nav.profile"); } },
  { href: "/universities", get label() { return tr("common.universities"); } },
  { href: "/opportunities", get label() { return tr("common.opportunities"); } },
  { href: "/calendar", get label() { return tr("nav.calendar"); }, extra: true },
  { href: "/plan", get label() { return tr("nav.plan"); } },
  { href: "/coach", get label() { return tr("nav.coach"); }, extra: true },
  { href: "/cv", label: "CV", extra: true },
  { href: "/about", get label() { return tr("nav.about"); } },
];

function Dock({ path }: { path: string }) {
  const box = useRef<HTMLDivElement>(null);
  // The iPhone app has its own bar for the main pages, so only the extra ones show here.
  const links = LINKS.filter((l) => l.extra || storeApp() !== "ios");
  // On narrow screens the dock scrolls; keep the current page in view.
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && box.current && box.current.scrollWidth > box.current.clientWidth) {
      box.current.scrollTo({ left: el.offsetLeft - box.current.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
    }
  }, [path]);
  if (links.length === 0) return null;
  return (
    <div ref={box} className="flex min-w-0 items-center gap-6 overflow-x-auto [scrollbar-width:none] xl:gap-7">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap border-b-[3px] py-1.5 ${active ? "border-teal-700 font-bold text-slate-900" : "border-transparent text-slate-700 hover:border-slate-300 hover:text-slate-900"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}

export function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-[#ffffff] print:hidden">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 lg:flex-nowrap">
        <Link href="/" className="shrink-0" aria-label={tr("nav.hapiHome")}>
          <Logo size={30} />
        </Link>
        <div className="order-3 w-full min-w-0 lg:order-none lg:w-auto lg:flex-1">
          <div className="flex lg:justify-start lg:pl-6">
            <Dock path={path} />
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-3 lg:ml-0">
          <LangSwitch />
          <AccountMenu />
        </div>
      </nav>
    </header>
  );
}
