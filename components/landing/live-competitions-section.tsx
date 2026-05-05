"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";

import { competitionsApi } from "@/lib/api";
import { CompetitionCard } from "@/components/competitions/competition-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Reveal } from "./reveal";
import { SectionIntro } from "./section-intro";

export function LiveCompetitionsSection() {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const competitionsQuery = useQuery({
    queryKey: ["competitions", "landing", deferredSearch],
      queryFn: () =>
        competitionsApi.list({
          search: deferredSearch || undefined,
          take: 8,
        }),
    staleTime: 30_000,
  });

  return (
    <section
      id="live-competitions"
      className="mx-auto max-w-[1440px] px-4 py-18 sm:px-6 lg:px-8 lg:py-24"
    >
      <SectionIntro
        eyebrow="Live competitions"
        title="Discover public competitions powered by Votege."
        description="Explore how different programs leverage the platform for their public voting needs, and get inspired to create your own."
        titleClassName="max-w-[14ch]"
      />

      <Reveal delay={0.08}>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="w-full max-w-md">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, slug, or program..."
              aria-label="Search live competitions"
            />
          </div>

          <Link href="/competitions">
            <Button variant="secondary">
              Browse all competitions
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {competitionsQuery.isLoading
          ? Array.from({ length: 3 }).map((_, index) => (
              <Panel
                key={index}
                className="animate-pulse space-y-5 rounded-[30px] bg-white/65"
              >
                <div className="h-5 w-32 rounded-full bg-slate-200" />
                <div className="h-10 w-3/4 rounded-2xl bg-slate-200" />
                <div className="space-y-3">
                  <div className="h-4 rounded-full bg-slate-100" />
                  <div className="h-4 w-5/6 rounded-full bg-slate-100" />
                </div>
              </Panel>
            ))
          : null}

        {!competitionsQuery.isLoading &&
        competitionsQuery.data?.items?.length ? (
          competitionsQuery.data.items.map((competition, index) => (
            <Reveal key={competition.id} delay={0.04 * index}>
              <CompetitionCard
                competition={competition}
                href={`/competitions/${competition.id}`}
                imagePriority={index < 2}
              />
            </Reveal>
          ))
        ) : null}
      </div>

      {!competitionsQuery.isLoading &&
      !competitionsQuery.data?.items?.length ? (
        <div className="mt-8">
          <EmptyState
            title="No public competitions are visible yet"
            description="Create a competition in the dashboard and set its visibility to public or unlisted to have it appear here."
            action={
              <Link href="/dashboard/competitions">
                <Button>Create the first competition</Button>
              </Link>
            }
          />
        </div>
      ) : null}
    </section>
  );
}
