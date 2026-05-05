import clsx from "clsx";
import Image from "next/image";
import { Reveal } from "./reveal";

type SectionBlockProps = {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  metrics: Array<{
    label: string;
    value: string;
  }>;
  reverse?: boolean;
  layout?: "wide";
  index?: number;
};

export function SectionBlock({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  metrics,
  reverse,
  layout,
  index = 0,
}: SectionBlockProps) {
  const moduleNumber = String(index + 1).padStart(2, "0");

  return (
    <Reveal delay={0.08 + index * 0.05}>
      <article className="landing-surface group rounded-[36px] border border-black/6 bg-white/92 p-6 shadow-[0_16px_36px_rgba(29,33,20,0.07)] lg:p-8">
        <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
          <span className="rounded-full bg-[var(--brand)] px-3 py-1 text-[var(--brand-contrast)]">
            Votege
          </span>
          <span className="text-slate-400">Module {moduleNumber}</span>
        </div>

        <div
          className={clsx(
            "mt-6 grid items-center gap-8 lg:gap-10",
            reverse
              ? "lg:grid-cols-[1.04fr_0.96fr]"
              : "lg:grid-cols-[0.96fr_1.04fr]",
          )}
        >
          <div className={clsx(reverse && "lg:order-2")}>
            <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--brand-text)]">
              {eyebrow}
            </div>
            <h3 className="mt-4 max-w-[11ch] text-[clamp(2.3rem,4vw,4.2rem)] font-bold leading-[0.92] tracking-[-0.07em] text-slate-950">
              {title}
            </h3>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-600">
              {description}
            </p>

            <div className="mt-7 grid max-w-lg gap-3 sm:grid-cols-2">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="landing-chip rounded-[22px] bg-[var(--brand-soft)] px-4 py-4"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                    {metric.label}
                  </div>
                  <div className="mt-2 text-3xl font-bold tracking-[-0.05em] text-slate-950">
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={clsx(reverse && "lg:order-1")}>
            <div className="landing-surface-soft rounded-[30px] border border-black/6 bg-[var(--brand-soft)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
              <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                <span>Preview</span>
                <span>Frame {moduleNumber}</span>
              </div>

              <div className="landing-media mt-4 overflow-hidden rounded-[24px] bg-[var(--surface-muted)]">
                <div
                  className={clsx(
                    "relative",
                    layout === "wide" ? "aspect-[1.45/0.92]" : "aspect-[1.22/1]",
                  )}
                >
                  <Image
                    src={image}
                    alt={imageAlt}
                    fill
                    sizes="(min-width: 1024px) 42vw, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="landing-surface-soft mt-4 flex items-center justify-between gap-4 rounded-[20px] bg-white/70 px-4 py-4">
                <div className="space-y-2">
                  <div className="h-2 w-24 rounded-full bg-[rgba(var(--brand-rgb),0.18)]" />
                  <div className="h-2 w-16 rounded-full bg-[rgba(var(--brand-rgb),0.6)]" />
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  Production module
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </Reveal>
  );
}
