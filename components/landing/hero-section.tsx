import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "./reveal";

function DeckCard({
  className,
  children,
  delay = 0,
}: {
  className?: string;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className={clsx("h-full", className)}>
      <article
        className="landing-surface group h-full rounded-[30px] border border-black/5 bg-[var(--surface-card)] p-4 shadow-[0_18px_40px_rgba(29,33,20,0.06)] lg:p-5"
      >
        {children}
      </article>
    </Reveal>
  );
}

function DeckMeta({ meta }: { meta?: string }) {
  if (!meta) {
    return null;
  }

  return (
    <div className="flex justify-end text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">
      <span>{meta}</span>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 pb-18 pt-8 sm:px-6 lg:px-8 lg:pb-26 lg:pt-10">
      <Reveal>
        <div className="text-center">
          <h1 className="mx-auto mt-5 max-w-4xl text-5xl font-bold tracking-[-0.095em] text-slate-950 sm:text-6xl lg:text-[5.6rem]">
            Votege
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
            Enterprise software for contestant onboarding, audience voting,
            adjudication, payments, and results publishing.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/competitions"
              className="landing-button inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-6 py-4 text-sm font-semibold text-[var(--brand-contrast)] transition hover:bg-[var(--brand-hover)]"
            >
              Browse live competitions
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="landing-button inline-flex items-center gap-2 rounded-full border border-black/6 bg-white/76 px-6 py-4 text-sm font-semibold text-slate-900 transition hover:bg-white"
            >
              Open operator workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-600">
            {[
              ["150+", "Programs"],
              ["2.4M", "Votes processed"],
              ["98%", "Verified sessions"],
            ].map(([value, label]) => (
              <div
                key={label}
                className="landing-chip inline-flex items-center gap-3 rounded-full border border-black/6 bg-white/66 px-4 py-2 shadow-[0_10px_24px_rgba(29,33,20,0.04)]"
              >
                <span className="font-bold tracking-[-0.03em] text-slate-950">
                  {value}
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.08}>
        <div className="landing-shell relative mt-12 overflow-hidden rounded-[42px] border border-black/6 bg-[linear-gradient(180deg,rgba(var(--brand-rgb),0.18)_0%,rgba(var(--brand-rgb),0.12)_100%)] p-4 shadow-[0_18px_42px_rgba(29,33,20,0.08)] sm:p-6 lg:p-8">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.35),transparent_70%)]" />
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-text)]">
            <span>Application overview</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="landing-chip rounded-full bg-white/60 px-3 py-1">
                Registration
              </span>
              <span className="landing-chip rounded-full bg-white/60 px-3 py-1">
                Voting
              </span>
              <span className="landing-chip rounded-full bg-white/60 px-3 py-1">
                Results
              </span>
            </div>
          </div>

          <div className="relative mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:auto-rows-[78px]">
            <DeckCard
              className="md:row-span-2 lg:col-start-1 lg:row-start-1 lg:col-span-3 lg:row-span-6"
              delay={0.12}
            >
              <DeckMeta meta="Verification" />
              <div className="landing-media mt-4 overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                <div className="relative aspect-[0.82/1.08]">
                  <Image
                    src="/images/voting/security-trust.png"
                    alt="Security and trust module preview"
                    fill
                    priority
                    sizes="(min-width: 1024px) 22vw, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="mt-4 rounded-[20px] bg-[var(--brand-soft)] px-4 py-4">
                <div className="text-sm font-bold tracking-[-0.03em] text-slate-950">
                  Identity and risk controls
                </div>
                <div className="mt-2 text-sm leading-7 text-slate-500">
                  Verification, fraud screening, and session review.
                </div>
              </div>
            </DeckCard>

            <DeckCard
              className="lg:col-start-4 lg:row-start-1 lg:col-span-4 lg:row-span-4"
              delay={0.16}
            >
              <div className="h-full">
                <div className="relative h-full min-h-[290px] overflow-hidden rounded-[26px] border border-black/6 bg-[linear-gradient(180deg,rgba(var(--brand-rgb),0.08)_0%,rgba(var(--brand-rgb),0.18)_100%)]">
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.5),transparent_42%),linear-gradient(90deg,transparent_0%,transparent_calc(100%_-_1px),rgba(15,23,42,0.05)_calc(100%_-_1px)),linear-gradient(180deg,transparent_0%,transparent_calc(100%_-_1px),rgba(15,23,42,0.05)_calc(100%_-_1px))] bg-[length:100%_100%,12.5%_100%,100%_20%]" />

                  <div className="absolute inset-x-6 bottom-6 flex items-end gap-2">
                    {[14, 24, 20, 30, 26, 40, 34, 48, 56, 68].map((height, index) => (
                      <div
                        key={index}
                        className="min-w-0 flex-1 rounded-t-[12px] bg-[linear-gradient(180deg,rgba(var(--brand-rgb),0.3),rgba(var(--brand-rgb),0.68))] shadow-[0_10px_18px_rgba(var(--brand-rgb),0.16)]"
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>

                  <svg
                    viewBox="0 0 520 300"
                    className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)]"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="platformTrendFill" x1="0%" x2="0%" y1="0%" y2="100%">
                        <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
                      </linearGradient>
                      <filter id="platformTrendGlow">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    <path
                      d="M16 252 L60 238 L106 230 L152 214 L198 222 L244 188 L290 176 L336 154 L382 132 L430 98 L462 78 L486 66 L486 300 L16 300 Z"
                      fill="url(#platformTrendFill)"
                    />
                    <polyline
                      points="16,252 60,238 106,230 152,214 198,222 244,188 290,176 336,154 382,132 430,98 462,78 486,66"
                      fill="none"
                      stroke="var(--brand)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter="url(#platformTrendGlow)"
                    />
                    {[
                      [60, 238],
                      [152, 214],
                      [244, 188],
                      [336, 154],
                      [430, 98],
                      [486, 66],
                    ].map(([cx, cy], index) => (
                      <g key={index}>
                        <circle cx={cx} cy={cy} r="8" fill="rgba(255,255,255,0.88)" />
                        <circle cx={cx} cy={cy} r="4.5" fill="var(--brand)" />
                      </g>
                    ))}
                  </svg>
                </div>
              </div>
            </DeckCard>

            <DeckCard
              className="lg:col-start-8 lg:row-start-1 lg:col-span-5 lg:row-span-4"
              delay={0.2}
            >
              <DeckMeta meta="Workflow" />
              <div className="mt-4 grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-text)]">
                    Operations console
                  </div>
                  <div className="mt-3 text-3xl font-bold leading-[0.95] tracking-[-0.06em] text-slate-950">
                    Voting, review, and adjudication in one workflow.
                  </div>
                  <p className="mt-4 text-sm leading-7 text-slate-500">
                    Unified controls for public voting and back-office approval.
                  </p>
                </div>

                <div className="landing-media overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                  <div className="relative aspect-[1.18/0.92]">
                    <Image
                      src="/images/voting/how-it-works-phone.png"
                      alt="Mobile voting flow preview"
                      fill
                      sizes="(min-width: 1024px) 28vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </DeckCard>

            <DeckCard
              className="md:col-span-2 lg:col-start-4 lg:row-start-5 lg:col-span-5 lg:row-span-2"
              delay={0.24}
            >
              <div className="h-full">
                <div className="relative h-full overflow-hidden rounded-[24px] border border-black/6 bg-[linear-gradient(180deg,rgba(var(--brand-rgb),0.18)_0%,rgba(var(--brand-rgb),0.08)_100%)] p-3">
                  <div className="absolute inset-x-3 top-3 z-10 flex flex-wrap gap-1.5">
                    {[
                      { label: "Voters", value: "25K+", tone: "soft" },
                      { label: "Votes", value: "2.4M", tone: "brand" },
                      { label: "Trust", value: "98%", tone: "soft" },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={clsx(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 shadow-[0_10px_20px_rgba(29,33,20,0.06)]",
                          item.tone === "brand"
                            ? "bg-[var(--brand)] text-[var(--brand-contrast)]"
                            : "bg-white/90 text-slate-950",
                        )}
                      >
                        <span
                          className={clsx(
                            "text-[8px] font-semibold uppercase tracking-[0.18em]",
                            item.tone === "brand" ? "text-white/72" : "text-slate-500",
                          )}
                        >
                          {item.label}
                        </span>
                        <span className="text-[11px] font-bold tracking-[-0.03em]">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  <svg
                    viewBox="0 0 420 160"
                    className="mt-8 h-[7.2rem] w-full"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="pulseArea" x1="0%" x2="0%" y1="0%" y2="100%">
                        <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {[32, 96, 160, 224, 288, 352].map((x) => (
                      <line
                        key={`v-${x}`}
                        x1={x}
                        x2={x}
                        y1={14}
                        y2={146}
                        stroke="rgba(15,23,42,0.06)"
                      />
                    ))}
                    {[28, 64, 100, 136].map((y) => (
                      <line
                        key={`h-${y}`}
                        x1={14}
                        x2={406}
                        y1={y}
                        y2={y}
                        stroke="rgba(15,23,42,0.06)"
                      />
                    ))}

                    <path
                      d="M18 124 L58 118 L98 110 L138 98 L178 102 L218 82 L258 88 L298 64 L338 54 L378 42 L406 36 L406 146 L18 146 Z"
                      fill="url(#pulseArea)"
                    />

                    <polyline
                      points="18,124 58,118 98,110 138,98 178,102 218,82 258,88 298,64 338,54 378,42 406,36"
                      fill="none"
                      stroke="rgba(var(--brand-rgb),0.42)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {[
                      { x: 42, high: 122, low: 84, open: 108, close: 94 },
                      { x: 86, high: 114, low: 76, open: 100, close: 86 },
                      { x: 130, high: 106, low: 72, open: 92, close: 78 },
                      { x: 174, high: 116, low: 86, open: 108, close: 94 },
                      { x: 218, high: 92, low: 58, open: 82, close: 68 },
                      { x: 262, high: 96, low: 66, open: 74, close: 82 },
                      { x: 306, high: 78, low: 42, open: 68, close: 52 },
                      { x: 350, high: 66, low: 34, open: 58, close: 40 },
                    ].map((point, index) => {
                      const rising = point.close < point.open;
                      const bodyY = Math.min(point.open, point.close);
                      const bodyHeight = Math.max(10, Math.abs(point.close - point.open));

                      return (
                        <g key={index}>
                          <line
                            x1={point.x}
                            x2={point.x}
                            y1={point.high}
                            y2={point.low}
                            stroke="rgba(var(--brand-rgb),0.72)"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                          <rect
                            x={point.x - 9}
                            y={bodyY}
                            width={18}
                            height={bodyHeight}
                            rx={5}
                            fill={
                              rising
                                ? "rgba(var(--brand-rgb),0.86)"
                                : "rgba(var(--brand-rgb),0.24)"
                            }
                            stroke="rgba(var(--brand-rgb),0.9)"
                            strokeWidth="1.4"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </DeckCard>

            <DeckCard
              className="md:col-span-2 lg:col-start-1 lg:row-start-7 lg:col-span-5 lg:row-span-4"
              delay={0.28}
            >
              <DeckMeta meta="Profiles" />
              <div className="mt-4 grid gap-5 lg:grid-cols-[0.88fr_1.12fr] lg:items-center">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-text)]">
                    Contestant profiles
                  </div>
                  <div className="mt-3 text-4xl font-bold leading-[0.95] tracking-[-0.06em] text-slate-950">
                    Branded public pages for every entry.
                  </div>
                  <p className="mt-4 text-base leading-8 text-slate-500">
                    Structured profiles, category data, and direct voting links.
                  </p>
                </div>

                <div className="landing-media overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                  <div className="relative aspect-[1.16/0.96]">
                    <Image
                      src="/images/voting/featured-contestants.png"
                      alt="Contestant spotlight card preview"
                      fill
                      sizes="(min-width: 1024px) 30vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </DeckCard>

            <DeckCard
              className="lg:col-start-6 lg:row-start-7 lg:col-span-3 lg:row-span-4"
              delay={0.32}
            >
              <div className="h-full">
                <div className="relative h-full overflow-hidden rounded-[24px] border border-black/6 bg-[linear-gradient(180deg,var(--brand-soft)_0%,rgba(var(--brand-rgb),0.08)_100%)] p-4">
                  <div className="text-4xl font-bold leading-[0.95] tracking-[-0.06em] text-slate-950">
                    Result movement,
                    <br />
                    audit-ready.
                  </div>

                  <svg
                    viewBox="0 0 320 180"
                    className="mt-5 h-44 w-full"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {[40, 80, 120, 160].map((y) => (
                      <line
                        key={`rh-${y}`}
                        x1={12}
                        x2={308}
                        y1={y}
                        y2={y}
                        stroke="rgba(15,23,42,0.06)"
                      />
                    ))}

                    {[44, 92, 140, 188, 236, 284].map((x) => (
                      <line
                        key={`rv-${x}`}
                        x1={x}
                        x2={x}
                        y1={20}
                        y2={164}
                        stroke="rgba(15,23,42,0.05)"
                      />
                    ))}

                    <polyline
                      points="18,138 56,118 94,126 132,92 170,104 208,78 246,64 302,48"
                      fill="none"
                      stroke="rgba(var(--brand-rgb),0.34)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {[
                      { x: 30, y: 148, h: 20 },
                      { x: 66, y: 124, h: 44 },
                      { x: 102, y: 136, h: 32 },
                      { x: 138, y: 96, h: 72 },
                      { x: 174, y: 110, h: 58 },
                      { x: 210, y: 84, h: 84 },
                      { x: 246, y: 118, h: 50 },
                      { x: 282, y: 74, h: 94 },
                    ].map((bar, index) => (
                      <rect
                        key={index}
                        x={bar.x}
                        y={bar.y}
                        width={24}
                        height={bar.h}
                        rx={6}
                        fill={
                          index === 3 || index === 5 || index === 7
                            ? "rgba(var(--brand-rgb),0.84)"
                            : "rgba(var(--brand-rgb),0.48)"
                        }
                      />
                    ))}
                  </svg>
                </div>
              </div>
            </DeckCard>

            <DeckCard
              className="lg:col-start-9 lg:row-start-5 lg:col-span-4 lg:row-span-4"
              delay={0.36}
            >
              <DeckMeta meta="Public voting" />
              <div className="mt-3 grid gap-4 lg:grid-cols-[0.86fr_1.14fr] lg:items-start">
                <div className="landing-media overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                  <div className="relative aspect-[0.98/1.08]">
                    <Image
                      src="/images/voting/live-results.png"
                      alt="Live results preview"
                      fill
                      sizes="(min-width: 1024px) 22vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-text)]">
                    Platform statement
                  </div>
                  <div className="mt-2.5 text-[1.9rem] font-bold leading-[0.96] tracking-[-0.07em] text-slate-950">
                    Enterprise-grade voting for public competitions.
                  </div>
                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    Designed for control, trust, scale, and high-traffic public
                    voting programs.
                  </p>
                </div>
              </div>
            </DeckCard>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
