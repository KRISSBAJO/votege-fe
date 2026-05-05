import clsx from "clsx";
import { Reveal } from "./reveal";

type SectionIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  titleClassName?: string;
  descriptionClassName?: string;
};

export function SectionIntro({
  eyebrow,
  title,
  description,
  titleClassName,
  descriptionClassName,
}: SectionIntroProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(320px,0.68fr)] lg:items-end lg:gap-10">
      <Reveal>
        <div className="max-w-4xl">
          <span className="inline-flex rounded-full border border-black/6 bg-white/76 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-text)] shadow-[0_8px_22px_rgba(29,33,20,0.04)]">
            {eyebrow}
          </span>
          <h2
            className={clsx(
              "mt-5 max-w-[12ch] text-[clamp(2.7rem,5vw,4.95rem)] font-bold leading-[0.92]  tracking-[-0.07em] text-slate-950",
              titleClassName,
            )}
          >
            {title}
          </h2>
        </div>
      </Reveal>

      <Reveal delay={0.08}>
        <p
          className={clsx(
            "max-w-xl text-[1.05rem] leading-8 text-slate-600 lg:justify-self-end",
            descriptionClassName,
          )}
        >
          {description}
        </p>
      </Reveal>
    </div>
  );
}
