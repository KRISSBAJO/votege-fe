import { mediaApi } from "@/lib/api";
import type {
  MediaAsset,
  MediaProvider,
  MediaType,
  MediaUploadTarget,
} from "@/lib/api/contracts";

type UploadManagedFileOptions = {
  provider?: MediaProvider;
  type?: MediaType;
  competitionId?: string;
  contestantId?: string;
  purpose?: string;
};

export function inferManagedMediaType(file: File): MediaType {
  if (file.type.startsWith("image/")) {
    return "IMAGE";
  }

  if (file.type.startsWith("video/")) {
    return "VIDEO";
  }

  if (file.type.startsWith("audio/")) {
    return "AUDIO";
  }

  return "DOCUMENT";
}

export function getPreferredMediaProvider(): MediaProvider | undefined {
  const uploadsEnabled =
    process.env.NEXT_PUBLIC_PROVIDER_MEDIA_UPLOADS_ENABLED === "true";

  if (!uploadsEnabled) {
    return undefined;
  }

  if (process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim()) {
    return "CLOUDINARY";
  }

  return undefined;
}

export async function uploadToManagedTarget(
  target: MediaUploadTarget,
  file: File,
) {
  if (target.method === "PUT") {
    const response = await fetch(target.uploadUrl, {
      method: "PUT",
      headers: target.headers,
      body: file,
    });

    if (!response.ok) {
      throw new Error("The direct upload to storage failed.");
    }

    return {
      byteSize: file.size,
      storageKey: target.asset.storageKey ?? undefined,
    };
  }

  const formData = new FormData();
  Object.entries(target.formFields ?? {}).forEach(([key, value]) => {
    formData.append(key, value);
  });
  formData.append(target.fileFieldName || "file", file);

  const response = await fetch(target.uploadUrl, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Cloudinary rejected the upload.");
  }

  const payload = (await response.json()) as Record<string, unknown>;

  return {
    storageKey:
      typeof payload.public_id === "string"
        ? payload.public_id
        : target.asset.storageKey ?? undefined,
    secureUrl:
      typeof payload.secure_url === "string" ? payload.secure_url : undefined,
    publicUrl:
      typeof payload.secure_url === "string" ? payload.secure_url : undefined,
    thumbnailUrl:
      typeof payload.secure_url === "string" ? payload.secure_url : undefined,
    byteSize: typeof payload.bytes === "number" ? payload.bytes : file.size,
    width: typeof payload.width === "number" ? payload.width : undefined,
    height: typeof payload.height === "number" ? payload.height : undefined,
    durationSeconds:
      typeof payload.duration === "number"
        ? Math.round(payload.duration)
        : undefined,
    version:
      typeof payload.version === "number" || typeof payload.version === "string"
        ? String(payload.version)
        : undefined,
    etag: typeof payload.etag === "string" ? payload.etag : undefined,
  };
}

export async function uploadManagedFile(
  file: File,
  options: UploadManagedFileOptions = {},
): Promise<MediaAsset> {
  const target = await mediaApi.initiateUpload({
    provider: options.provider ?? getPreferredMediaProvider(),
    type: options.type ?? inferManagedMediaType(file),
    originalFilename: file.name,
    mimeType: file.type || undefined,
    byteSize: file.size,
    competitionId: options.competitionId,
    contestantId: options.contestantId,
    purpose: options.purpose,
  });

  const completionPayload = await uploadToManagedTarget(target, file);
  return mediaApi.completeUpload(target.asset.id, completionPayload);
}
