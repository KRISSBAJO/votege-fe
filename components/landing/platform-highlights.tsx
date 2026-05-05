import Image from "next/image";
import { platformCards } from "./landing-data";
import { Reveal } from "./reveal";
import { SectionIntro } from "./section-intro";

export function PlatformHighlights() {
  return (
    <section
      id="features"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      <SectionIntro
        eyebrow="Platform highlights"
        title="Enterprise modules for every stage of voting operations."
        description="Votege brings contestant intake, audience voting, adjudication, payments, and reporting into one operational platform."
        titleClassName="max-w-[10ch]"
      />

      <div className="mt-10 grid gap-5 xl:grid-cols-[1.06fr_0.94fr]">
        <Reveal delay={0.08} className="h-full">
          <article className="landing-surface group h-full rounded-[34px] border border-black/6 bg-white/90 p-6 shadow-[0_14px_34px_rgba(29,33,20,0.06)] lg:p-8">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(320px,0.9fr)] lg:items-center lg:gap-10">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-text)]">
                  Platform overview
                </div>
                <h3 className="mt-3 max-w-[11ch] text-[clamp(2.4rem,4vw,4.4rem)] font-bold leading-[0.92] tracking-[-0.07em] text-slate-950">
                  One platform for public voting, adjudication, and oversight.
                </h3>
                <p className="mt-5 max-w-xl text-base leading-8 text-slate-600">
                  Support operational teams with a consistent application layer
                  across public traffic and internal review workflows.
                </p>

                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  <div className="landing-chip rounded-[20px] bg-[var(--brand-soft)] px-4 py-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                      Deployment
                    </div>
                    <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                      Cloud
                    </div>
                  </div>
                  <div className="landing-chip rounded-[20px] bg-[var(--brand)] px-4 py-4 text-[var(--brand-contrast)]">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
                      Control
                    </div>
                    <div className="mt-2 text-xl font-bold tracking-[-0.05em]">
                      Centralized
                    </div>
                  </div>
                </div>
              </div>

              <div className="landing-surface-soft rounded-[30px] border border-black/6 bg-[var(--brand-soft)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]">
                <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  <span className="rounded-full bg-[var(--brand)] px-3 py-1 text-[var(--brand-contrast)]">
                    Votege
                  </span>
                  <span>Preview</span>
                </div>
                <div className="landing-media mt-4 overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                  <div className="relative aspect-[1.18/0.96]">
                    <Image
                      src="/images/voting/featured-contestants.png"
                      alt="Contestant overview preview"
                      fill
                      sizes="(min-width: 1280px) 34vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </article>
        </Reveal>

        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2">
          {platformCards.map((item, index) => {
            const Icon = item.icon;

            return (
              <Reveal
                key={item.title}
                delay={0.14 + index * 0.06}
                className="h-full"
              >
                <article className="landing-surface group flex h-full flex-col rounded-[30px] border border-black/6 bg-white/90 p-6 shadow-[0_14px_34px_rgba(29,33,20,0.06)]">
                  <div className="landing-icon-badge flex h-12 w-12 items-center justify-center rounded-[18px] bg-[var(--brand)] text-[var(--brand-contrast)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-2xl font-bold tracking-[-0.04em] text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-8 text-slate-600">
                    {item.text}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
