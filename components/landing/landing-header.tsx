"use client";

import clsx from "clsx";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useOptionalSession } from "@/hooks/use-auth";
import { navLinks } from "./landing-data";
import Image from "next/image";

export function LandingHeader() {
const [isCondensed, setIsCondensed] = useState(false);
const session = useOptionalSession();

useEffect(() => {
const updateHeaderState = () => {
setIsCondensed(window.scrollY > 18);
};

updateHeaderState();
window.addEventListener("scroll", updateHeaderState, { passive: true });

return () => {
  window.removeEventListener("scroll", updateHeaderState);
};

}, []);

return (
<header
className={clsx(
"sticky top-0 z-50 mx-auto max-w-[1440px] px-4 transition-[padding] duration-300 sm:px-6 lg:px-8",
isCondensed ? "pt-3" : "pt-4"
)}
>
<div
className={clsx(
"landing-shell grid grid-cols-[1fr_auto] items-center gap-4 border px-5 backdrop-blur-xl transition-all duration-300 lg:grid-cols-[auto_1fr_auto] lg:px-6",
isCondensed
? "rounded-[26px] border-white/92 bg-white py-3 shadow-[0_24px_60px_rgba(29,33,20,0.12)]"
: "rounded-[30px] border-white/80 bg-white py-4 shadow-[0_18px_48px_rgba(29,33,20,0.08)]"
)}
>
{/* Logo + Brand */} <Link href="/" className="flex min-w-0 items-center gap-3"> <div className="flex items-center justify-center rounded-xl bg-white/60 p-1 backdrop-blur-sm"> <Image
           src="/images/logo.png"
           alt="Votege logo"
           width={80}
           height={80}
           priority
           quality={100}
           className="h-10 w-auto object-contain drop-shadow-[0_2px_8px_rgba(95,103,61,0.25)]"
         /> </div>

      <div className="min-w-0">
        <div className="truncate text-lg font-bold tracking-[-0.04em] text-slate-950">
          Votege
        </div>

        <div
          className={clsx(
            "truncate text-sm text-slate-500 transition-all duration-300",
            isCondensed
              ? "max-w-0 opacity-0 lg:max-w-[220px] lg:opacity-100"
              : "max-w-[220px] opacity-100"
          )}
        >
          Enterprise voting operations
        </div>
      </div>
    </Link>

    {/* Navigation */}
    <nav
      className={clsx(
        "hidden items-center justify-center gap-7 rounded-full border border-black/6 bg-[color:var(--surface-card)]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all duration-300 lg:flex",
        isCondensed ? "px-5 py-2.5" : "px-6 py-3"
      )}
    >
      {navLinks.map((link) => (
        <Link
          key={link.label}
          href={link.href}
          className="landing-nav-link text-sm font-medium text-slate-600 transition-colors hover:text-[var(--brand-text)]"
        >
          {link.label}
        </Link>
      ))}
    </nav>

    {/* CTA */}
    <Link
      href={session.isAuthenticated ? "/dashboard" : "/login"}
      className={clsx(
        "landing-button inline-flex items-center justify-center gap-2 rounded-full bg-[var(--brand)] text-sm font-semibold text-[var(--brand-contrast)] shadow-[0_12px_28px_rgba(var(--brand-rgb),0.24)] transition hover:bg-[var(--brand-hover)]",
        isCondensed ? "px-5 py-2.5" : "px-5 py-3"
      )}
    >
      {session.isAuthenticated ? "Open workspace" : "Sign in"}
      <ArrowRight className="h-4 w-4" />
    </Link>
  </div>
</header>

);
}
