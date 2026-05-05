import {
  BarChart3,
  Gavel,
  Share2,
  ShieldCheck,
  Smartphone,
  Trophy,
  Users,
  Vote,
  Wallet,
} from "lucide-react";

export const navLinks = [
  { label: "Live", href: "#live-competitions" },
  { label: "Platform", href: "#features" },
  { label: "Workflow", href: "#how-it-works" },
  { label: "Modules", href: "#modules" },
  { label: "Proof", href: "#testimonials" },
];

export const stats = [
  { label: "Voters reached", value: "25K+", icon: Users },
  { label: "Competitions launched", value: "150+", icon: Trophy },
  { label: "Votes processed", value: "2.4M", icon: Vote },
  { label: "Verified sessions", value: "98%", icon: ShieldCheck },
];

export const features = [
  {
    title: "Secure audience voting",
    description:
      "Verification, device checks, and moderation controls protect trust without hurting the experience.",
    icon: ShieldCheck,
  },
  {
    title: "Paid and free vote flows",
    description:
      "Run free campaigns, monetized boosts, or hybrid packages in one consistent interface.",
    icon: Wallet,
  },
  {
    title: "Contestant share engines",
    description:
      "Give each contestant a page built to convert traffic from WhatsApp, Instagram, and more.",
    icon: Share2,
  },
  {
    title: "Live result storytelling",
    description:
      "Make rankings, judge weight, and winner moments feel clear, credible, and event-ready.",
    icon: BarChart3,
  },
];

export const platformCards = [
  {
    icon: Vote,
    title: "Flexible vote rules",
    text: "Free voting, paid voting, one-person rules, category limits, and hybrid formats without visual clutter.",
  },
  {
    icon: Gavel,
    title: "Judge scoring",
    text: "Weighted criteria, judge assignment, and combined result logic for talent shows, awards, and pageants.",
  },
  {
    icon: Smartphone,
    title: "Mobile-first journeys",
    text: "Clean screens for registration, public voting, contestant discovery, and social sharing on any device.",
  },
  {
    icon: BarChart3,
    title: "Live analytics",
    text: "Track views, suspicious activity, share performance, and ranking changes from one central view.",
  },
];

export const steps = [
  {
    step: "01",
    tag: "Setup",
    title: "Configure the program",
    description:
      "Define categories, schedules, publishing rules, vote packages, and adjudication logic from one workspace.",
  },
  {
    step: "02",
    tag: "Review",
    title: "Approve entries",
    description:
      "Review entrants, publish controlled profile pages, and prepare public-facing records before voting opens.",
  },
  {
    step: "03",
    tag: "Voting",
    title: "Open public voting",
    description:
      "Process verified votes, enable paid support where required, and keep the voting journey clear for the audience.",
  },
  {
    step: "04",
    tag: "Publish",
    title: "Release certified results",
    description:
      "Monitor risk signals, apply weighted judging, and publish final standings with an auditable result flow.",
  },
];

export const sections = [
  {
    eyebrow: "Contestant profiles",
    title: "Branded profile pages for every approved entrant.",
    description:
      "Give each entrant a controlled public page with structured media, profile details, and direct vote actions.",
    image: "/images/voting/contestant-profile.png",
    imageAlt: "A contestant profile page for a voting platform.",
    metrics: [
      { label: "Share uplift", value: "4.8x" },
      { label: "Time to publish", value: "10 min" },
    ],
    layout: "wide" as const,
  },
  {
    eyebrow: "Verification",
    title: "Verification controls for public voting and risk review.",
    description:
      "Support identity prompts, fraud checks, and session review without overwhelming the public-facing flow.",
    image: "/images/voting/security-trust.png",
    imageAlt: "A security and trust interface for verified voting.",
    metrics: [
      { label: "Risk review", value: "24/7" },
      { label: "Verified sessions", value: "98%" },
    ],
    reverse: true,
  },
  {
    eyebrow: "Paid support",
    title: "Payment flows for paid vote packages and support tiers.",
    description:
      "Offer paid voting or support packages with clear package selection, pricing, and confirmation states.",
    image: "/images/voting/contestants.png",
    imageAlt: "A clean paid support flow for purchasing votes.",
    metrics: [
      { label: "Package types", value: "6" },
      { label: "Conversion", value: "31%" },
    ],
  },
  {
    eyebrow: "Social sharing",
    title: "Distribution tools for contestant-led audience growth.",
    description:
      "Provide share-ready campaign links and channel-friendly assets that help contestants activate their own audience.",
    image: "/images/voting/social-sharing.png",
    imageAlt: "A social sharing flow for contestants promoting their campaign.",
    metrics: [
      { label: "Channels", value: "8+" },
      { label: "CTR", value: "12.4%" },
    ],
    reverse: true,
  },
  {
    eyebrow: "Results room",
    title: "Live leaderboards and event-ready result publishing.",
    description:
      "Publish live standings, hidden ranks, or final winner boards with a consistent operational view.",
    image: "/images/voting/live-results.png",
    imageAlt: "A live results board for a competition.",
    metrics: [
      { label: "Refresh", value: "Live" },
      { label: "Viewer time", value: "18m" },
    ],
    layout: "wide" as const,
  },
  {
    eyebrow: "Judging",
    title: "Weighted scoring for judges, panels, and combined results.",
    description:
      "Configure scoring criteria, weighted panels, and audience overlays within one consistent scoring model.",
    image: "/images/voting/judges-panel.png",
    imageAlt: "A judging interface with weighted scoring for competitions.",
    metrics: [
      { label: "Score layers", value: "3" },
      { label: "Criteria", value: "Custom" },
    ],
    reverse: true,
  },
];

export const testimonials = [
  {
    name: "Adebisi A.",
    role: "Event Organizer",
    quote:
      "Votege gave us one operating layer for approvals, voting, and final publishing. That reduced manual coordination immediately.",
  },
  {
    name: "Miriam T.",
    role: "Pageant Coordinator",
    quote:
      "We needed paid votes, judge weighting, and public trust in one product. Votege delivered all three in a single workflow.",
  },
  {
    name: "Kelvin O.",
    role: "Talent Competition Director",
    quote:
      "The platform helped us standardize contestant pages, public voting, and live reporting without stitching multiple tools together.",
  },
];
