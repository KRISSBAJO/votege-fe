"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  ImagePlus,
  Link2,
  PenSquare,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

import { competitionsApi, contestantsApi } from "@/lib/api";
import type {
  ContestantApproval,
  ContestantMedia,
  ContestantDetail,
  ContestantRegistrationDetail,
  ContestantRegistrationStatus,
  SocialPlatform,
} from "@/lib/api/contracts";
import {
  getPreferredMediaProvider,
  uploadManagedFile,
} from "@/lib/media-upload";
import { useRequiredSession } from "@/hooks/use-auth";
import { useStatusToast } from "@/hooks/use-status-toast";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { ManagedImageField } from "@/components/shared/managed-image-field";
import { WorkspaceTabs } from "@/components/shared/workspace-tabs";
import { RegistrationCodePanel } from "@/components/contestants/registration-code-panel";
import { formatCompactNumber, formatDate } from "@/lib/utils";

type RegistrationFormState = {
  categoryId: string;
  fullName: string;
  displayName: string;
  email: string;
  phone: string;
  location: string;
  profileImageUrl: string;
  coverImageUrl: string;
  socialDisplayText: string;
  bio: string;
  notes: string;
  media: ContestantMedia[];
  socialLinks: SocialLinkDraft[];
};

type ProfileFormState = {
  displayName: string;
  bio: string;
  location: string;
  socialDisplayText: string;
  profileImageUrl: string;
  coverImageUrl: string;
};

type SocialLinkDraft = {
  platform: SocialPlatform;
  url: string;
  handle: string;
};

type TimelineItem = {
  id: string;
  label: string;
  description: string;
  date?: string | null;
  tone: "done" | "current" | "danger" | "idle";
};

function buildRegistrationFormState(
  registration: ContestantRegistrationDetail,
): RegistrationFormState {
  return {
    categoryId: registration.categoryId || "",
    fullName: registration.fullName || "",
    displayName: registration.displayName || "",
    email: registration.email || "",
    phone: registration.phone || "",
    location: registration.location || "",
    profileImageUrl: registration.profileImageUrl || "",
    coverImageUrl: registration.coverImageUrl || "",
    socialDisplayText: registration.socialDisplayText || "",
    bio: registration.bio || "",
    notes: registration.notes || "",
    media: registration.media.map((item, index) => ({
      ...item,
      assetId: item.assetId || item.mediaAssetId || undefined,
      sortOrder: item.sortOrder ?? index,
      isPrimary: index === 0 ? true : item.isPrimary,
    })),
    socialLinks: registration.socialLinks.map((item) => ({
      platform: item.platform,
      url: item.url || "",
      handle: item.handle || "",
    })),
  };
}

function buildProfileFormState(profile: ContestantDetail): ProfileFormState {
  return {
    displayName: profile.displayName || "",
    bio: profile.bio || "",
    location: profile.location || "",
    socialDisplayText: profile.socialDisplayText || "",
    profileImageUrl: profile.profileImageUrl || "",
    coverImageUrl: profile.coverImageUrl || "",
  };
}

