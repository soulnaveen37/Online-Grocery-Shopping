/**
 * Thin fetch wrapper for the Spring Boot API (proxied same-origin under /api).
 * - Sends cookies (HttpOnly JWT `FC_TOKEN`).
 * - Adds the CSRF header from the `XSRF-TOKEN` cookie on mutating requests.
 * - Turns RFC 7807 Problem Details into a typed ApiError.
 */

export class ApiError extends Error {
  status: number;
  title: string;
  fieldErrors: Record<string, string>;

  constructor(status: number, title: string, detail: string, fieldErrors: Record<string, string> = {}) {
    super(detail || title);
    this.name = "ApiError";
    this.status = status;
    this.title = title;
    this.fieldErrors = fieldErrors;
  }
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function readCookie(name: string, cookieString = typeof document === "undefined" ? "" : document.cookie) {
  const match = cookieString.split("; ").find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

let csrfPromise: Promise<void> | null = null;

/** Make sure the XSRF-TOKEN cookie exists before the first write. */
async function ensureCsrf() {
  if (readCookie("XSRF-TOKEN")) return;
  csrfPromise ??= fetch("/api/auth/csrf", { credentials: "include" })
    .then(() => undefined)
    .finally(() => {
      csrfPromise = null;
    });
  await csrfPromise;
}

export async function parseError(res: Response): Promise<ApiError> {
  let body: { title?: string; detail?: string; errors?: Record<string, string> } = {};
  try {
    body = await res.json();
  } catch {
    /* non-JSON error */
  }
  const fallback =
    res.status === 401
      ? "Please sign in to continue."
      : res.status === 403
        ? "You don't have access to this."
        : res.status === 429
          ? "Too many attempts. Please wait a minute and try again."
          : res.status >= 500
            ? "Something went wrong on our side. Please try again."
            : "Request failed.";
  return new ApiError(res.status, body.title ?? fallback, body.detail ?? fallback, body.errors ?? {});
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const method = (init.method ?? (init.json !== undefined ? "POST" : "GET")).toUpperCase();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");

  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }

  if (MUTATING.has(method)) {
    await ensureCsrf();
    const token = readCookie("XSRF-TOKEN");
    if (token) headers.set("X-XSRF-TOKEN", token);
  }

  const res = await fetch(path, { ...init, method, headers, body, credentials: "include" });
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Build a query string, skipping empty values. */
export function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
