/**
 * Helpers for /login?redirect=… — where to send the user after login, and
 * whether they came from "Book Now" (so the login screen can show the car).
 */

/** Only same-site paths are allowed: "/book/x?…" yes, "https://…" or "//host" no. */
export function safeRedirect(value: string | null | undefined, fallback = "/dashboard"): string {
  const v = (value ?? "").trim();
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") && !v.startsWith("/login") ? v : fallback;
}

/** /login URL that returns the user to `path` (the current page) afterwards. */
export function loginHref(path: string): string {
  const target = safeRedirect(path, "");
  return target && target !== "/" ? `/login?redirect=${encodeURIComponent(target)}` : "/login";
}

export interface BookingLoginContext {
  slug: string;
  city?: string;
  pickupDate?: string;
  pickupTime?: string;
  returnDate?: string;
  returnTime?: string;
  /** The car page the visitor clicked Book Now on (same search kept). */
  carHref: string;
}

/** Parses a redirect like "/book/creta?city=Noida&pickupDate=…" into booking context. */
export function parseBookingRedirect(redirect: string | null | undefined): BookingLoginContext | null {
  const safe = safeRedirect(redirect, "");
  if (!safe) return null;
  let url: URL;
  try {
    url = new URL(safe, "https://x.invalid");
  } catch {
    return null;
  }
  const match = url.pathname.match(/^\/book\/([a-z0-9-]+)\/?$/i);
  if (!match) return null;
  const q = url.searchParams;
  const get = (k: string) => q.get(k)?.trim() || undefined;
  return {
    slug: match[1],
    city: get("city"),
    pickupDate: get("pickupDate"),
    pickupTime: get("pickupTime"),
    returnDate: get("returnDate"),
    returnTime: get("returnTime"),
    carHref: `/cars/${match[1]}${url.search}`,
  };
}
