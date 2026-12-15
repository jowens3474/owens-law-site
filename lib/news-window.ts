// Pure helper for the Google News window. No imports, so node --test can load
// this file directly.

const NEWS_WINDOW_MS = 48 * 60 * 60 * 1000;

// True when the ISO timestamp parses and falls within the last 48 hours.
export function inNewsWindow(publishedIso: string, nowMs: number): boolean {
  const t = Date.parse(publishedIso);
  return Number.isFinite(t) && t >= nowMs - NEWS_WINDOW_MS;
}
