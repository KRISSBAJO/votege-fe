"use client";

import { useEffect, useMemo, useState } from "react";
import { Code2, Copy, KeyRound, Link2, ShieldCheck, Webhook } from "lucide-react";

import type {
  CompetitionIntegrationApiKey,
  CompetitionIntegrationApiKeyCreated,
  CompetitionIntegrationSettings,
  CompetitionIntegrationWebhook,
  CompetitionIntegrationWebhookCreated,
} from "@/lib/api/contracts";
import { buildApiUrl } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { formatDate } from "@/lib/utils";

const WEBHOOK_EVENT_OPTIONS = [
  "contestant.approved",
  "contestant.registration_code.issued",
  "contestant.registration_code.redeemed",
  "contestant.registration_code.revoked",
] as const;

type EditableWebhookDraft = {
  name: string;
  url: string;
  isActive: boolean;
  rotateSecret: boolean;
  events: string[];
};

function createWebhookDraft(
  webhook: CompetitionIntegrationWebhook,
): EditableWebhookDraft {
  return {
    name: webhook.name,
    url: webhook.url,
    isActive: webhook.isActive,
    rotateSecret: false,
    events: webhook.events,
  };
}

function DeveloperCodeBlock({
  label,
  caption,
  snippet,
  onCopy,
  copyLabel,
}: {
  label: string;
  caption: string;
  snippet: string;
  onCopy: () => void;
  copyLabel: string;
}) {
  return (
    <div className="overflow-hidden rounded-[22px] border border-white/8 bg-slate-950 shadow-[0_18px_40px_rgba(15,23,42,0.28)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/8 bg-[rgba(255,255,255,0.03)] px-4 py-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/72">
            {label}
          </div>
          <div className="mt-1 text-xs leading-6 text-slate-300">{caption}</div>
        </div>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition hover:border-[rgba(var(--brand-rgb),0.42)] hover:bg-[rgba(var(--brand-rgb),0.18)]"
        >
          <Copy className="h-3.5 w-3.5" />
          {copyLabel}
        </button>
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap break-all px-4 py-4 text-[12px] leading-6 text-slate-200">
        <code>{snippet}</code>
      </pre>
    </div>
  );
}

