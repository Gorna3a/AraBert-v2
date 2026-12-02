const DEFAULT_LOCAL_API_URL = "http://127.0.0.1:8000";
const STORAGE_KEY = "arabert_playground_backend_url";
export const BACKEND_CHANGE_EVENT = "arabert-backend-url-changed";
let inMemoryRuntimeUrl: string | null = null;

export function normalizeBackendUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) {
    throw new Error("Backend URL cannot be empty.");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Enter a valid URL starting with http:// or https://");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Backend URL must start with http:// or https://");
  }
  return trimmed;
}

export function getDefaultBackendUrl(): string {
  const runtimeGlobal =
    typeof window !== "undefined" ? window.__ARABERT_CONFIG__?.apiUrl?.trim() : "";
  if (runtimeGlobal) {
    return runtimeGlobal.replace(/\/+$/, "");
  }
  const envUrl = import.meta.env.VITE_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  return DEFAULT_LOCAL_API_URL;
}

function safeReadStorage(): string {
  try {
    if (typeof window !== "undefined" && typeof window.localStorage?.getItem === "function") {
      const val = (window.localStorage.getItem(STORAGE_KEY) ?? "").trim();
      if (val) return val;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return inMemoryRuntimeUrl ?? "";
}

function safeWriteStorage(value: string | null): void {
  inMemoryRuntimeUrl = value;
  try {
    if (typeof window !== "undefined" && typeof window.localStorage?.setItem === "function") {
      if (value === null) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, value);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function syncBackendUrlFromQuery(): string | null {
  try {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    const paramUrl = params.get("backend");
    if (!paramUrl) return null;
    const normalized = normalizeBackendUrl(paramUrl);
    safeWriteStorage(normalized);
    return normalized;
  } catch {
    return null;
  }
}

export function getBackendUrl(): string {
  const fromQuery = syncBackendUrlFromQuery();
  if (fromQuery) return fromQuery;

  const stored = safeReadStorage();
  if (stored) {
    try {
      return normalizeBackendUrl(stored);
    } catch {
      safeWriteStorage(null);
    }
  }

  return getDefaultBackendUrl();
}

export function hasCustomBackendUrl(): boolean {
  return Boolean(safeReadStorage());
}

export function setRuntimeBackendUrl(rawUrl: string): string {
  const normalized = normalizeBackendUrl(rawUrl);
  safeWriteStorage(normalized);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(BACKEND_CHANGE_EVENT));
  }
  return normalized;
}

export function resetRuntimeBackendUrl(): string {
  safeWriteStorage(null);
  const fallback = getDefaultBackendUrl();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(BACKEND_CHANGE_EVENT));
  }
  return fallback;
}

export function buildShareablePlaygroundUrl(backendUrl: string): string {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.searchParams.set("backend", backendUrl.replace(/\/+$/, ""));
  return url.toString();
}
