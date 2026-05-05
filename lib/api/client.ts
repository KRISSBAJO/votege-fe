import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type Method,
} from "axios";

import type { ApiEnvelope, AuthSession } from "./contracts";

const configuredPrimaryBase =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  "http://localhost:5030/api/v1";
const configuredFallbackBase =
  process.env.NEXT_PUBLIC_API_FALLBACK_URL?.trim() ||
  configuredPrimaryBase;

const apiBaseUrls = Array.from(
  new Set([configuredPrimaryBase, configuredFallbackBase].filter(Boolean)),
);

let preferredBaseUrl = apiBaseUrls[0]!;
let refreshPromise: Promise<void> | null = null;

const http = axios.create({
  timeout: 20_000,
  withCredentials: true,
});

export class ApiClientError extends Error {
  status?: number;
  details?: unknown;

  constructor(message: string, status?: number, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
}

function normalizePath(path: string) {
  return path.startsWith("/") ? path : `/${path}`;
}

function shouldAttemptRefresh(path: string) {
  const normalized = normalizePath(path);
  if (normalized === "/auth/refresh") {
    return false;
  }

  return ![
    "/auth/login",
    "/auth/register",
    "/auth/login/request-otp",
    "/auth/login/verify-otp",
    "/auth/password/request-reset-otp",
    "/auth/password/reset",
  ].some((prefix) => normalized.startsWith(prefix));
}

function extractMessage(payload: unknown) {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    payload.message
  ) {
    const message = payload.message;
    if (Array.isArray(message)) {
      return message.join(", ");
    }

    if (typeof message === "string") {
      return message;
    }
  }

  return "Something went wrong while talking to the API.";
}

function toApiClientError(error: AxiosError) {
  const message = extractMessage(error.response?.data) || error.message;
  return new ApiClientError(message, error.response?.status, error.response?.data);
}

async function refreshSession(baseUrl: string) {
  if (!refreshPromise) {
    refreshPromise = http
      .post<ApiEnvelope<AuthSession>>("/auth/refresh", undefined, {
        baseURL: baseUrl,
        withCredentials: true,
      })
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function requestOnBase<TData>(
  baseUrl: string,
  config: AxiosRequestConfig,
  allowRefresh = true,
): Promise<TData> {
  try {
    const response = await http.request<ApiEnvelope<TData>>({
      ...config,
      baseURL: baseUrl,
      url: normalizePath(String(config.url ?? "")),
      withCredentials: true,
    });

    preferredBaseUrl = baseUrl;
    return response.data.data;
  } catch (error) {
    if (!axios.isAxiosError(error)) {
      throw error;
    }

    if (!error.response) {
      throw new ApiClientError(
        "Could not reach the Votege API. Make sure the backend is running.",
        undefined,
        error,
      );
    }

    if (
      error.response.status === 401 &&
      allowRefresh &&
      shouldAttemptRefresh(String(config.url ?? ""))
    ) {
      try {
        await refreshSession(baseUrl);
        return await requestOnBase<TData>(baseUrl, config, false);
      } catch (refreshError) {
        if (axios.isAxiosError(refreshError)) {
          throw toApiClientError(refreshError);
        }

        throw refreshError;
      }
    }

    throw toApiClientError(error);
  }
}

export async function apiRequest<TData>(config: AxiosRequestConfig) {
  const orderedBaseUrls = [
    preferredBaseUrl,
    ...apiBaseUrls.filter((baseUrl) => baseUrl !== preferredBaseUrl),
  ];

  let lastError: unknown;

  for (const baseUrl of orderedBaseUrls) {
    try {
      return await requestOnBase<TData>(baseUrl, config);
    } catch (error) {
      lastError = error;
      if (error instanceof ApiClientError && error.status) {
        throw error;
      }
    }
  }

  throw lastError;
}

export function apiGet<TData>(
  url: string,
  config?: Omit<AxiosRequestConfig, "url" | "method">,
) {
  return apiRequest<TData>({ ...config, method: "GET", url });
}

export function apiPost<TData>(
  url: string,
  data?: unknown,
  config?: Omit<AxiosRequestConfig, "url" | "method" | "data">,
) {
  return apiRequest<TData>({ ...config, method: "POST", url, data });
}

export function apiPatch<TData>(
  url: string,
  data?: unknown,
  config?: Omit<AxiosRequestConfig, "url" | "method" | "data">,
) {
  return apiRequest<TData>({ ...config, method: "PATCH", url, data });
}

export function apiPut<TData>(
  url: string,
  data?: unknown,
  config?: Omit<AxiosRequestConfig, "url" | "method" | "data">,
) {
  return apiRequest<TData>({ ...config, method: "PUT", url, data });
}

export function apiDelete<TData>(
  url: string,
  config?: Omit<AxiosRequestConfig, "url" | "method">,
) {
  return apiRequest<TData>({ ...config, method: "DELETE" as Method, url });
}

export function buildApiUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
) {
  const url = new URL(normalizePath(path).slice(1), `${preferredBaseUrl}/`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") {
        continue;
      }

      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}
