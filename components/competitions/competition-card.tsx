import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { CompetitionSummary } from "@/lib/api/contracts";
import { cn, formatDate, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";

type CompetitionCardProps = {
  competition: CompetitionSummary;
  href: string;
  ctaLabel?: string;
  className?: string;
  imagePriority?: boolean;
  footer?: ReactNode;
};

export function CompetitionCard({
  competition,
  href,
  ctaLabel = "View details",
  className,
  imagePriority = false,
  footer,
}: CompetitionCardProps) {
  const imageUrl = competition.bannerImageUrl || competition.thumbnailUrl || null;

  return (
    <article
      className={cn(
        "h-full overflow-hidden rounded-[24px] border border-black/6 bg-[#FCFBF8] p-3 shadow-[0_10px_28px_rgba(29,33,20,0.05)] sm:p-3.5",
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-[18px] border border-black/5">
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
          <StatusBadge
            value={competition.status}
            className="bg-white/90 text-[10px] text-slate-900"
          />
          <div className="rounded-full bg-black/28 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/92 backdrop-blur-sm">
            {competition.currency} · {competition.timezone}
          </div>
        </div>

        {imageUrl ? (
          <div className="relative aspect-[1.55/1] overflow-hidden rounded-[18px]">
            <Image
              src={imageUrl}
              alt={competition.title}
              fill
              priority={imagePriority}
              sizes="(min-width: 1536px) 18vw, (min-width: 1280px) 22vw, (min-width: 768px) 42vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.02),rgba(17,24,39,0.08)_38%,rgba(17,24,39,0.78)_100%)]" />
            <div className="absolute inset-x-0 bottom-0 z-10 p-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/72">
                {competition.visibility} · {competition.resultsVisibility.replaceAll("_", " ")}
              </div>
              <h3 className="font-display mt-2 line-clamp-2 text-[1.35rem] font-bold leading-[0.94] tracking-[-0.05em] text-white">
                {competition.title}
              </h3>
            </div>
          </div>
        ) : (
          <div className="relative aspect-[1.55/1] overflow-hidden rounded-[18px] bg-[linear-gradient(135deg,#6A7450_0%,#8E8154_100%)] p-3">
            <div className="flex h-full flex-col justify-end">
              <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/14 text-base font-semibold text-white backdrop-blur-sm">
                {getInitials(competition.title)}
              </div>
              <div className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/72">
                {competition.visibility} · {competition.resultsVisibility.replaceAll("_", " ")}
              </div>
              <h3 className="font-display mt-2 line-clamp-2 text-[1.35rem] font-bold leading-[0.94] tracking-[-0.05em] text-white">
                {competition.title}
              </h3>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 px-0.5">
        <p className="line-clamp-2 text-[13px] leading-6 text-slate-600">
          {competition.shortDescription ||
            "A polished public competition space ready for discovery, registration, and live voting."}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 rounded-[18px] bg-[#F6F3EB] p-3 text-[11px] text-slate-500">
        <div className="min-w-0">
          <div>Registration</div>
          <div className="mt-1 line-clamp-2 font-semibold text-slate-900">
            {competition.registrationMode.replaceAll("_", " ")}
          </div>
        </div>
        <div className="min-w-0">
          <div>Voting</div>
          <div className="mt-1 line-clamp-2 font-semibold text-slate-900">
            {competition.votingMode.replaceAll("_", " ")}
          </div>
        </div>
        <div className="min-w-0">
          <div>Updated</div>
          <div className="mt-1 font-semibold text-slate-900">
            {formatDate(competition.updatedAt)}
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[#F8F5EE] px-3 py-2.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Public page
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Open the full competition view
            </div>
          </div>
          <Link href={href} className="shrink-0">
            <Button className="px-4 py-2.5">
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        {footer ? <div>{footer}</div> : null}
      </div>
    </article>
  );
}
