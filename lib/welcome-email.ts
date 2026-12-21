// Welcome email for new free-newsletter (The Morning Dispatch) signups.
//
// Copy rules: say only what the repo guarantees. The digest is a Resend
// Broadcast of the day's new Wire stories, sent only on days with new stories.
// No send time, no "daily", no topic promises. No unsubscribe link here: the
// merge tag is only filled in for Broadcasts, so the email points to the one
// in each digest instead.

import { createHash } from "node:crypto";
import { tagUrl } from "../scripts/lib/utm.mjs";

export const WELCOME_FROM = "The Jackson Wire <brief@thejacksonwire.com>";
export const WELCOME_SUBJECT = "Welcome to The Morning Dispatch";
const SITE_URL = "https://www.thejacksonwire.com";
const UTM = { source: "newsletter", medium: "email", campaign: "welcome" };

const LINKS = [
  { label: "The Jackson Wire home page", path: "/" },
  { label: "Trash pickup schedule and holidays", path: "/trash-pickup" },
  { label: "Boil water notices page", path: "/boil-water-notices" },
];

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Stable per-address key so a double-submit does not send two welcomes.
 * SHA-256 of audienceId:email, so no raw address appears (72 chars).
 */
export function welcomeIdempotencyKey(audienceId: string, email: string): string {
  const hex = createHash("sha256")
    .update(`${audienceId}:${email.trim().toLowerCase()}`)
    .digest("hex");
  return `welcome-${hex}`;
}

export function buildWelcomeEmail(): {
  from: string;
  subject: string;
  html: string;
  text: string;
} {
  const thanks = "Thanks for signing up for The Morning Dispatch from The Jackson Wire.";
  const what =
    "What to expect: a digest of the day's new Jackson Wire stories, sent on days we publish new stories.";
  const spam = "Add brief@thejacksonwire.com to your contacts so it doesn't land in spam.";
  const unsub = "Every Morning Dispatch includes an unsubscribe link at the bottom.";
  const toolsIntro = "Some pages on the site you may find useful:";
  const links = LINKS.map((l) => ({
    label: l.label,
    url: tagUrl(SITE_URL + l.path, UTM) as string,
  }));
  const signoff = "The Jackson Wire";

  const text = [
    thanks,
    "",
    what,
    "",
    spam,
    "",
    toolsIntro,
    ...links.map((l) => `- ${l.label}: ${l.url}`),
    "",
    unsub,
    "",
    signoff,
    "",
  ].join("\n");

  const html = [
    "<!doctype html>",
    '<html><body style="font-family: Georgia, serif; line-height: 1.5; color: #111;">',
    `<p>${escapeHtml(thanks)}</p>`,
    `<p>${escapeHtml(what)}</p>`,
    `<p>${escapeHtml(spam)}</p>`,
    `<p>${escapeHtml(toolsIntro)}</p>`,
    "<ul>",
    ...links.map((l) => `<li><a href="${escapeHtml(l.url)}">${escapeHtml(l.label)}</a></li>`),
    "</ul>",
    `<p>${escapeHtml(unsub)}</p>`,
    `<p>${escapeHtml(signoff)}</p>`,
    "</body></html>",
  ].join("\n");

  return { from: WELCOME_FROM, subject: WELCOME_SUBJECT, html, text };
}
