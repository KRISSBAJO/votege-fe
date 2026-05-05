import Image from "next/image";
import { steps } from "./landing-data";
import { Reveal } from "./reveal";
import { SectionIntro } from "./section-intro";

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      <SectionIntro
        eyebrow="Workflow"
        title="Operational workflow from setup to certified results."
        description="Structured administration, controlled approvals, public voting, and governed publishing in one process."
        titleClassName="max-w-[11ch]"
      />

      <div className="mt-10 grid gap-5 xl:grid-cols-[0.84fr_1.16fr]">
        <Reveal delay={0.08} className="h-full">
          <article className="landing-surface group h-full rounded-[34px] bg-[var(--brand-panel)] p-6 text-[var(--brand-contrast)] shadow-[0_18px_40px_rgba(var(--brand-rgb),0.16)] lg:p-8">
            <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-white/72">
              Workflow overview
            </div>
            <h3 className="mt-4 max-w-[12ch] text-4xl font-bold leading-[0.95] tracking-[-0.06em] text-[var(--brand-contrast)] lg:text-5xl">
              Program operations from entry approval to result release.
            </h3>
            <p className="mt-5 max-w-xl text-base leading-8 text-white/74">
              Teams configure the program, review entries, process votes, and
              publish final standings within one governed operating flow.
            </p>

            <div className="landing-surface-soft mt-8 rounded-[28px] border border-white/12 bg-white/8 p-4">
              <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70">
                <span className="rounded-full bg-white/12 px-3 py-1 text-white">
                  Votege
                </span>
                <span>Flow preview</span>
              </div>
              <div className="landing-media mt-4 overflow-hidden rounded-[24px] bg-white/10">
                <div className="relative aspect-[1.15/1]">
                  <Image
                    src="/images/voting/how-it-works-phone.png"
                    alt="Voting flow mobile preview"
                    fill
                    sizes="(min-width: 1280px) 28vw, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                ["Governed", "Controlled operational steps"],
                ["Auditable", "Traceable result handling"],
                ["Scalable", "Built for public traffic"],
              ].map(([title, text]) => (
                <div
                  key={title}
                  className="landing-chip rounded-[20px] bg-white/10 px-4 py-4"
                >
                  <div className="text-sm font-semibold text-white">{title}</div>
                  <div className="mt-2 text-sm leading-6 text-white/72">{text}</div>
                </div>
              ))}
            </div>
          </article>
        </Reveal>

        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2">
          {steps.map((step, index) => (
            <Reveal
              key={step.step}
              delay={0.14 + index * 0.06}
              className="h-full"
            >
              <article className="landing-surface group flex h-full flex-col rounded-[30px] border border-black/6 bg-white/90 p-6 shadow-[0_14px_34px_rgba(29,33,20,0.06)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-4xl font-bold tracking-[-0.06em] text-[var(--brand-text)]">
                    {step.step}
                  </div>
                  <span className="landing-chip rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    {step.tag}
                  </span>
                </div>
                <h3 className="mt-6 max-w-[14ch] text-3xl font-bold leading-[0.98] tracking-[-0.05em] text-slate-950">
                  {step.title}
                </h3>
                <p className="mt-4 text-sm leading-8 text-slate-600">
                  {step.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
