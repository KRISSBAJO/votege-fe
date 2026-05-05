import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";

export function CTASection() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="landing-shell rounded-[40px] border border-black/6 bg-[linear-gradient(180deg,rgba(var(--brand-rgb),0.18)_0%,rgba(var(--brand-rgb),0.12)_100%)] p-5 shadow-[0_18px_42px_rgba(29,33,20,0.06)] sm:p-7 lg:p-8">
        <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr] xl:items-center">
          <Reveal delay={0.08}>
            <div className="landing-surface group rounded-[34px] border border-black/6 bg-white/90 p-6 shadow-[0_16px_36px_rgba(29,33,20,0.06)] lg:p-8">
              <span className="inline-flex rounded-full bg-[var(--brand)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--brand-contrast)]">
                Enterprise deployment
              </span>
              <h2 className="mt-5 max-w-[13ch] text-4xl font-bold leading-[0.96] tracking-[-0.06em] text-slate-950 sm:text-5xl">
                Deploy Votege across registration, voting, scoring, and reporting.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-8 text-slate-600">
                Standardize entrant intake, public voting, judge review, payment
                flows, and result publishing with one application layer.
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <Link
                  href="#contact"
                  className="landing-button inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-6 py-4 text-sm font-semibold text-[var(--brand-contrast)] transition hover:bg-[var(--brand-hover)]"
                >
                  Book enterprise demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="#modules"
                  className="landing-button inline-flex rounded-full border border-black/8 bg-[var(--brand-soft)] px-6 py-4 text-sm font-semibold text-slate-700"
                >
                  Review modules
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
            <Reveal delay={0.14} className="h-full">
              <article className="landing-surface group flex h-full flex-col rounded-[30px] border border-black/6 bg-white/90 p-4 shadow-[0_14px_34px_rgba(29,33,20,0.06)]">
                <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  <span className="rounded-full bg-[var(--brand)] px-3 py-1 text-[var(--brand-contrast)]">
                    Votege
                  </span>
                  <span>Results</span>
                </div>
                <div className="landing-media mt-4 overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                  <div className="relative aspect-[1.08/1.04]">
                    <Image
                      src="/images/voting/cta-celebration.png"
                      alt="Winner reveal preview"
                      fill
                      sizes="(min-width: 768px) 28vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
                <div className="landing-chip mt-4 rounded-[20px] bg-[var(--brand-soft)] px-4 py-4">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Audience confidence
                  </div>
                  <div className="mt-2 text-3xl font-bold tracking-[-0.05em] text-slate-950">
                    98%
                  </div>
                </div>
              </article>
            </Reveal>

            <Reveal delay={0.2} className="h-full">
              <article className="landing-surface group flex h-full flex-col rounded-[30px] border border-black/6 bg-white/90 p-4 shadow-[0_14px_34px_rgba(29,33,20,0.06)]">
                <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  <span className="rounded-full bg-[var(--brand)] px-3 py-1 text-[var(--brand-contrast)]">
                    Votege
                  </span>
                  <span>Profiles</span>
                </div>
                <div className="landing-media mt-4 overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                  <div className="relative aspect-[1.08/1.04]">
                    <Image
                      src="/images/voting/contestant-profile.png"
                      alt="Contestant profile component preview"
                      fill
                      sizes="(min-width: 768px) 28vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="landing-chip rounded-[18px] bg-[var(--brand-soft)] px-4 py-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                      Setup
                    </div>
                    <div className="mt-2 text-2xl font-bold tracking-[-0.04em] text-slate-950">
                      10m
                    </div>
                  </div>
                  <div className="landing-chip rounded-[18px] bg-[var(--brand)] px-4 py-4 text-[var(--brand-contrast)]">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
                      Share lift
                    </div>
                    <div className="mt-2 text-2xl font-bold tracking-[-0.04em]">
                      4.8x
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
