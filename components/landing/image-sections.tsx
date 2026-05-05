import { sections } from "./landing-data";
import { SectionBlock } from "./section-block";
import { SectionIntro } from "./section-intro";

export function ImageSections() {
  return (
    <section
      id="modules"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      <SectionIntro
        eyebrow="Product modules"
        title="Core application modules designed for real event operations."
        description="Each module is framed as a production screen with clearer hierarchy, stronger media framing, and concise operational copy."
        titleClassName="max-w-[12ch]"
      />

      <div className="landing-shell mt-10 rounded-[40px] border border-black/6 bg-[linear-gradient(180deg,rgba(var(--brand-rgb),0.18)_0%,rgba(var(--brand-rgb),0.12)_100%)] p-5 shadow-[0_18px_42px_rgba(29,33,20,0.06)] sm:p-7 lg:p-9">
        <div className="space-y-6">
          {sections.map((section, index) => (
            <SectionBlock key={section.title} {...section} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