function formatMediaProviderLabel(provider: string | undefined) {
  if (!provider) {
    return "your configured media provider";
  }

  return provider
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function buildSocialLinkDrafts(profile: ContestantDetail): SocialLinkDraft[] {
  const existing = profile.socialLinks.map((link) => ({
    platform: link.platform,
    url: link.url || "",
    handle: link.handle || "",
  }));

  return existing.length
    ? existing
    : [
        {
          platform: "INSTAGRAM",
          url: "",
          handle: "",
        },
    ];
}

function buildTimelineItems(
  registration: ContestantRegistrationDetail | null | undefined,
  approvals: ContestantApproval[] = [],
): TimelineItem[] {
  if (!registration) {
    return [];
  }

  const items: TimelineItem[] = [
    {
      id: "started",
      label: "Draft created",
      description: "Your application has been opened and can be edited.",
      date: registration.startedAt,
      tone: "done",
    },
  ];

  items.push({
    id: "submitted",
    label: "Submitted for review",
    description: registration.submittedAt
      ? "Your application was submitted and entered the organizer review queue."
      : "Complete the draft and submit when you are ready.",
    date: registration.submittedAt,
    tone: registration.submittedAt ? "done" : "current",
  });

  items.push({
    id: "review",
    label: "Organizer review",
    description: registration.reviewedAt
      ? `Review completed with status ${registration.status.replaceAll("_", " ")}.`
      : "An organizer has not completed review yet.",
    date: registration.reviewedAt,
    tone: registration.reviewedAt
      ? registration.status === "REJECTED"
        ? "danger"
        : "done"
      : registration.status === "UNDER_REVIEW"
        ? "current"
        : "idle",
  });

  if (registration.status === "APPROVED") {
    items.push({
      id: "profile-live",
      label: "Contestant profile created",
      description:
        "Your approved application has become a live contestant profile.",
      date: registration.reviewedAt,
      tone: "done",
    });
  }

  if (registration.status === "REJECTED") {
    items.push({
      id: "changes-requested",
      label: "Changes requested",
      description:
        registration.notes ||
        "The review team rejected this application. Update the draft and resubmit when ready.",
      date: registration.reviewedAt,
      tone: "danger",
    });
  }

  if (registration.status === "CANCELLED") {
    items.push({
      id: "cancelled",
      label: "Application cancelled",
      description:
        "This application is kept as history, but it will no longer move forward.",
      date: registration.reviewedAt || registration.submittedAt || registration.startedAt,
      tone: "danger",
    });
  }

  approvals.forEach((approval, index) => {
    items.push({
      id: `approval-${approval.id}`,
      label: approval.action.replaceAll("_", " "),
      description:
        approval.notes ||
        (index === 0
          ? "A decision was recorded on your contestant profile."
          : "Additional moderation or approval history was recorded."),
      date: approval.createdAt,
      tone: approval.action.toLowerCase().includes("reject") ? "danger" : "done",
    });
  });

  return items;
}

function RegistrationEditor({
  registration,
  categoryOptions,
  onSaveDraft,
  onSubmitRegistration,
  onCancelRegistration,
  onUploadImage,
  onUploadMedia,
  savePending,
  submitPending,
  cancelPending,
}: {
  registration: ContestantRegistrationDetail;
  categoryOptions: Array<{ id: string; name: string }>;
  onSaveDraft: (payload: RegistrationFormState) => void;
  onSubmitRegistration: () => void;
  onCancelRegistration: () => void;
  onUploadImage: (
    file: File,
    field: "profileImageUrl" | "coverImageUrl",
  ) => Promise<string | null>;
  onUploadMedia: (file: File, currentCount: number) => Promise<ContestantMedia | null>;
  savePending: boolean;
  submitPending: boolean;
  cancelPending: boolean;
}) {
  const [form, setForm] = useState<RegistrationFormState>(() =>
    buildRegistrationFormState(registration),
  );
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [uploadingImageField, setUploadingImageField] = useState<
    "profileImageUrl" | "coverImageUrl" | null
  >(null);

  const preferredProviderLabel = formatMediaProviderLabel(
    getPreferredMediaProvider(),
  );

  const handleMediaSelection = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setIsUploadingMedia(true);

    try {
      const nextItem = await onUploadMedia(file, form.media.length);

      if (nextItem) {
        setForm((current) => ({
          ...current,
          media: [...current.media, nextItem].map((item, index) => ({
            ...item,
            sortOrder: index,
            isPrimary: index === 0 ? true : item.isPrimary,
          })),
        }));
      }

      event.target.value = "";
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleImageSelection = async (
    file: File,
    field: "profileImageUrl" | "coverImageUrl",
  ) => {
    setUploadingImageField(field);

    try {
      const uploadedUrl = await onUploadImage(file, field);

      if (uploadedUrl) {
        setForm((current) => ({
          ...current,
          [field]: uploadedUrl,
        }));
      }
    } finally {
      setUploadingImageField(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[24px] bg-[#F5F2E9] px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-950">
              {registration.displayName || registration.fullName || "Untitled registration"}
            </div>
            <div className="mt-1 text-sm text-slate-500">
              {registration.competitionTitle || "Competition"} ·{" "}
              {registration.categoryName || "No category yet"}
            </div>
          </div>
          <StatusBadge value={registration.status} />
        </div>

        <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Started
            </div>
            <div className="mt-1 font-semibold text-slate-900">
              {formatDate(registration.startedAt)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Submitted
            </div>
            <div className="mt-1 font-semibold text-slate-900">
              {registration.submittedAt ? formatDate(registration.submittedAt) : "Not yet"}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Reviewed
            </div>
            <div className="mt-1 font-semibold text-slate-900">
              {registration.reviewedAt ? formatDate(registration.reviewedAt) : "Pending"}
            </div>
          </div>
        </div>

        {registration.notes ? (
          <div className="mt-4 rounded-[18px] bg-white/80 px-4 py-3 text-sm text-slate-600">
            {registration.notes}
          </div>
        ) : null}
      </div>

      {registration.canEdit ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <ManagedImageField
              title="Profile image"
              description="Upload the main portrait voters and reviewers should recognize instantly."
              previewUrl={form.profileImageUrl}
              shape="portrait"
              providerLabel={preferredProviderLabel}
              actionLabel="Upload portrait"
              replaceLabel="Replace portrait"
              onSelectFile={(file) => handleImageSelection(file, "profileImageUrl")}
              onRemove={() =>
                setForm((current) => ({
                  ...current,
                  profileImageUrl: "",
                }))
              }
              uploading={uploadingImageField === "profileImageUrl"}
            />
            <ManagedImageField
              title="Cover image"
              description="Optional wide artwork for richer contestant story sections once the entry goes live."
              previewUrl={form.coverImageUrl}
              shape="cover"
              providerLabel={preferredProviderLabel}
              actionLabel="Upload cover"
              replaceLabel="Replace cover"
              emptyDescription="Use a wide supporting visual if this entry should carry its own hero image."
              onSelectFile={(file) => handleImageSelection(file, "coverImageUrl")}
              onRemove={() =>
                setForm((current) => ({
                  ...current,
                  coverImageUrl: "",
                }))
              }
              uploading={uploadingImageField === "coverImageUrl"}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              value={form.categoryId}
              onChange={(event) =>
                setForm((current) => ({ ...current, categoryId: event.target.value }))
              }
            >
              {categoryOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Input
              value={form.displayName}
              onChange={(event) =>
                setForm((current) => ({ ...current, displayName: event.target.value }))
              }
              placeholder="Display name"
            />
            <Input
              value={form.fullName}
              onChange={(event) =>
                setForm((current) => ({ ...current, fullName: event.target.value }))
              }
              placeholder="Full name"
            />
            <Input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              placeholder="Email"
            />
            <Input
              value={form.phone}
              onChange={(event) =>
                setForm((current) => ({ ...current, phone: event.target.value }))
              }
              placeholder="Phone"
            />
            <Input
              value={form.location}
              onChange={(event) =>
                setForm((current) => ({ ...current, location: event.target.value }))
              }
              placeholder="Location"
            />
            <Input
              value={form.socialDisplayText}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  socialDisplayText: event.target.value,
                }))
              }
              placeholder="Social display text"
            />
          </div>

          <Textarea
            value={form.bio}
            onChange={(event) =>
              setForm((current) => ({ ...current, bio: event.target.value }))
            }
            placeholder="Short bio"
          />

          <Textarea
            value={form.notes}
            onChange={(event) =>
              setForm((current) => ({ ...current, notes: event.target.value }))
            }
            placeholder="Internal notes for this submission"
          />

          <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <ImagePlus className="h-4 w-4 text-[#5F673D]" />
                  Registration media
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  Upload images or other assets that should travel with the application.
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center rounded-full bg-[#5F673D] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_14px_32px_rgba(95,103,61,0.22)]">
                {isUploadingMedia ? "Uploading..." : "Add media"}
                <input
                  type="file"
                  className="hidden"
                  onChange={handleMediaSelection}
                  disabled={isUploadingMedia}
                />
              </label>
            </div>

            <div className="mt-5 space-y-3">
              {form.media.length ? (
                form.media.map((item, index) => (
                  <div
                    key={`${item.assetId || item.url || item.title || "media"}-${index}`}
                    className="grid gap-3 rounded-[20px] bg-[#F7F5ED] px-3 py-3 md:grid-cols-[88px_minmax(0,1fr)_auto]"
                  >
                    <div className="overflow-hidden rounded-[16px] border border-black/6 bg-[#E9E1CC]">
                      <div className="relative aspect-square">
                        {item.thumbnailUrl || item.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbnailUrl || item.url || ""}
                            alt={item.title || `Media ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-slate-500">
                            {item.type}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          value={item.title || ""}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              media: current.media.map((mediaItem, mediaIndex) =>
                                mediaIndex === index
                                  ? {
                                      ...mediaItem,
                                      title: event.target.value,
                                    }
                                  : mediaItem,
                              ),
                            }))
                          }
                          placeholder="Title"
                        />
                        <Input
                          value={item.caption || ""}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              media: current.media.map((mediaItem, mediaIndex) =>
                                mediaIndex === index
                                  ? {
                                      ...mediaItem,
                                      caption: event.target.value,
                                    }
                                  : mediaItem,
                              ),
                            }))
                          }
                          placeholder="Caption"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant={item.isPrimary ? "primary" : "secondary"}
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              media: current.media.map((mediaItem, mediaIndex) => ({
                                ...mediaItem,
                                isPrimary: mediaIndex === index,
                              })),
                            }))
                          }
                        >
                          {item.isPrimary ? "Primary asset" : "Make primary"}
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() =>
                            setForm((current) => {
                              const next = current.media.filter(
                                (_, mediaIndex) => mediaIndex !== index,
                              );

                              return {
                                ...current,
                                media: next.map((mediaItem, mediaIndex) => ({
                                  ...mediaItem,
                                  sortOrder: mediaIndex,
                                  isPrimary:
                                    mediaIndex === 0
                                      ? true
                                      : mediaItem.isPrimary && next.some((item) => item.isPrimary),
                                })),
                              };
                            })
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-black/10 px-4 py-5 text-sm text-slate-500">
                  No media attached yet. Add headshots, posters, or supporting files before you submit.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <Link2 className="h-4 w-4 text-[#5F673D]" />
                  Social links
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  Share the channels organizers and voters should see on your application.
                </div>
              </div>
              <Button
                variant="secondary"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    socialLinks: [
                      ...current.socialLinks,
                      {
                        platform: "INSTAGRAM",
                        url: "",
                        handle: "",
                      },
                    ],
                  }))
                }
              >
                Add link
              </Button>
            </div>

            <div className="mt-5 space-y-3">
              {form.socialLinks.length ? (
                form.socialLinks.map((link, index) => (
                  <div
                    key={`${link.platform}-${index}`}
                    className="grid gap-3 rounded-[20px] bg-[#F7F5ED] px-3 py-3 md:grid-cols-[170px_minmax(0,1fr)_minmax(0,1fr)_auto]"
                  >
                    <Select
                      value={link.platform}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          socialLinks: current.socialLinks.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  platform: event.target.value as SocialPlatform,
                                }
                              : item,
                          ),
                        }))
                      }
                    >
                      {[
                        "INSTAGRAM",
                        "TIKTOK",
                        "FACEBOOK",
                        "X",
                        "YOUTUBE",
                        "WHATSAPP",
                        "TELEGRAM",
                        "WEBSITE",
                        "OTHER",
                      ].map((platform) => (
                        <option key={platform} value={platform}>
                          {platform}
                        </option>
                      ))}
                    </Select>
                    <Input
                      value={link.url}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          socialLinks: current.socialLinks.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  url: event.target.value,
                                }
                              : item,
                          ),
                        }))
                      }
                      placeholder="https://..."
                    />
                    <Input
                      value={link.handle}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          socialLinks: current.socialLinks.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  handle: event.target.value,
                                }
                              : item,
                          ),
                        }))
                      }
                      placeholder="@handle"
                    />
                    <Button
                      variant="ghost"
                      className="justify-center"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          socialLinks: current.socialLinks.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                        }))
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-black/10 px-4 py-5 text-sm text-slate-500">
                  No social links yet. Add the profiles that should travel with your application.
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() =>
                onSaveDraft({
                  ...form,
                  socialLinks: form.socialLinks.filter(
                    (item) => item.url.trim() || item.handle.trim(),
                  ),
                })
              }
              disabled={savePending}
              className="justify-center"
            >
              {savePending ? "Saving..." : "Save draft"}
            </Button>
            <Button
              variant="secondary"
              onClick={onSubmitRegistration}
              disabled={submitPending}
              className="justify-center"
            >
              {submitPending ? "Submitting..." : "Submit for review"}
            </Button>
            <Button
              variant="ghost"
              onClick={onCancelRegistration}
              disabled={cancelPending}
              className="justify-center"
            >
              {cancelPending ? "Cancelling..." : "Cancel registration"}
            </Button>
          </div>
        </>
      ) : (
        <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4 text-sm text-slate-600">
          This submission is currently read-only. Approved and under-review registrations
          stay visible here so you can track progress and open the linked competition.
        </div>
      )}
    </div>
  );
}

function LiveProfileEditor({
  profile,
  onSaveProfile,
  onSaveSocialLinks,
  onUploadImage,
  saveProfilePending,
  saveSocialLinksPending,
}: {
  profile: ContestantDetail;
  onSaveProfile: (payload: ProfileFormState) => void;
  onSaveSocialLinks: (items: SocialLinkDraft[]) => void;
  onUploadImage: (
    file: File,
    field: "profileImageUrl" | "coverImageUrl",
  ) => Promise<string | null>;
  saveProfilePending: boolean;
  saveSocialLinksPending: boolean;
}) {
  const [form, setForm] = useState<ProfileFormState>(() =>
    buildProfileFormState(profile),
  );
  const [socialLinks, setSocialLinks] = useState<SocialLinkDraft[]>(() =>
    buildSocialLinkDrafts(profile),
  );
  const [uploadingImageField, setUploadingImageField] = useState<
    "profileImageUrl" | "coverImageUrl" | null
  >(null);
  const preferredProviderLabel = formatMediaProviderLabel(
    getPreferredMediaProvider(),
  );

  const handleImageSelection = async (
    file: File,
    field: "profileImageUrl" | "coverImageUrl",
  ) => {
    setUploadingImageField(field);

    try {
      const uploadedUrl = await onUploadImage(file, field);

      if (uploadedUrl) {
        setForm((current) => ({
          ...current,
          [field]: uploadedUrl,
        }));
      }
    } finally {
      setUploadingImageField(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[24px] bg-[#F5F2E9] px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-950">
              {profile.displayName}
            </div>
            <div className="mt-1 text-sm text-slate-500">
              {profile.competitionTitle || "Competition"} ·{" "}
              {profile.categoryName || "Contestant profile"}
            </div>
          </div>
          <StatusBadge value={profile.status} />
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <ManagedImageField
            title="Profile image"
            description="Use a clear headshot that will anchor contestant cards, rankings, and support pages."
            previewUrl={form.profileImageUrl}
            shape="portrait"
            providerLabel={preferredProviderLabel}
            actionLabel="Upload headshot"
            replaceLabel="Replace headshot"
            onSelectFile={(file) => handleImageSelection(file, "profileImageUrl")}
            onRemove={() =>
              setForm((current) => ({
                ...current,
                profileImageUrl: "",
              }))
            }
            uploading={uploadingImageField === "profileImageUrl"}
          />
          <ManagedImageField
            title="Cover image"
            description="Optional wide cover artwork for your campaign page and richer public profile moments."
            previewUrl={form.coverImageUrl}
            shape="cover"
            providerLabel={preferredProviderLabel}
            actionLabel="Upload cover"
            replaceLabel="Replace cover"
            emptyDescription="If you want more personality than the default competition banner, upload a custom wide cover."
            onSelectFile={(file) => handleImageSelection(file, "coverImageUrl")}
            onRemove={() =>
              setForm((current) => ({
                ...current,
                coverImageUrl: "",
              }))
            }
            uploading={uploadingImageField === "coverImageUrl"}
          />
        </div>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              value={form.displayName}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  displayName: event.target.value,
                }))
              }
              placeholder="Display name"
            />
            <Input
              value={form.location}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  location: event.target.value,
                }))
              }
              placeholder="Location"
            />
          </div>

          <Input
            value={form.socialDisplayText}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                socialDisplayText: event.target.value,
              }))
            }
            placeholder="Social line or campaign tagline"
          />

          <Textarea
            value={form.bio}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                bio: event.target.value,
              }))
            }
            placeholder="Tell voters who you are and why they should support you."
          />

          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => onSaveProfile(form)}
              disabled={saveProfilePending}
            >
              {saveProfilePending ? "Saving..." : "Save profile"}
            </Button>
            <Link href={`/competitions/${profile.competitionId}`}>
              <Button variant="secondary">
                Open competition
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="rounded-[24px] border border-black/6 bg-white px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
              <Link2 className="h-4 w-4 text-[#5F673D]" />
              Social links
            </div>
            <div className="mt-1 text-sm text-slate-500">
              Add the channels voters should use to discover and support you.
            </div>
          </div>
          <Button
            variant="secondary"
            onClick={() =>
              setSocialLinks((current) => [
                ...current,
                {
                  platform: "INSTAGRAM",
                  url: "",
                  handle: "",
                },
              ])
            }
          >
            Add link
          </Button>
        </div>

        <div className="mt-5 space-y-3">
          {socialLinks.map((link, index) => (
            <div
              key={`${link.platform}-${index}`}
              className="grid gap-3 rounded-[20px] bg-[#F7F5ED] px-3 py-3 md:grid-cols-[170px_minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              <Select
                value={link.platform}
                onChange={(event) =>
                  setSocialLinks((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index
                        ? {
                            ...item,
                            platform: event.target.value as SocialPlatform,
                          }
                        : item,
                    ),
                  )
                }
              >
                {[
                  "INSTAGRAM",
                  "TIKTOK",
                  "FACEBOOK",
                  "X",
                  "YOUTUBE",
                  "WHATSAPP",
                  "TELEGRAM",
                  "WEBSITE",
                  "OTHER",
                ].map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </Select>
              <Input
                value={link.url}
                onChange={(event) =>
                  setSocialLinks((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index
                        ? {
                            ...item,
                            url: event.target.value,
                          }
                        : item,
                    ),
                  )
                }
                placeholder="https://..."
              />
              <Input
                value={link.handle}
                onChange={(event) =>
                  setSocialLinks((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index
                        ? {
                            ...item,
                            handle: event.target.value,
                          }
                        : item,
                    ),
                  )
                }
                placeholder="@handle"
              />
              <Button
                variant="ghost"
                className="justify-center"
                onClick={() =>
                  setSocialLinks((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
              >
                Remove
              </Button>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <Button
            onClick={() =>
              onSaveSocialLinks(
                socialLinks.filter((item) => item.url.trim() || item.handle.trim()),
              )
            }
            disabled={saveSocialLinksPending}
          >
            {saveSocialLinksPending ? "Saving..." : "Save social links"}
            </Button>
          </div>
        </div>
      </div>
  );
}

export default function ContestantWorkspacePage() {
  const session = useRequiredSession();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ContestantRegistrationStatus | "ALL">(
    "ALL",
  );
  const [activeTab, setActiveTab] = useState("registrations");
  const [registrationsSkip, setRegistrationsSkip] = useState(0);
  const [registrationsTake, setRegistrationsTake] = useState(12);
  const [profileSearch, setProfileSearch] = useState("");
  const deferredProfileSearch = useDeferredValue(profileSearch);
  const [profileStatusFilter, setProfileStatusFilter] = useState("ALL");
  const [profilesSkip, setProfilesSkip] = useState(0);
  const [profilesTake, setProfilesTake] = useState(8);
  const [selectedRegistrationId, setSelectedRegistrationId] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  useStatusToast(statusMessage);
  const deferredSearch = useDeferredValue(search);

  const registrationsQuery = useQuery({
    queryKey: [
      "contestants",
      "me",
      "registrations",
      statusFilter,
      deferredSearch,
      registrationsSkip,
      registrationsTake,
    ],
    queryFn: () =>
      contestantsApi.me.registrations({
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        search: deferredSearch || undefined,
        skip: registrationsSkip,
        take: registrationsTake,
      }),
  });

  const profilesQuery = useQuery({
    queryKey: [
      "contestants",
      "me",
      "profiles",
      profileStatusFilter,
      deferredProfileSearch,
      profilesSkip,
      profilesTake,
    ],
    queryFn: () =>
      contestantsApi.me.profiles({
        status: profileStatusFilter !== "ALL" ? profileStatusFilter : undefined,
        search: deferredProfileSearch || undefined,
        skip: profilesSkip,
        take: profilesTake,
      }),
  });

  const activeProfileId =
    profilesQuery.data?.items.some((item) => item.id === selectedProfileId)
      ? selectedProfileId
      : profilesQuery.data?.items[0]?.id ?? "";

  const selectedProfileQuery = useQuery({
    queryKey: ["contestants", "me", "profile", activeProfileId],
    queryFn: () => contestantsApi.get(activeProfileId),
    enabled: Boolean(activeProfileId),
  });

  const registrationCodeQuery = useQuery({
    queryKey: ["contestants", "registration-code", activeProfileId],
    queryFn: () => contestantsApi.registrationCode.get(activeProfileId),
    enabled: Boolean(activeProfileId),
  });

  const suggestedCompetitionsQuery = useQuery({
    queryKey: ["competitions", "public", "registration-open"],
    queryFn: () =>
      competitionsApi.list({
        status: "REGISTRATION_OPEN",
        take: 6,
      }),
  });

  const registrations = registrationsQuery.data?.items ?? [];
  const selectedRegistrationSummary =
    registrations.find((item) => item.id === selectedRegistrationId) ?? registrations[0] ?? null;

  const selectedRegistrationQuery = useQuery({
    queryKey: [
      "contestants",
      "me",
      "registration",
      selectedRegistrationSummary?.competitionId,
      selectedRegistrationSummary?.id,
    ],
    queryFn: () =>
      contestantsApi.registrations.get(
        selectedRegistrationSummary!.competitionId,
        selectedRegistrationSummary!.id,
      ),
    enabled: Boolean(selectedRegistrationSummary),
  });

  const selectedCompetitionQuery = useQuery({
    queryKey: ["competitions", "detail", selectedRegistrationSummary?.competitionId],
    queryFn: () => competitionsApi.get(selectedRegistrationSummary!.competitionId),
    enabled: Boolean(selectedRegistrationSummary?.competitionId),
  });

  const activeApprovalContestantId =
    selectedRegistrationSummary
      ? selectedRegistrationQuery.data?.contestantId || ""
      : activeProfileId || "";

  const approvalsQuery = useQuery({
    queryKey: ["contestants", "approvals", activeApprovalContestantId],
    queryFn: () => contestantsApi.approvals(activeApprovalContestantId),
    enabled: Boolean(activeApprovalContestantId),
  });

  const createDraftMutation = useMutation({
    mutationFn: async (competitionId: string) => {
      const competition = await competitionsApi.get(competitionId);
      const fallbackName =
        session.user?.fullName ||
        [session.user?.firstName, session.user?.lastName]
          .filter(Boolean)
          .join(" ") ||
        undefined;

      return contestantsApi.registrations.create(competitionId, {
        categoryId: competition.categories[0]?.id,
        fullName: fallbackName,
        displayName: session.user?.firstName || session.user?.fullName || undefined,
        email: session.user?.email || undefined,
      });
    },
    onSuccess(result) {
      setStatusMessage("Registration draft created.");
      setSelectedRegistrationId(result.id);
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "me", "registrations"],
      });
      void queryClient.setQueryData(
        ["contestants", "me", "registration", result.competitionId, result.id],
        result,
      );
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not start a new registration.",
      );
    },
  });

  const saveDraftMutation = useMutation({
    mutationFn: (payload: RegistrationFormState) =>
      contestantsApi.registrations.update(
        selectedRegistrationSummary!.competitionId,
        selectedRegistrationSummary!.id,
        payload,
      ),
    onSuccess(updated) {
      setStatusMessage("Registration draft saved.");
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "me", "registrations"],
      });
      void queryClient.setQueryData(
        [
          "contestants",
          "me",
          "registration",
          updated.competitionId,
          updated.id,
        ],
        updated,
      );
    },
    onError(error) {
      setStatusMessage(error instanceof Error ? error.message : "Could not save draft.");
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      contestantsApi.registrations.submit(
        selectedRegistrationSummary!.competitionId,
        selectedRegistrationSummary!.id,
      ),
    onSuccess(updated) {
      setStatusMessage("Registration submitted for review.");
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "me", "registrations"],
      });
      void queryClient.setQueryData(
        [
          "contestants",
          "me",
          "registration",
          updated.competitionId,
          updated.id,
        ],
        updated,
      );
    },
    onError(error) {
      setStatusMessage(error instanceof Error ? error.message : "Could not submit registration.");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      contestantsApi.registrations.cancel(
        selectedRegistrationSummary!.competitionId,
        selectedRegistrationSummary!.id,
      ),
    onSuccess(updated) {
      setStatusMessage("Registration cancelled.");
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "me", "registrations"],
      });
      void queryClient.setQueryData(
        [
          "contestants",
          "me",
          "registration",
          updated.competitionId,
          updated.id,
        ],
        updated,
      );
    },
    onError(error) {
      setStatusMessage(error instanceof Error ? error.message : "Could not cancel registration.");
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (payload: ProfileFormState) =>
      contestantsApi.update(activeProfileId, payload),
    onSuccess(updated) {
      setStatusMessage("Live profile updated.");
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "me", "profiles"],
      });
      void queryClient.setQueryData(
        ["contestants", "me", "profile", updated.id],
        updated,
      );
      void queryClient.invalidateQueries({
        queryKey: ["contestants", updated.competitionId, "public"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["competitions", "detail", updated.competitionId],
      });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update the live profile.",
      );
    },
  });

  const updateSocialLinksMutation = useMutation({
    mutationFn: (items: SocialLinkDraft[]) =>
      contestantsApi.replaceSocialLinks(activeProfileId, {
        items,
      }),
    onSuccess(updated) {
      setStatusMessage("Social links updated.");
      void queryClient.invalidateQueries({
        queryKey: ["contestants", "me", "profiles"],
      });
      void queryClient.setQueryData(
        ["contestants", "me", "profile", updated.id],
        updated,
      );
      void queryClient.invalidateQueries({
        queryKey: ["contestants", updated.competitionId, "public"],
      });
    },
    onError(error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not update social links.",
      );
    },
  });

  const draftsCount = registrations.filter((item) => item.status === "STARTED").length;
  const reviewCount = registrations.filter((item) =>
    ["SUBMITTED", "UNDER_REVIEW"].includes(item.status),
  ).length;
  const approvedCount = registrations.filter((item) => item.status === "APPROVED").length;
  const rejectedCount = registrations.filter((item) => item.status === "REJECTED").length;

  const uploadProfileImage = async (
    file: File,
    field: "profileImageUrl" | "coverImageUrl",
  ) => {
    const profile = selectedProfileQuery.data;

    if (!profile) {
      return null;
    }

    const asset = await uploadManagedFile(file, {
      provider: getPreferredMediaProvider(),
      type: "IMAGE",
      competitionId: profile.competitionId,
      purpose:
        field === "coverImageUrl" ? "contestant-cover-image" : "contestant-profile-image",
    });

    const uploadedUrl =
      asset.secureUrl || asset.publicUrl || asset.thumbnailUrl || "";

    if (!uploadedUrl) {
      throw new Error("The uploaded image did not return a usable URL.");
    }

    setStatusMessage(
      field === "coverImageUrl"
        ? "Cover image uploaded. Save the profile to publish it."
        : "Profile image uploaded. Save the profile to publish it.",
    );
    return uploadedUrl;
  };

  const uploadRegistrationImage = async (
    file: File,
    field: "profileImageUrl" | "coverImageUrl",
  ) => {
    const registration = selectedRegistrationSummary;

    if (!registration) {
      return null;
    }

    const asset = await uploadManagedFile(file, {
      provider: getPreferredMediaProvider(),
      type: "IMAGE",
      competitionId: registration.competitionId,
      contestantId: registration.contestantId || undefined,
      purpose:
        field === "coverImageUrl"
          ? "contestant-registration-cover-image"
          : "contestant-registration-profile-image",
    });

    const uploadedUrl =
      asset.secureUrl || asset.publicUrl || asset.thumbnailUrl || "";

    if (!uploadedUrl) {
      throw new Error("The uploaded image did not return a usable URL.");
    }

    setStatusMessage(
      field === "coverImageUrl"
        ? "Cover image uploaded. Save the draft to attach it."
        : "Profile image uploaded. Save the draft to attach it.",
    );

    return uploadedUrl;
  };

  const uploadRegistrationMedia = async (file: File, currentCount: number) => {
    const registration = selectedRegistrationSummary;

    if (!registration) {
      return null;
    }

    const asset = await uploadManagedFile(file, {
      provider: getPreferredMediaProvider(),
      competitionId: registration.competitionId,
      contestantId: registration.contestantId || undefined,
      purpose: "contestant-registration-media",
    });

    setStatusMessage("Registration media uploaded. Save the draft to attach it.");

    return {
      assetId: asset.id,
      mediaAssetId: asset.id,
      type: asset.type,
      url: asset.secureUrl || asset.publicUrl || undefined,
      thumbnailUrl:
        asset.thumbnailUrl || asset.secureUrl || asset.publicUrl || undefined,
      title: asset.originalFilename || undefined,
      caption: undefined,
      sortOrder: currentCount,
      isPrimary: currentCount === 0,
    } satisfies ContestantMedia;
  };

  const activeTimelineItems = buildTimelineItems(
    selectedRegistrationQuery.data,
    approvalsQuery.data?.items ?? [],
  );

  return (
    <div className="space-y-6" data-testid="contestant-dashboard-page">
      <Panel tone="soft" className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_360px]">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#5F673D]">
            Contestant self-service
          </div>
          <h2 className="mt-2 text-[2.2rem] font-bold tracking-[-0.05em] text-slate-950">
            Manage your entries, submissions, and live profiles.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
            This workspace keeps your drafts, submitted registrations, approved entries,
            and public competition links in one place.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/competitions">
              <Button>
                Browse competitions
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard/media">
              <Button variant="secondary">Open media workspace</Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Drafts
            </div>
            <div className="mt-2 text-3xl font-bold tracking-[-0.05em] text-slate-950">
              {draftsCount}
            </div>
            <div className="mt-1 text-sm text-slate-500">
              Still editable · {rejectedCount} rejected
            </div>
          </div>
          <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              In review
            </div>
            <div className="mt-2 text-3xl font-bold tracking-[-0.05em] text-slate-950">
              {reviewCount}
            </div>
            <div className="mt-1 text-sm text-slate-500">Submitted or under review</div>
          </div>
          <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Approved
            </div>
            <div className="mt-2 text-3xl font-bold tracking-[-0.05em] text-slate-950">
              {approvedCount}
            </div>
            <div className="mt-1 text-sm text-slate-500">Materialized entries</div>
          </div>
          <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Live profiles
            </div>
            <div className="mt-2 text-3xl font-bold tracking-[-0.05em] text-slate-950">
              {profilesQuery.data?.count ?? 0}
            </div>
            <div className="mt-1 text-sm text-slate-500">Public or managed contestant records</div>
          </div>
        </div>
      </Panel>

      {statusMessage ? (
        <div className="rounded-[22px] bg-[#F3F1E8] px-5 py-4 text-sm text-slate-700">
          {statusMessage}
        </div>
      ) : null}

      <WorkspaceTabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: "registrations",
            label: "My registrations",
            hint: "Browse entries and start new drafts.",
          },
          {
            value: "submission",
            label: "Submission",
            hint: "Edit the selected application and review its timeline.",
          },
          {
            value: "profiles",
            label: "Profiles",
            hint: "Manage live contestant profiles and public-facing details.",
          },
          {
            value: "access-code",
            label: "Access code",
            hint: "Copy the private registration code and show its QR version.",
          },
          {
            value: "guidance",
            label: "Guidance",
            hint: "Understand states and what happens next.",
          },
        ]}
      />

      {activeTab === "registrations" ? (
        <div className="space-y-6">
          <Panel className="rounded-[28px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  My registrations
                </div>
                <h3 className="mt-2 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Track every submission
                </h3>
              </div>
              <StatusBadge value={`${registrations.length} items`} />
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setRegistrationsSkip(0);
                }}
                placeholder="Search by competition, category, or name..."
              />
              <Select
                value={statusFilter}
                onChange={(event) =>
                  {
                    setStatusFilter(event.target.value as ContestantRegistrationStatus | "ALL");
                    setRegistrationsSkip(0);
                  }
                }
              >
                <option value="ALL">All statuses</option>
                {[
                  "STARTED",
                  "SUBMITTED",
                  "UNDER_REVIEW",
                  "APPROVED",
                  "REJECTED",
                  "CANCELLED",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            </div>

            <div className="mt-5 space-y-3">
              {registrations.length ? (
                registrations.map((registration) => (
                  <button
                    key={registration.id}
                    type="button"
                    onClick={() => setSelectedRegistrationId(registration.id)}
                    className={`w-full rounded-[22px] border px-4 py-4 text-left transition ${
                      selectedRegistrationSummary?.id === registration.id
                        ? "border-[#5F673D]/24 bg-[#F4F4EC]"
                        : "border-black/6 bg-white hover:border-[#5F673D]/18"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-lg font-semibold tracking-[-0.04em] text-slate-950">
                          {registration.competitionTitle || "Competition registration"}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {registration.categoryName || "No category"} ·{" "}
                          {registration.displayName ||
                            registration.fullName ||
                            "Untitled entry"}
                        </div>
                      </div>
                      <StatusBadge value={registration.status} />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                      <span className="rounded-full bg-[#F5F2E9] px-3 py-1.5">
                        Started {formatDate(registration.startedAt)}
                      </span>
                      {registration.submittedAt ? (
                        <span className="rounded-full bg-[#F5F2E9] px-3 py-1.5">
                          Submitted {formatDate(registration.submittedAt)}
                        </span>
                      ) : null}
                    </div>
                  </button>
                ))
              ) : registrationsQuery.isLoading ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  Loading your registrations...
                </div>
              ) : (
                <EmptyState
                  title="No registrations yet"
                  description="Open a competition and start a self-service registration to see it here."
                  action={
                    <Link href="/competitions">
                      <Button>Explore competitions</Button>
                    </Link>
                  }
                />
              )}
            </div>

            <div className="mt-5">
              <PaginationControls
                count={registrationsQuery.data?.count ?? 0}
                skip={registrationsSkip}
                take={registrationsTake}
                onPageChange={setRegistrationsSkip}
                onPageSizeChange={(nextTake) => {
                  setRegistrationsTake(nextTake);
                  setRegistrationsSkip(0);
                }}
                itemLabel="registrations"
              />
            </div>
          </Panel>

          <Panel className="rounded-[28px]">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Registration-ready competitions
                </div>
                <h3 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Start a new entry
                </h3>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {suggestedCompetitionsQuery.data?.items.length ? (
                suggestedCompetitionsQuery.data.items.slice(0, 4).map((competition) => (
                  <div
                    key={competition.id}
                    className="rounded-[20px] border border-black/6 bg-white px-4 py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-950">
                          {competition.title}
                        </div>
                        <div className="mt-1 text-sm text-slate-500">
                          {competition.registrationMode.replaceAll("_", " ")} ·{" "}
                          {competition.currency}
                        </div>
                      </div>
                      <StatusBadge value={competition.status} />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        onClick={() => {
                          setStatusMessage(null);
                          createDraftMutation.mutate(competition.id);
                        }}
                        disabled={createDraftMutation.isPending}
                      >
                        {createDraftMutation.isPending &&
                        createDraftMutation.variables === competition.id
                          ? "Starting..."
                          : "Start draft"}
                      </Button>
                      <Link href={`/competitions/${competition.id}`}>
                        <Button variant="secondary">
                          Open page
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No open registration competitions"
                  description="New public competitions with self-service registration will show up here."
                />
              )}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === "submission" ? (
        <div className="space-y-6">
          <Panel className="rounded-[28px]">
            <div className="flex items-center gap-3">
              <PenSquare className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Registration editor
                </div>
                <h3 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Continue your submission
                </h3>
              </div>
            </div>

            <div className="mt-5">
              {selectedRegistrationQuery.data ? (
                <RegistrationEditor
                  key={selectedRegistrationQuery.data.id}
                  registration={selectedRegistrationQuery.data}
                  categoryOptions={
                    selectedCompetitionQuery.data?.categories.map((category) => ({
                      id: category.id,
                      name: category.name,
                    })) ?? []
                  }
                  onSaveDraft={(payload) => {
                    setStatusMessage(null);
                    saveDraftMutation.mutate(payload);
                  }}
                  onSubmitRegistration={() => {
                    setStatusMessage(null);
                    submitMutation.mutate();
                  }}
                  onCancelRegistration={() => {
                    setStatusMessage(null);
                    cancelMutation.mutate();
                  }}
                  onUploadImage={uploadRegistrationImage}
                  onUploadMedia={uploadRegistrationMedia}
                  savePending={saveDraftMutation.isPending}
                  submitPending={submitMutation.isPending}
                  cancelPending={cancelMutation.isPending}
                />
              ) : selectedRegistrationQuery.isLoading ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Loading registration details...
                </div>
              ) : (
                <EmptyState
                  title="Choose a registration"
                  description="Select one of your registrations to continue editing, submit it for review, or monitor its status."
                />
              )}
            </div>
          </Panel>

          <Panel className="rounded-[28px]">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Application timeline
                </div>
                <h3 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Submission history and decision trail
                </h3>
              </div>
            </div>

            {selectedRegistrationQuery.data ? (
              <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
                <div className="space-y-4">
                  {activeTimelineItems.map((item) => (
                    <div
                      key={item.id}
                      className="grid gap-4 rounded-[22px] border border-black/6 px-4 py-4 md:grid-cols-[auto_minmax(0,1fr)]"
                    >
                      <div
                        className={`mt-1 h-3.5 w-3.5 rounded-full ${
                          item.tone === "done"
                            ? "bg-[#5F673D]"
                            : item.tone === "current"
                              ? "bg-[#B88C2A]"
                              : item.tone === "danger"
                                ? "bg-[#8A3B2E]"
                                : "bg-slate-300"
                        }`}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-base font-semibold text-slate-950">
                            {item.label}
                          </div>
                          {item.date ? (
                            <span className="rounded-full bg-[#F5F2E9] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                              {formatDate(item.date)}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-2 text-sm leading-7 text-slate-600">
                          {item.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  <div className="rounded-[22px] bg-[#F5F2E9] px-4 py-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                      Current status
                    </div>
                    <div className="mt-2">
                      <StatusBadge value={selectedRegistrationQuery.data.status} />
                    </div>
                    <div className="mt-3 text-sm leading-7 text-slate-600">
                      {selectedRegistrationQuery.data.notes ||
                        "Organizer notes, rejection context, and the latest application hints appear here when available."}
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-black/6 px-4 py-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5F673D]">
                      Approval history
                    </div>
                    <div className="mt-4 space-y-3">
                      {approvalsQuery.data?.items.length ? (
                        approvalsQuery.data.items.map((approval) => (
                          <div
                            key={approval.id}
                            className="rounded-[18px] bg-[#F7F5ED] px-3 py-3"
                          >
                            <div className="text-sm font-semibold text-slate-950">
                              {approval.action.replaceAll("_", " ")}
                            </div>
                            <div className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">
                              {formatDate(approval.createdAt)}
                            </div>
                            {approval.notes ? (
                              <div className="mt-2 text-sm leading-6 text-slate-600">
                                {approval.notes}
                              </div>
                            ) : null}
                          </div>
                        ))
                      ) : (
                        <div className="text-sm leading-7 text-slate-500">
                          Approval and moderation history will populate here once decisions are recorded on your contestant profile.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <EmptyState
                  title="Select an application"
                  description="Choose a registration to see its timeline, review history, and organizer decision trail."
                />
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === "profiles" ? (
        <div className="space-y-6">
          <Panel className="rounded-[28px]">
            <div className="flex items-center gap-3">
              <Trophy className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  My live profiles
                </div>
                <h3 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Profiles already in competition
                </h3>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <Input
                value={profileSearch}
                onChange={(event) => {
                  setProfileSearch(event.target.value);
                  setProfilesSkip(0);
                }}
                placeholder="Search profiles by display name or competition..."
              />
              <Select
                value={profileStatusFilter}
                onChange={(event) => {
                  setProfileStatusFilter(event.target.value);
                  setProfilesSkip(0);
                }}
              >
                <option value="ALL">All statuses</option>
                {[
                  "APPROVED",
                  "PENDING_REVIEW",
                  "REJECTED",
                  "DISQUALIFIED",
                  "ARCHIVED",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {profilesQuery.data?.items.length ? (
                profilesQuery.data.items.map((profile) => (
                  <article
                    key={profile.id}
                    className={`overflow-hidden rounded-[22px] border bg-white transition ${
                      activeProfileId === profile.id
                        ? "border-[#5F673D]/24 shadow-[0_18px_42px_rgba(95,103,61,0.12)]"
                        : "border-black/6"
                    }`}
                  >
                    <div className="relative h-40 overflow-hidden bg-[linear-gradient(135deg,#5E673A_0%,#8B7A4C_100%)]">
                      {profile.competitionBannerImageUrl ? (
                        <Image
                          src={profile.competitionBannerImageUrl}
                          alt={profile.competitionTitle || profile.displayName}
                          fill
                          sizes="(min-width: 1280px) 22vw, 100vw"
                          className="object-cover"
                        />
                      ) : null}
                      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,39,0.08),rgba(17,24,39,0.78)_100%)]" />
                      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/72">
                          {profile.competitionTitle || "Competition"}
                        </div>
                        <div className="mt-1 text-xl font-semibold tracking-[-0.04em]">
                          {profile.displayName}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <StatusBadge value={profile.status} />
                        <div className="text-sm text-slate-500">
                          Rank {profile.rankCached ?? "--"}
                        </div>
                      </div>

                      <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
                        <div className="rounded-[16px] bg-[#F5F2E9] px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                            Votes
                          </div>
                          <div className="mt-1 font-semibold text-slate-950">
                            {formatCompactNumber(profile.totalVotesCached)}
                          </div>
                        </div>
                        <div className="rounded-[16px] bg-[#F5F2E9] px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                            Shares
                          </div>
                          <div className="mt-1 font-semibold text-slate-950">
                            {formatCompactNumber(profile.shareClicks)}
                          </div>
                        </div>
                        <div className="rounded-[16px] bg-[#F5F2E9] px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                            Final score
                          </div>
                          <div className="mt-1 font-semibold text-slate-950">
                            {profile.finalScoreCached}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <Link href={`/competitions/${profile.competitionId}`}>
                          <Button variant="secondary">
                            Open competition
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          onClick={() => setSelectedProfileId(profile.id)}
                          variant={activeProfileId === profile.id ? "primary" : "ghost"}
                        >
                          {activeProfileId === profile.id ? "Editing" : "Edit profile"}
                        </Button>
                      </div>
                    </div>
                  </article>
                ))
              ) : profilesQuery.isLoading ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Loading your profiles...
                </div>
              ) : (
                <EmptyState
                  title="No live contestant profiles yet"
                  description="Approved registrations will turn into profiles and show up here with links back to their competitions."
                />
              )}
            </div>

            <div className="mt-5">
              <PaginationControls
                count={profilesQuery.data?.count ?? 0}
                skip={profilesSkip}
                take={profilesTake}
                onPageChange={setProfilesSkip}
                onPageSizeChange={(nextTake) => {
                  setProfilesTake(nextTake);
                  setProfilesSkip(0);
                }}
                itemLabel="profiles"
              />
            </div>
          </Panel>

          <Panel className="rounded-[28px]">
            <div className="flex items-center gap-3">
              <PenSquare className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Profile editor
                </div>
                <h3 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Refine your public contestant profile
                </h3>
              </div>
            </div>

            <div className="mt-5">
              {selectedProfileQuery.data ? (
                <LiveProfileEditor
                  key={selectedProfileQuery.data.id}
                  profile={selectedProfileQuery.data}
                  onSaveProfile={(payload) => {
                    setStatusMessage(null);
                    updateProfileMutation.mutate(payload);
                  }}
                  onSaveSocialLinks={(items) => {
                    setStatusMessage(null);
                    updateSocialLinksMutation.mutate(items);
                  }}
                  onUploadImage={uploadProfileImage}
                  saveProfilePending={updateProfileMutation.isPending}
                  saveSocialLinksPending={updateSocialLinksMutation.isPending}
                />
              ) : profilesQuery.isLoading ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Loading your live profile...
                </div>
              ) : (
                <EmptyState
                  title="Choose a live profile"
                  description="Approved contestant profiles can be refined here with updated bio, display copy, and social links."
                />
              )}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === "access-code" ? (
        <RegistrationCodePanel
          profile={selectedProfileQuery.data}
          registrationCode={registrationCodeQuery.data}
          isLoading={registrationCodeQuery.isLoading}
          onCopyMessage={setStatusMessage}
        />
      ) : null}

      {activeTab === "guidance" ? (
        <div className="space-y-6">
          <Panel className="rounded-[28px]">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-[#5F673D]" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5F673D]">
                  Submission states
                </div>
                <h3 className="mt-1 text-2xl font-bold tracking-[-0.05em] text-slate-950">
                  Know what happens next
                </h3>
              </div>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <div className="rounded-[20px] bg-[#F5F2E9] px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <Clock3 className="h-4 w-4 text-[#5F673D]" />
                  Draft and rejected
                </div>
                <div className="mt-2 text-sm leading-7 text-slate-600">
                  These states stay editable. Save changes, then resubmit when you are ready.
                </div>
              </div>
              <div className="rounded-[20px] bg-[#F5F2E9] px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <Sparkles className="h-4 w-4 text-[#5F673D]" />
                  Submitted and under review
                </div>
                <div className="mt-2 text-sm leading-7 text-slate-600">
                  Organizers are reviewing the entry. It stays visible here so you can track progress.
                </div>
              </div>
              <div className="rounded-[20px] bg-[#F5F2E9] px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <CheckCircle2 className="h-4 w-4 text-[#5F673D]" />
                  Approved
                </div>
                <div className="mt-2 text-sm leading-7 text-slate-600">
                  Approved entries become live contestant profiles and can gather votes and shares.
                </div>
              </div>
              <div className="rounded-[20px] bg-[#F5F2E9] px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <XCircle className="h-4 w-4 text-[#8A3B2E]" />
                  Cancelled
                </div>
                <div className="mt-2 text-sm leading-7 text-slate-600">
                  Cancelled submissions remain in your timeline as history, but no longer move forward.
                </div>
              </div>
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