export function IntegrationAccessPanel({
  settings,
  apiKeys,
  webhooks,
  isLoading,
  onSaveSettings,
  onCreateApiKey,
  onRevokeApiKey,
  onCreateWebhook,
  onUpdateWebhook,
  onDeleteWebhook,
}: {
  settings?: CompetitionIntegrationSettings | null;
  apiKeys?: CompetitionIntegrationApiKey[];
  webhooks?: CompetitionIntegrationWebhook[];
  isLoading?: boolean;
  onSaveSettings: (payload: {
    issueRegistrationCodes: boolean;
    registrationCodeMaxRedemptions: number;
    registrationCodeExpiresInDays: number | null;
  }) => void;
  onCreateApiKey: (payload: {
    name: string;
    expiresAt?: string;
  }) => Promise<CompetitionIntegrationApiKeyCreated | null>;
  onRevokeApiKey: (apiKeyId: string) => void;
  onCreateWebhook: (payload: {
    name: string;
    url: string;
    events: string[];
    isActive: boolean;
  }) => Promise<CompetitionIntegrationWebhookCreated | null>;
  onUpdateWebhook: (
    webhookId: string,
    payload: {
      name?: string;
      url?: string;
      events?: string[];
      isActive?: boolean;
      secret?: string;
    },
  ) => Promise<CompetitionIntegrationWebhookCreated | null>;
  onDeleteWebhook: (webhookId: string) => void;
}) {
  const [issueRegistrationCodes, setIssueRegistrationCodes] = useState(false);
  const [registrationCodeMaxRedemptions, setRegistrationCodeMaxRedemptions] =
    useState(1);
  const [registrationCodeExpiresInDays, setRegistrationCodeExpiresInDays] =
    useState("");

  const [apiKeyName, setApiKeyName] = useState("");
  const [apiKeyExpiresAt, setApiKeyExpiresAt] = useState("");
  const [freshApiKey, setFreshApiKey] =
    useState<CompetitionIntegrationApiKeyCreated | null>(null);

  const [webhookName, setWebhookName] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookEvents, setWebhookEvents] = useState<string[]>([
    "contestant.registration_code.redeemed",
  ]);
  const [webhookDrafts, setWebhookDrafts] = useState<
    Record<string, EditableWebhookDraft>
  >({});
  const [freshWebhookSecret, setFreshWebhookSecret] = useState<{
    id: string;
    secret: string;
  } | null>(null);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("policy");

  useEffect(() => {
    if (!settings) {
      return;
    }

    setIssueRegistrationCodes(settings.issueRegistrationCodes);
    setRegistrationCodeMaxRedemptions(settings.registrationCodeMaxRedemptions);
    setRegistrationCodeExpiresInDays(
      settings.registrationCodeExpiresInDays?.toString() ?? "",
    );
  }, [settings]);

  useEffect(() => {
    setWebhookDrafts((current) => {
      const next: Record<string, EditableWebhookDraft> = {};

      for (const webhook of webhooks ?? []) {
        next[webhook.id] = current[webhook.id] ?? createWebhookDraft(webhook);
      }

      return next;
    });
  }, [webhooks]);

  const activeApiKeyCount = useMemo(
    () => apiKeys?.filter((item) => !item.revokedAt).length ?? 0,
    [apiKeys],
  );

  const verifyEndpoint = useMemo(() => {
    if (!settings?.competitionId) {
      return "";
    }

    return buildApiUrl(
      `/integrations/competitions/${settings.competitionId}/registration-codes/verify`,
    );
  }, [settings?.competitionId]);

  const redeemEndpoint = useMemo(() => {
    if (!settings?.competitionId) {
      return "";
    }

    return buildApiUrl(
      `/integrations/competitions/${settings.competitionId}/registration-codes/redeem`,
    );
  }, [settings?.competitionId]);

  const verifyCurl = useMemo(
    () =>
      `curl -X POST "${verifyEndpoint}" \\\n  -H "x-votege-api-key: vtg_live_your_partner_key" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "code": "CAMP-3FA2B9-61D4C7"\n  }'`,
    [verifyEndpoint],
  );

  const redeemCurl = useMemo(
    () =>
      `curl -X POST "${redeemEndpoint}" \\\n  -H "x-votege-api-key: vtg_live_your_partner_key" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "code": "CAMP-3FA2B9-61D4C7",\n    "externalApp": "Gather Plux",\n    "externalReference": "gpx-ticket-attempt-001",\n    "externalUserId": "user_12345",\n    "externalTicketId": "ticket_98765"\n  }'`,
    [redeemEndpoint],
  );

  const handleCopyText = async (value: string, item: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedItem(item);
    window.setTimeout(() => {
      setCopiedItem((current) => (current === item ? null : current));
    }, 1600);
  };

  const toggleWebhookEvent = (
    value: string,
    target: "create" | { webhookId: string },
  ) => {
    if (target === "create") {
      setWebhookEvents((current) =>
        current.includes(value)
          ? current.filter((item) => item !== value)
          : [...current, value],
      );
      return;
    }

    setWebhookDrafts((current) => {
      const draft = current[target.webhookId];

      if (!draft) {
        return current;
      }

      return {
        ...current,
        [target.webhookId]: {
          ...draft,
          events: draft.events.includes(value)
            ? draft.events.filter((item) => item !== value)
            : [...draft.events, value],
        },
      };
    });
  };

  if (isLoading && !settings) {
    return (
      <Panel className="rounded-[30px]">
        <div className="text-sm text-slate-500">
          Loading integration access settings...
        </div>
      </Panel>
    );
  }

  return (
    <Panel className="rounded-[30px]">
      <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
        Integration access
      </div>
      <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
        Registration codes, partner keys, and webhook delivery
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
        Use private contestant registration codes to verify eligibility in other
        apps such as Gather Plux. Partner API keys verify or redeem codes, while
        webhooks keep external systems in sync.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Code issuance
          </div>
          <div className="mt-2 text-xl font-bold tracking-[-0.05em] text-slate-950">
            {settings?.issueRegistrationCodes ? "Automatic" : "Manual"}
          </div>
        </div>
        <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Active keys
          </div>
          <div className="mt-2 text-xl font-bold tracking-[-0.05em] text-slate-950">
            {activeApiKeyCount}
          </div>
        </div>
        <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Codes issued
          </div>
          <div className="mt-2 text-xl font-bold tracking-[-0.05em] text-slate-950">
            {settings?.issuedCodes ?? 0}
          </div>
        </div>
        <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Redemptions
          </div>
          <div className="mt-2 text-xl font-bold tracking-[-0.05em] text-slate-950">
            {settings?.redeemedCodes ?? 0}
          </div>
        </div>
      </div>

      <WorkspaceTabs
        className="mt-6"
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: "policy",
            label: "Code policy",
            hint: "Automatic issuance, redemption limits, and expiry.",
          },
          {
            value: "keys",
            label: "Partner keys",
            hint: "Create and manage API keys for Gather Plux or other partner apps.",
          },
          {
            value: "webhooks",
            label: "Webhooks",
            hint: "Sync approval, issue, redeem, and revoke events into another system.",
          },
          {
            value: "developer",
            label: "Developer guide",
            hint: "Verify and redeem examples for technical partners.",
          },
        ]}
      />

      <div className="mt-6">
        {activeTab === "policy" ? (
          <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <ShieldCheck className="h-4 w-4 text-[#5F673D]" />
              Registration code policy
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Select
                value={issueRegistrationCodes ? "true" : "false"}
                onChange={(event) =>
                  setIssueRegistrationCodes(event.target.value === "true")
                }
              >
                <option value="true">Auto-issue on approval</option>
                <option value="false">Manual issuance only</option>
              </Select>
              <Input
                type="number"
                min={1}
                max={1000}
                value={registrationCodeMaxRedemptions}
                onChange={(event) =>
                  setRegistrationCodeMaxRedemptions(
                    Number(event.target.value) || 1,
                  )
                }
                placeholder="Max redemptions"
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Input
                type="number"
                min={1}
                max={3650}
                value={registrationCodeExpiresInDays}
                onChange={(event) =>
                  setRegistrationCodeExpiresInDays(event.target.value)
                }
                placeholder="Expiry in days (optional)"
              />
              <Button
                className="justify-center"
                onClick={() =>
                  onSaveSettings({
                    issueRegistrationCodes,
                    registrationCodeMaxRedemptions,
                    registrationCodeExpiresInDays: registrationCodeExpiresInDays
                      ? Number(registrationCodeExpiresInDays)
                      : null,
                  })
                }
              >
                Save policy
              </Button>
            </div>
          </div>
        ) : null}

        {activeTab === "keys" ? (
          <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <KeyRound className="h-4 w-4 text-[#5F673D]" />
              Partner API keys
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Create one key per partner app or scanner. That key authorizes
              only this competition&apos;s code verification and redemption
              endpoints.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(220px,260px)_auto]">
              <Input
                value={apiKeyName}
                onChange={(event) => setApiKeyName(event.target.value)}
                placeholder="Gather Plux production"
              />
              <Input
                type="datetime-local"
                value={apiKeyExpiresAt}
                onChange={(event) => setApiKeyExpiresAt(event.target.value)}
              />
              <Button
                onClick={async () => {
                  try {
                    const created = await onCreateApiKey({
                      name: apiKeyName,
                      expiresAt: apiKeyExpiresAt
                        ? new Date(apiKeyExpiresAt).toISOString()
                        : undefined,
                    });

                    if (created) {
                      setFreshApiKey(created);
                      setApiKeyName("");
                      setApiKeyExpiresAt("");
                    }
                  } catch {
                    return;
                  }
                }}
                disabled={!apiKeyName.trim()}
              >
                Create key
              </Button>
            </div>

            {freshApiKey ? (
              <div className="mt-4 rounded-[20px] border border-[rgba(var(--brand-rgb),0.16)] bg-[var(--brand-soft)] px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-text)]">
                      Copy this now
                    </div>
                    <div className="mt-1 text-sm leading-6 text-slate-600">
                      Votege only shows the full raw key once. Store it in
                      Gather Plux or your partner app before you leave.
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    className="shrink-0"
                    onClick={() =>
                      void handleCopyText(
                        freshApiKey.rawApiKey,
                        "fresh-partner-key",
                      )
                    }
                  >
                    <Copy className="h-4 w-4" />
                    {copiedItem === "fresh-partner-key" ? "Copied" : "Copy key"}
                  </Button>
                </div>
                <div className="mt-3 break-all rounded-[16px] bg-slate-950 px-4 py-3 text-sm font-semibold text-white">
                  {freshApiKey.rawApiKey}
                </div>
              </div>
            ) : null}

            <div className="mt-5 space-y-3">
              {apiKeys?.length ? (
                apiKeys.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[20px] border border-black/6 bg-[#F8F6EF] px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-950">
                          {item.name}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {item.keyPrefix} · created {formatDate(item.createdAt)}
                        </div>
                      </div>
                      <StatusBadge value={item.revokedAt ? "REVOKED" : "ACTIVE"} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
                      <div>Last used: {item.lastUsedAt ? formatDate(item.lastUsedAt) : "Never"}</div>
                      <div>Expires: {item.expiresAt ? formatDate(item.expiresAt) : "No expiry"}</div>
                    </div>
                    {!item.revokedAt ? (
                      <div className="mt-4">
                        <Button
                          variant="danger"
                          onClick={() => onRevokeApiKey(item.id)}
                        >
                          Revoke key
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No partner keys yet"
                  description="Create a competition-scoped API key so Gather Plux or any other partner app can verify and redeem contestant registration codes."
                />
              )}
            </div>
          </div>
        ) : null}

        {activeTab === "webhooks" ? (
          <div className="space-y-6">
          <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Webhook className="h-4 w-4 text-[#5F673D]" />
              Integration webhooks
            </div>
            <div className="mt-4 grid gap-3">
              <Input
                value={webhookName}
                onChange={(event) => setWebhookName(event.target.value)}
                placeholder="Gather Plux sync"
              />
              <Input
                value={webhookUrl}
                onChange={(event) => setWebhookUrl(event.target.value)}
                placeholder="https://gatherplux.example.com/votege/webhooks"
              />
              <div className="flex flex-wrap gap-2">
                {WEBHOOK_EVENT_OPTIONS.map((eventName) => {
                  const selected = webhookEvents.includes(eventName);

                  return (
                    <button
                      key={eventName}
                      type="button"
                      onClick={() => toggleWebhookEvent(eventName, "create")}
                      className={`rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition ${
                        selected
                          ? "bg-[var(--brand)] text-[var(--brand-contrast)]"
                          : "border border-black/8 bg-white text-slate-600"
                      }`}
                    >
                      {eventName.replaceAll(".", " ")}
                    </button>
                  );
                })}
              </div>
              <Button
                onClick={async () => {
                  try {
                    const created = await onCreateWebhook({
                      name: webhookName,
                      url: webhookUrl,
                      events: webhookEvents,
                      isActive: true,
                    });

                    if (created?.generatedSecret) {
                      setFreshWebhookSecret({
                        id: created.id,
                        secret: created.generatedSecret,
                      });
                    }

                    if (created) {
                      setWebhookName("");
                      setWebhookUrl("");
                      setWebhookEvents([
                        "contestant.registration_code.redeemed",
                      ]);
                    }
                  } catch {
                    return;
                  }
                }}
                disabled={!webhookName.trim() || !webhookUrl.trim() || !webhookEvents.length}
              >
                Create webhook
              </Button>
            </div>

            {freshWebhookSecret ? (
              <div className="mt-4 rounded-[20px] border border-[rgba(var(--brand-rgb),0.16)] bg-[var(--brand-soft)] px-4 py-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-text)]">
                  Webhook secret
                </div>
                <div className="mt-2 break-all rounded-[16px] bg-slate-950 px-4 py-3 text-sm font-semibold text-white">
                  {freshWebhookSecret.secret}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-3">
            {webhooks?.length ? (
              webhooks.map((webhook) => {
                const draft = webhookDrafts[webhook.id] ?? createWebhookDraft(webhook);

                return (
                  <div
                    key={webhook.id}
                    className="rounded-[24px] border border-black/6 bg-white px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-950">
                        {webhook.name}
                      </div>
                      <StatusBadge value={webhook.isActive ? "ACTIVE" : "INACTIVE"} />
                    </div>

                    <div className="mt-4 grid gap-3">
                      <Input
                        value={draft.name}
                        onChange={(event) =>
                          setWebhookDrafts((current) => ({
                            ...current,
                            [webhook.id]: {
                              ...draft,
                              name: event.target.value,
                            },
                          }))
                        }
                        placeholder="Webhook name"
                      />
                      <Input
                        value={draft.url}
                        onChange={(event) =>
                          setWebhookDrafts((current) => ({
                            ...current,
                            [webhook.id]: {
                              ...draft,
                              url: event.target.value,
                            },
                          }))
                        }
                        placeholder="https://..."
                      />
                      <div className="flex flex-wrap gap-2">
                        {WEBHOOK_EVENT_OPTIONS.map((eventName) => {
                          const selected = draft.events.includes(eventName);

                          return (
                            <button
                              key={eventName}
                              type="button"
                              onClick={() =>
                                toggleWebhookEvent(eventName, {
                                  webhookId: webhook.id,
                                })
                              }
                              className={`rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                                selected
                                  ? "bg-[var(--brand)] text-[var(--brand-contrast)]"
                                  : "border border-black/8 bg-[#F8F6EF] text-slate-600"
                              }`}
                            >
                              {eventName.replaceAll(".", " ")}
                            </button>
                          );
                        })}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Select
                          value={draft.isActive ? "true" : "false"}
                          onChange={(event) =>
                            setWebhookDrafts((current) => ({
                              ...current,
                              [webhook.id]: {
                                ...draft,
                                isActive: event.target.value === "true",
                              },
                            }))
                          }
                        >
                          <option value="true">Active</option>
                          <option value="false">Inactive</option>
                        </Select>
                        <Select
                          value={draft.rotateSecret ? "true" : "false"}
                          onChange={(event) =>
                            setWebhookDrafts((current) => ({
                              ...current,
                              [webhook.id]: {
                                ...draft,
                                rotateSecret: event.target.value === "true",
                              },
                            }))
                          }
                        >
                          <option value="false">Keep current secret</option>
                          <option value="true">Rotate secret on save</option>
                        </Select>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                      <div>
                        Last delivery:{" "}
                        {webhook.lastDeliveredAt
                          ? formatDate(webhook.lastDeliveredAt)
                          : "No delivery yet"}
                      </div>
                      <div>
                        Last response:{" "}
                        {webhook.lastResponseStatus
                          ? webhook.lastResponseStatus
                          : "No response yet"}
                      </div>
                    </div>

                    {webhook.lastError ? (
                      <div className="mt-3 rounded-[18px] bg-[#F8E6DF] px-4 py-3 text-sm text-[#893C31]">
                        {webhook.lastError}
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={async () => {
                          try {
                            const updated = await onUpdateWebhook(webhook.id, {
                              name: draft.name,
                              url: draft.url,
                              events: draft.events,
                              isActive: draft.isActive,
                              secret: draft.rotateSecret ? "" : undefined,
                            });

                            if (updated?.generatedSecret) {
                              setFreshWebhookSecret({
                                id: webhook.id,
                                secret: updated.generatedSecret,
                              });
                            }
                          } catch {
                            return;
                          }
                        }}
                        disabled={!draft.name.trim() || !draft.url.trim() || !draft.events.length}
                      >
                        Save webhook
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setWebhookDrafts((current) => ({
                            ...current,
                            [webhook.id]: createWebhookDraft(webhook),
                          }))
                        }
                      >
                        Reset
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => onDeleteWebhook(webhook.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })
            ) : (
              <Panel className="rounded-[24px]">
                <EmptyState
                  title="No partner webhooks yet"
                  description="Send approval, code issuance, redemption, and revocation events to other apps the moment the competition changes."
                />
              </Panel>
            )}
          </div>
          </div>
        ) : null}

        {activeTab === "developer" ? (
          <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Link2 className="h-4 w-4 text-[#5F673D]" />
              Developer handoff
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Only needed if another app, check-in desk, scanner, or social
              integration must verify contestant registration codes
              automatically. If everything happens inside Votege, you can ignore
              this developer block.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[18px] border border-black/6 bg-[#F8F6EF] px-3.5 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Auth header
                </div>
                <div className="mt-2 font-mono text-[13px] text-slate-950">
                  x-votege-api-key
                </div>
              </div>
              <div className="rounded-[18px] border border-black/6 bg-[#F8F6EF] px-3.5 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Verify first
                </div>
                <div className="mt-2 text-sm leading-6 text-slate-700">
                  Check the code before issuing a ticket or badge.
                </div>
              </div>
              <div className="rounded-[18px] border border-black/6 bg-[#F8F6EF] px-3.5 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Redeem after use
                </div>
                <div className="mt-2 text-sm leading-6 text-slate-700">
                  Redeem when entry is consumed at the live event.
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DeveloperCodeBlock
                label="Verify code"
                caption="Use this before issuing a live-event ticket or marking the contestant as eligible."
                snippet={verifyCurl}
                onCopy={() => void handleCopyText(verifyCurl, "verify-curl")}
                copyLabel={
                  copiedItem === "verify-curl" ? "Copied" : "Copy cURL"
                }
              />

              <DeveloperCodeBlock
                label="Redeem code"
                caption="Use this when the code has been consumed by Gather Plux, check-in staff, or another partner app."
                snippet={redeemCurl}
                onCopy={() => void handleCopyText(redeemCurl, "redeem-curl")}
                copyLabel={
                  copiedItem === "redeem-curl" ? "Copied" : "Copy cURL"
                }
              />
            </div>

            <div className="mt-4 rounded-[20px] border border-black/6 bg-[#F8F6EF] px-4 py-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Code2 className="h-4 w-4 text-[#5F673D]" />
                Integration notes
              </div>
              <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                <p>
                  The partner key can be sent in{" "}
                  <span className="font-mono text-[13px] text-slate-950">
                    x-votege-api-key
                  </span>{" "}
                  or as a Bearer token.
                </p>
                <p>
                  Verify returns contestant eligibility. Redeem logs the
                  external app, reference, ticket, and partner usage history.
                </p>
                <p>
                  Webhooks can keep Gather Plux or another system in sync when a
                  contestant is approved, issued, redeemed, or revoked.
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
