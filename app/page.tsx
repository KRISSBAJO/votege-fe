import { CTASection } from "@/components/landing/cta-section";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { LiveCompetitionsSection } from "@/components/landing/live-competitions-section";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorks } from "@/components/landing/how-it-works";
import { ImageSections } from "@/components/landing/image-sections";
import { PlatformHighlights } from "@/components/landing/platform-highlights";
import { TestimonialsSection } from "@/components/landing/testimonials-section";

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden text-slate-950">
      <div className="landing-drift pointer-events-none absolute inset-x-0 top-0 -z-10 h-[46rem] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.58),transparent_36%),radial-gradient(circle_at_15%_22%,rgba(var(--brand-rgb),0.10),transparent_20%),radial-gradient(circle_at_85%_18%,rgba(var(--brand-rgb),0.08),transparent_18%)]" />
      <div className="landing-drift landing-drift-delayed pointer-events-none absolute inset-x-0 top-[42rem] -z-10 h-[110rem] bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.25)_12%,transparent_28%,rgba(var(--brand-rgb),0.03)_62%,transparent_100%)]" />
      <LandingHeader />
      <HeroSection />
      <LiveCompetitionsSection />
      <PlatformHighlights />
      <HowItWorks />
      <ImageSections />
      <TestimonialsSection />
      <CTASection />
      <LandingFooter />
    </main>
  );
}
