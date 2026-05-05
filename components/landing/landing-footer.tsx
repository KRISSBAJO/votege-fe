import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { navLinks } from "./landing-data";
import { Reveal } from "./reveal";

export function LandingFooter() {
  return (
    <footer
      id="contact"
      className="mx-auto mt-12 max-w-[1440px] px-4 pb-12 sm:px-6 lg:px-8"
    >
      <Reveal>
        <div className="landing-shell overflow-hidden rounded-[36px] border border-white/70 bg-white/92 shadow-[0_24px_80px_rgba(18,24,12,0.08)] backdrop-blur-xl">
          <div className="grid gap-0 lg:grid-cols-[1.15fr_0.85fr_0.95fr]">
            <div className="border-b border-black/5 p-7 sm:p-8 lg:border-b-0 lg:border-r">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] ring-1 ring-black/5">
                  <Image
                    src="/images/logo.png"
                    alt="Votege logo"
                    width={32}
                    height={32}
                    quality={100}
                    className="h-8 w-auto object-contain"
                  />
                </div>

                <div className="min-w-0">
                  <div className="text-base font-semibold tracking-[-0.03em] text-slate-950">
                    Votege
                  </div>
                  <div className="text-sm text-slate-500">
                    Enterprise voting platform
                  </div>
                </div>
              </div>

              <p className="mt-6 max-w-md text-[15px] leading-8 text-slate-600">
                Votege is built for pageants, talent competitions, awards,
                and public voting programs that need credibility, operational
                control, and scalable infrastructure.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[rgba(var(--brand-rgb),0.18)] bg-[rgba(var(--brand-rgb),0.08)] px-4 py-2 text-sm font-medium text-[var(--brand-text)]">
                <ShieldCheck className="h-4 w-4" />
                Built for trust, scale, and governance
              </div>
            </div>

            <div className="border-b border-black/5 p-7 sm:p-8 lg:border-b-0 lg:border-r">
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                Navigation
              </div>

              <div className="mt-5 flex flex-col gap-3">
                {navLinks.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="group inline-flex w-fit items-center gap-2 text-sm font-medium text-slate-700 transition-colors hover:text-[var(--brand-text)]"
                  >
                    <span>{link.label}</span>
                    <span className="h-1 w-1 rounded-full bg-[var(--brand-text)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="p-7 sm:p-8">
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                Start the conversation
              </div>

              <div className="mt-5 rounded-[30px] border border-black/6 bg-[linear-gradient(180deg,var(--surface-card)_0%,var(--brand-soft)_100%)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                <h3 className="max-w-sm text-[28px] font-semibold leading-[1.05] tracking-[-0.05em] text-slate-950">
                  Ready to modernize voting operations?
                </h3>

                <p className="mt-4 max-w-sm text-sm leading-7 text-slate-600">
                  Bring entrant management, public voting, adjudication,
                  payments, and reporting into one refined enterprise workflow.
                </p>

                <Link
                  href="mailto:hello@votege.app?subject=Enterprise%20demo"
                  className="landing-button mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-[var(--brand-contrast)] shadow-[0_14px_30px_rgba(var(--brand-rgb),0.22)] transition hover:bg-[var(--brand-hover)]"
                >
                  hello@votege.app
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-black/5 px-7 py-5 text-sm text-slate-500 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
            <p>© 2026 Votege. Enterprise voting operations platform.</p>

            <div className="flex flex-wrap gap-5">
              <Link href="#features" className="transition-colors hover:text-[var(--brand-text)]">
                Platform
              </Link>
              <Link href="#modules" className="transition-colors hover:text-[var(--brand-text)]">
                Modules
              </Link>
              <Link
                href="#testimonials"
                className="transition-colors hover:text-[var(--brand-text)]"
              >
                Proof
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </footer>
  );
}
