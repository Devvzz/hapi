"use client";

import { storeApp } from "@/lib/in-app";
import { tr } from "@/lib/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { EMPTY_PREMIUM, STORAGE } from "@/lib/profile";
import { useStored } from "@/lib/storage";
import { AccountMenu } from "./account-menu";
import { LangSwitch } from "./lang-root";
import { Logo } from "./logo";

const icon = (d: ReactNode) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const LINKS: { href: string; label: string; icon: ReactNode; premium?: boolean }[] = [
  { href: "/profile", get label() { return tr("nav.profile"); }, icon: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>) },
  { href: "/universities", get label() { return tr("common.universities"); }, icon: icon(<><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2.5 9 2.5 12 0v-5" /></>) },
  { href: "/opportunities", get label() { return tr("common.opportunities"); }, icon: icon(<><path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z" /></>) },
  { href: "/calendar", get label() { return tr("nav.calendar"); }, premium: true, icon: icon(<><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>) },
  { href: "/plan", get label() { return tr("nav.plan"); }, icon: icon(<><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18M16 15h2" /></>) },
  { href: "/cv", label: "CV", premium: true, icon: icon(<><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></>) },
  { href: "/about", get label() { return tr("nav.about"); }, icon: icon(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>) },
];

function Dock({ path }: { path: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [premium] = useStored(STORAGE.premium, EMPTY_PREMIUM);
  // In the store apps Premium pages only show for students who have it; the iPhone app has its own bar for the main pages.
  const app = storeApp();
  const links = LINKS.filter((l) => !app || (l.premium ? premium.status === "ACTIVE" : app !== "ios"));
  // On narrow screens the dock scrolls; keep the current page in view.
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && box.current && box.current.scrollWidth > box.current.clientWidth) {
      box.current.scrollTo({ left: el.offsetLeft - box.current.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
    }
  }, [path]);
  if (links.length === 0) return null;
  return (
    <div ref={box} className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-full border border-slate-200 bg-white p-1 [scrollbar-width:none]">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            title={l.label}
            className={`group relative flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium xl:px-3.5 transition-all duration-300 ${
 active
 ? "bg-slate-900 text-white "
 : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
 }`}
          >
            <span className={`transition-all duration-300 ${active ? "text-white" : "text-slate-500 group-hover:-translate-y-px group-hover:text-teal-700"}`}>{l.icon}</span>
            <span className={active ? "" : "lg:max-xl:sr-only"}>{l.label}</span>
            {l.premium && (
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-label={tr("common.premium")} className={active ? "text-[#ffd56b]" : "text-[#ff6b3d]"}>
                <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
              </svg>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function PremiumButton({ active }: { active: boolean }) {
  return (
    <Link
      href="/premium"
      className={`premium-btn relative inline-flex shrink-0 items-center gap-2 overflow-hidden rounded-full px-3 py-2.5 text-sm sm:px-5 font-semibold text-white transition-transform duration-300 hover:scale-[1.04] ${
 active ? "ring-2 ring-amber-300" : ""
 }`}
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="relative ">
        <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
      </svg>
      <span className="relative max-sm:sr-only">{tr("common.premium")}</span>
    </Link>
  );
}

export function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-[#f7f5f0eb] backdrop-blur-md print:hidden">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 lg:flex-nowrap">
        <Link href="/" className="shrink-0" aria-label={tr("nav.hapiHome")}>
          <Logo size={30} />
        </Link>
        <div className="order-3 w-full min-w-0 lg:order-none lg:w-auto lg:flex-1">
          <div className="flex lg:justify-center">
            <Dock path={path} />
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-3 lg:ml-0">
          {!storeApp() && <PremiumButton active={path === "/premium"} />}
          <LangSwitch />
          <AccountMenu />
        </div>
      </nav>
    </header>
  );
}
