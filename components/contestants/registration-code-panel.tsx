"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Copy, ExternalLink, QrCode, Ticket } from "lucide-react";

import type {
  ContestantDetail,
  ContestantRegistrationCode,
} from "@/lib/api/contracts";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";

function getCodeStatusCopy(
  registrationCode: ContestantRegistrationCode,
  profile: ContestantDetail,
) {
  if (profile.status !== "APPROVED") {
    return "Codes are issued after the contestant profile is approved.";
  }

  switch (registrationCode.status) {
    case "NOT_ISSUED":
      return "The organizer has not issued a private registration code for this contestant yet.";
    case "REVOKED":
      return "This code has been revoked and will no longer verify in partner apps.";
    case "EXPIRED":
      return "This code expired and must be reissued before it can be used again.";
    case "EXHAUSTED":
      return "This code reached its redemption limit and can no longer be used.";
    default:
      return "Use this private code in connected apps to verify eligibility or unlock live-event access.";
  }
}

export function RegistrationCodePanel({
  profile,
  registrationCode,
  isLoading,
  onCopyMessage,
}: {
  profile?: ContestantDetail | null;
  registrationCode?: ContestantRegistrationCode | null;
  isLoading?: boolean;
  onCopyMessage?: (message: string) => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function buildQr() {
      if (!registrationCode?.qrValue) {
        setQrDataUrl(null);
        return;
      }

      try {
        const nextUrl = await QRCode.toDataURL(registrationCode.qrValue, {
          margin: 1,
          width: 360,
          color: {
            dark: "#1F2C16",
            light: "#F8F6EF",
          },
        });

        if (!isCancelled) {
          setQrDataUrl(nextUrl);
        }
      } catch {
        if (!isCancelled) {
          setQrDataUrl(null);
        }
      }
    }

    void buildQr();

    return () => {
      isCancelled = true;
    };
  }, [registrationCode?.qrValue]);

  const handleCopyCode = async () => {
    if (!registrationCode?.code) {
      return;
    }

    await navigator.clipboard.writeText(registrationCode.code);
    onCopyMessage?.("Registration code copied.");
  };

  if (!profile) {
    return (
      <Panel className="rounded-[28px]">
        <EmptyState
          title="No contestant profile selected"
          description="Choose one of your live contestant profiles to view its private registration access code."
        />
      </Panel>
    );
  }

  if (isLoading || !registrationCode) {
    return (
      <Panel className="rounded-[28px]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
          Access code
        </div>
        <div className="mt-3 text-sm text-slate-500">
          Loading registration access details...
        </div>
      </Panel>
    );
  }

  const hasLiveCode = !!registrationCode.code && registrationCode.status === "ISSUED";

  return (
    <div className="space-y-6">
      <Panel className="rounded-[28px]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
              Registration access
            </div>
            <h3 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
              Private verification code
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
              {getCodeStatusCopy(registrationCode, profile)}
            </p>
          </div>
          <StatusBadge value={registrationCode.status} />
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_280px]">
          <div className="space-y-4">
            <div className="rounded-[24px] border border-black/6 bg-[#F8F6EF] px-4 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Registration code
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="rounded-[18px] bg-slate-950 px-4 py-3 text-lg font-semibold tracking-[0.18em] text-white">
                  {registrationCode.code || "Not issued yet"}
                </div>
                <Button
                  variant="secondary"
                  onClick={() => void handleCopyCode()}
                  disabled={!registrationCode.code}
                >
                  <Copy className="h-4 w-4" />
                  Copy code
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Max redemptions
                </div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {registrationCode.maxRedemptions}
                </div>
              </div>
              <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Remaining
                </div>
                <div className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  {registrationCode.remainingRedemptions}
                </div>
              </div>
              <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Issued
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-950">
                  {registrationCode.issuedAt
                    ? formatDate(registrationCode.issuedAt)
                    : "Not issued"}
                </div>
              </div>
              <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Expires
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-950">
                  {registrationCode.expiresAt
                    ? formatDate(registrationCode.expiresAt)
                    : "No expiry"}
                </div>
              </div>
            </div>

            <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Ticket className="h-4 w-4 text-[#5F673D]" />
                How this works
              </div>
              <div className="mt-3 space-y-2 text-sm leading-7 text-slate-600">
                <p>1. The organizer approves your contestant profile and issues a private code.</p>
                <p>2. You share that code with a connected app such as a live-event ticketing system.</p>
                <p>3. The partner app verifies the code with Votege before allowing access.</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-[24px] border border-black/6 bg-[#F8F6EF] px-4 py-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <QrCode className="h-4 w-4 text-[#5F673D]" />
                Scan-ready QR
              </div>
              <div className="mt-4 overflow-hidden rounded-[22px] border border-black/6 bg-white p-4">
                {hasLiveCode && qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt={`${profile.displayName} registration code QR`}
                    className="mx-auto w-full max-w-[220px]"
                  />
                ) : (
                  <div className="flex min-h-[220px] items-center justify-center px-4 text-center text-sm text-slate-500">
                    A QR version will appear once an active registration code has been issued.
                  </div>
                )}
              </div>
            </div>

            <Link href={`/competitions/${profile.competitionId}`}>
              <Button variant="secondary" className="w-full justify-between">
                Open competition page
                <ExternalLink className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </Panel>

      <Panel className="rounded-[28px]">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
          <CheckCircle2 className="h-4 w-4 text-[#5F673D]" />
          Redemption history
        </div>
        <div className="mt-5 space-y-3">
          {registrationCode.recentRedemptions.length ? (
            registrationCode.recentRedemptions.map((redemption) => (
              <div
                key={redemption.id}
                className="rounded-[22px] border border-black/6 bg-[#F8F6EF] px-4 py-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-950">
                      {redemption.externalApp || "Partner integration"}
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      {redemption.externalReference || "No external reference"}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-slate-950">
                    {formatDate(redemption.createdAt)}
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <div>Ticket: {redemption.externalTicketId || "Not supplied"}</div>
                  <div>User: {redemption.externalUserId || "Not supplied"}</div>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              title="No partner redemption activity yet"
              description="Once a connected app verifies and redeems this code, the recent activity will appear here."
            />
          )}
        </div>
      </Panel>
    </div>
  );
}
