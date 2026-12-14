// Free-newsletter signup flow: validate, add the contact, and send a one-time
// welcome email when (and only when) the contact was newly created.
// Relative imports only so node:test can load it; the Resend calls are
// injected by the route (and by the tests).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SubscribeDeps {
  /** HTTP status of the contact lookup. May throw. */
  lookupStatus: (audienceId: string, email: string) => Promise<number>;
  /** Send the welcome. Must report status only. May throw. */
  sendWelcome: (email: string) => Promise<{ ok: boolean; status: number }>;
}

export interface SubscribeResult {
  status: number;
  body: { ok: true } | { error: string };
}

const GENERIC_FAIL = "Couldn't complete signup right now. Try again shortly.";

export async function subscribe(
  rawEmail: unknown,
  env: { apiKey?: string; audienceId?: string },
  deps: SubscribeDeps,
): Promise<SubscribeResult> {
  if (typeof rawEmail !== "string" || !EMAIL_RE.test(rawEmail.trim())) {
    return { status: 400, body: { error: "Enter a valid email address." } };
  }
  const email = rawEmail.trim();

  const { apiKey, audienceId } = env;
  if (!apiKey || !audienceId) {
    return { status: 503, body: { error: "Newsletter signup is not configured yet." } };
  }

  // Only a definitive 404 means the contact is new. Anything else, including
  // a thrown error, means no welcome. Never affects the signup itself.
  let isNew = false;
  try {
    isNew = (await deps.lookupStatus(audienceId, email)) === 404;
  } catch {
    isNew = false;
  }

  try {
    const res = await fetch(
      `https://api.resend.com/audiences/${audienceId}/contacts`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, unsubscribed: false }),
      },
    );

    if (res.ok) {
      if (isNew) await welcome(email, deps);
      return { status: 200, body: { ok: true } };
    }

    // Resend's duplicate-contact response varies by API version -- treat it
    // as a successful (idempotent) signup rather than an error.
    let data: { message?: string; name?: string } | null = null;
    try {
      data = await res.json();
    } catch {
      // non-JSON error body; fall through to generic handling below
    }
    const message = (data?.message ?? "").toLowerCase();
    const alreadyExists =
      message.includes("already exists") || message.includes("already a contact");
    if (alreadyExists) {
      return { status: 200, body: { ok: true } };
    }

    console.error(
      `[subscribe] Resend contacts API error: HTTP ${res.status} ${data?.name ?? ""} ${data?.message ?? ""}`,
    );
    return { status: 502, body: { error: GENERIC_FAIL } };
  } catch (e) {
    console.error("[subscribe] Resend request failed:", (e as Error).message);
    return { status: 502, body: { error: GENERIC_FAIL } };
  }
}

// Never throws and never changes the signup response. Logs the status code
// only: no response body, no address.
async function welcome(email: string, deps: SubscribeDeps): Promise<void> {
  try {
    const r = await deps.sendWelcome(email);
    if (!r.ok) console.error(`[subscribe] welcome email HTTP ${r.status}`);
  } catch {
    console.error("[subscribe] welcome email request failed");
  }
}
