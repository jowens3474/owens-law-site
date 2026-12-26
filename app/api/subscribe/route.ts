// Newsletter signup endpoint. Adds the submitted email to the Resend
// audience used for The Jackson Wire's daily brief and, for a newly created
// contact, sends a one-time welcome email (see lib/subscribe-flow.ts). Plain
// fetch against the Resend REST API -- no resend npm package.
//
// Requires RESEND_API_KEY and RESEND_AUDIENCE_ID as runtime environment
// variables on the site host (not just in GitHub Actions). See
// docs/NEWSLETTER-SETUP.md.

import { getContactStatus, sendEmailStatus } from "@/lib/resend";
import { subscribe } from "@/lib/subscribe-flow";
import { buildWelcomeEmail, welcomeIdempotencyKey } from "@/lib/welcome-email";

// Best-effort, per-instance rate limit: a Map of ip -> attempt timestamps.
// This resets on every deploy/cold start and isn't shared across instances,
// so it's just a damper against naive bots, not a real rate limiter.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const attempts = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  // Evict every IP whose window has fully expired so the map stays bounded
  // by recent traffic instead of growing for the life of the instance.
  for (const [key, times] of attempts) {
    if (times.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) {
      attempts.delete(key);
    }
  }
  const history = (attempts.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );
  history.push(now);
  attempts.set(ip, history);
  return history.length > RATE_LIMIT_MAX;
}

function clientIp(req: Request): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (isRateLimited(ip)) {
    return Response.json(
      { error: "Too many attempts. Try again in a minute." },
      { status: 429 },
    );
  }

  let email: unknown;
  try {
    const body = await req.json();
    email = body?.email;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { status, body } = await subscribe(
    email,
    {
      apiKey: process.env.RESEND_API_KEY,
      audienceId: process.env.RESEND_AUDIENCE_ID,
    },
    {
      lookupStatus: getContactStatus,
      sendWelcome: (to, audienceId, signal) => {
        const { from, subject, html, text } = buildWelcomeEmail();
        return sendEmailStatus(
          { from, to, subject, html, text },
          welcomeIdempotencyKey(audienceId, to),
          signal,
        );
      },
    },
  );
  return Response.json(body, { status });
}
