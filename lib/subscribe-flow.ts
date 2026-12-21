// Free-newsletter signup flow: validate, add the contact, and send a one-time
// welcome email when the contact was newly created.
// Relative imports only so node:test can load it; the Resend calls are
// injected by the route (and by the tests).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WELCOME_TIMEOUT_MS = 8000;

export interface SubscribeDeps {
  /** HTTP status of the contact lookup. May throw. A hint only. */
  lookupStatus: (audienceId: string, email: string) => Promise<number>;
  /** Send the welcome. Must report status only. May throw. */
  sendWelcome: (
    email: string,
    audienceId: string,
    signal?: AbortSignal,
  ) => Promise<{ ok: boolean; status: number }>;
}

export interface SubscribeResult {
  status: number;
  body: { ok: true } | { error: string };
}

const GENERIC_FAIL = "Couldn't complete signup right now. Try again shortly.";

export async function subscribe(
  rawEmail: unknown,
  env: { apiKey?: string; audienceId?: string; welcomeTimeoutMs?: number },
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

  // The lookup is a hint only: 200 means the contact exists, 404 means new,
  // anything else (including a throw) is unknown. Never affects the signup.
  // Tradeoff: if the lookup is inconclusive (500 or throw) and the contact
  // already exists, a create response with an id sends one welcome on
  // resubscribe. The bound is the 24h Idempotency-Key window. If Resend's
  // duplicate create is an upsert that returns an id, existing contacts can
  // get a welcome in that case.
  let lookup: number | "threw";
  try {
    lookup = await deps.lookupStatus(audienceId, email);
  } catch {
    lookup = "threw";
  }
  if (lookup !== 200 && lookup !== 404) {
    console.error(`[subscribe] contact lookup inconclusive: ${lookup}`);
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

    let data: { id?: unknown; message?: string; name?: string } | null = null;
    try {
      data = await res.json();
    } catch {
      // non-JSON body; handled below
    }

    if (res.ok) {
      if (lookup === 200) {
        skip(200, "existing contact");
      } else if (typeof data?.id !== "string" || !data.id) {
        skip(res.status, "create response had no contact id");
      } else {
        await welcome(email, audienceId, deps, env.welcomeTimeoutMs ?? WELCOME_TIMEOUT_MS);
      }
      return { status: 200, body: { ok: true } };
    }

    // Resend's duplicate-contact response varies by API version -- treat it
    // as a successful (idempotent) signup rather than an error.
    const message = (data?.message ?? "").toLowerCase();
    const duplicate =
      res.status === 409 ||
      ((res.status === 400 || res.status === 422) && message.includes("already exist")) ||
      message.includes("already exists") ||
      message.includes("already a contact");
    if (duplicate) {
      skip(res.status, "duplicate contact");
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

// Status and reason only: never an address, request body, or response body.
function skip(status: number | string, reason: string): void {
  console.error(`[subscribe] welcome skipped: ${status} ${reason}`);
}

// Never throws and never changes the signup response. Logs the status code
// only: no response body, no address.
async function welcome(
  email: string,
  audienceId: string,
  deps: SubscribeDeps,
  timeoutMs: number,
): Promise<void> {
  const signal = AbortSignal.timeout(timeoutMs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), timeoutMs);
  });
  try {
    const r = await Promise.race([deps.sendWelcome(email, audienceId, signal), timedOut]);
    if (r === "timeout") skip("timeout", "welcome send timed out");
    else if (!r.ok) console.error(`[subscribe] welcome email HTTP ${r.status}`);
  } catch {
    skip(signal.aborted ? "timeout" : "threw", "welcome send failed");
  } finally {
    clearTimeout(timer);
  }
}
