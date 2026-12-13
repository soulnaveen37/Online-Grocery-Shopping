/**
 * Only allow same-site relative redirects (prevents open redirects via ?next=).
 *
 * Browsers strip tab/newline characters and treat "\" like "/" when parsing URLs, so a naive
 * prefix check can be bypassed (e.g. "/\t/evil.com" becomes "//evil.com"). We therefore reject
 * control characters outright, then parse with the WHATWG URL parser against a fixed origin and
 * require the result to stay on that origin.
 */
const BASE = "http://freshcart.internal";

export function safeNext(next: string | null | undefined, fallback = "/") {
  if (!next) return fallback;
  if (/[\u0000-\u001F\u007F]/.test(next)) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;

  let url: URL;
  try {
    url = new URL(next, BASE);
  } catch {
    return fallback;
  }
  if (url.origin !== BASE) return fallback;

  const path = url.pathname + url.search + url.hash;
  if (path.startsWith("/login") || path.startsWith("/register") || path.startsWith("/auth/")) return fallback;
  return path;
}
