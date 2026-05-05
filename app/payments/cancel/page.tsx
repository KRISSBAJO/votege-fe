import Link from "next/link";

import { SiteHeader } from "@/components/shared/site-header";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
      <SiteHeader />

      <main className="mx-auto flex max-w-[900px] px-4 py-14 sm:px-6 lg:px-8">
        <Panel className="w-full rounded-[34px] text-center">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Checkout cancelled
          </div>
          <h1 className="mt-4 text-4xl font-bold tracking-[-0.06em] text-slate-950">
            Payment flow was cancelled.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-slate-600">
            No problem. You can return to the competition page and choose another
            package when you&apos;re ready.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/competitions">
              <Button>Back to competitions</Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="secondary">Open dashboard</Button>
            </Link>
          </div>
        </Panel>
      </main>
    </div>
  );
}
