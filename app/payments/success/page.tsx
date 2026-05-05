import Link from "next/link";

import { SiteHeader } from "@/components/shared/site-header";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#E9E6D6_0%,#F8F6EF_42%,#FAF8F2_100%)]">
      <SiteHeader />

      <main className="mx-auto flex max-w-[900px] px-4 py-14 sm:px-6 lg:px-8">
        <Panel className="w-full rounded-[34px] text-center">
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Payment success
          </div>
          <h1 className="mt-4 text-4xl font-bold tracking-[-0.06em] text-slate-950">
            Checkout completed.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-slate-600">
            The backend will reconcile the transaction and credit the vote wallet
            through its fulfillment worker. You can return to the dashboard or the
            competition page to confirm the updated balance.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard">
              <Button>Open dashboard</Button>
            </Link>
            <Link href="/competitions">
              <Button variant="secondary">Back to competitions</Button>
            </Link>
          </div>
        </Panel>
      </main>
    </div>
  );
}
