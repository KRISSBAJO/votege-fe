import { Star } from "lucide-react";
import { testimonials } from "./landing-data";
import { Reveal } from "./reveal";
import { SectionIntro } from "./section-intro";

export function TestimonialsSection() {
  const [featuredReview, ...otherReviews] = testimonials;

  return (
    <section
      id="testimonials"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      <SectionIntro
        eyebrow="Customer proof"
        title="Teams choose Votege when voting operations need one system."
        description="Production programs need operational control, public trust, and reliable publishing. That is where the platform is strongest."
        titleClassName="max-w-[11ch]"
      />

      <div className="mt-10 grid gap-5 xl:grid-cols-[1.08fr_0.92fr]">
        <Reveal delay={0.08}>
          <article className="landing-surface group rounded-[34px] border border-black/6 bg-white/90 p-7 shadow-[0_16px_36px_rgba(29,33,20,0.06)] lg:p-8">
            <div className="flex items-center gap-1 text-[#D1A74A]">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} className="h-5 w-5 fill-current" />
              ))}
            </div>

            <blockquote className="mt-6 max-w-4xl text-[clamp(2.2rem,4vw,4rem)] font-bold leading-[1.04] tracking-[-0.06em] text-slate-950">
              &ldquo;{featuredReview.quote}&rdquo;
            </blockquote>

            <div className="mt-8 border-t border-black/6 pt-6">
              <div className="text-lg font-bold text-slate-950">
                {featuredReview.name}
              </div>
              <div className="text-sm text-slate-500">{featuredReview.role}</div>
            </div>
          </article>
        </Reveal>

        <div className="grid auto-rows-fr gap-4">
          {otherReviews.map((item, index) => (
            <Reveal
              key={item.name}
              delay={0.14 + index * 0.06}
              className="h-full"
            >
              <article className="landing-surface group flex h-full flex-col rounded-[30px] border border-black/6 bg-white/88 p-6 shadow-[0_14px_34px_rgba(29,33,20,0.06)]">
                <div className="flex items-center gap-1 text-[#D1A74A]">
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <Star key={starIndex} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-5 text-base leading-8 text-slate-600">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="mt-6">
                  <div className="font-bold text-slate-950">{item.name}</div>
                  <div className="text-sm text-slate-500">{item.role}</div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
