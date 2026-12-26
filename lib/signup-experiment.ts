// Growth experiment: sign-up offers where readers are most engaged (inside
// Morning Briefs, on the phone home page, and a bottom bar for visitors who
// arrive from Facebook, Instagram or Threads). Each placement has one flag;
// set it to false to turn that placement off. Pure functions only, so
// node --test can load this file.

export const SOCIAL_BAR_ENABLED = true;
export const BRIEF_SIGNUP_ENABLED = true;
export const HOME_LEAD_SIGNUP_ENABLED = true;

// How long a closed bar stays away, in days.
export const BAR_DISMISS_DAYS = 14;
// How far down the story a visitor must have read before the bar appears.
export const BAR_MIN_SCROLL = 0.4;

// Items in a Morning Brief are a numbered list, not prose, so the prose rule
// in mid-signup.ts never applies. A brief with four or more items gets the
// box after item 2; shorter briefs get none.
export function briefSignupAfter(itemCount: number): number | null {
  return itemCount >= 4 ? 2 : null;
}

const SOCIAL_SOURCE = /^(facebook|fb|instagram|ig|threads)$/i;
const SOCIAL_HOSTS = ["facebook.com", "fb.com", "instagram.com", "threads.net"];

// True when the visit came from Facebook, Instagram or Threads: a fbclid or a
// social utm_source in the address, or a social referrer (including the
// Facebook Android app).
export function isSocialArrival({
  search,
  referrer,
}: {
  search: string;
  referrer: string;
}): boolean {
  try {
    const params = new URLSearchParams(search);
    if (params.has("fbclid")) return true;
    if (SOCIAL_SOURCE.test(params.get("utm_source") ?? "")) return true;
  } catch {
    // Fall through to the referrer checks.
  }
  if (!referrer) return false;
  if (referrer.toLowerCase().startsWith("android-app://com.facebook")) {
    return true;
  }
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return SOCIAL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export function shouldShowBar({
  social,
  subscribed,
  dismissedAt,
  now,
  scrolledFraction,
}: {
  social: boolean;
  subscribed: boolean;
  dismissedAt: number | null;
  now: number;
  scrolledFraction: number;
}): boolean {
  if (!social || subscribed) return false;
  if (
    dismissedAt !== null &&
    now - dismissedAt < BAR_DISMISS_DAYS * 24 * 60 * 60 * 1000
  ) {
    return false;
  }
  return scrolledFraction >= BAR_MIN_SCROLL;
}
