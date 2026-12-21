// The verifier's model: an OpenAI-compatible chat endpoint (Groq in production).
// It satisfies the gate's model interface: request { role, system, user, json }
// in, a plain object out. The writer is DeepSeek, so using Groq keeps the gate's
// rule that verifier and writer are different providers.
//
// Usage and an estimated cost are counted on the returned function
// (model.usage, model.estimateUsd()). The estimate uses the prices below and is
// for monitoring the approved budget; the provider's bill is authoritative.

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const DEFAULT_VERIFY_MODEL = "openai/gpt-oss-120b";
// USD per million tokens, from Groq's models page as read on 2026-12-12.
export const PRICES = {
  "openai/gpt-oss-120b": { input: 0.33, output: 0.71 },
  "openai/gpt-oss-20b": { input: 0.17, output: 0.36 },
};
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_WAIT_MS = 60_000;
const MAX_COMPLETION_TOKENS = 8192;

// The one pattern for provider error types and codes (exported for tests).
export const SAFE_IDENT = /^[A-Za-z0-9_.-]{1,64}$/;
const safeIdent = (v) => (typeof v === "string" && SAFE_IDENT.test(v) ? v : undefined);

// Provider error text for the sealed record only: ids, emails and tokens
// redacted, whitespace collapsed, capped at 300 characters.
export function sanitizeMessage(value) {
  if (typeof value !== "string") return undefined;
  return value
    .replace(/\b(?:org|proj|req|user)_[A-Za-z0-9]+/g, "<id>")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "<email>")
    .replace(/\b(?:gsk_|sk-)[A-Za-z0-9_-]+/g, "<token>")
    .replace(/[A-Za-z0-9_-]{32,}/g, "<token>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Parse a model reply that should be one JSON object. Some models wrap it in
// prose or a code fence; take the outermost braces. Anything else is an error.
export function parseJsonObject(content) {
  if (typeof content !== "string" || !content.trim()) throw new Error("empty model reply");
  const tryParse = (s) => {
    try {
      const v = JSON.parse(s);
      return v && typeof v === "object" && !Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  };
  const direct = tryParse(content.trim());
  if (direct) return direct;
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  const inner = start >= 0 && end > start ? tryParse(content.slice(start, end + 1)) : null;
  if (inner) return inner;
  throw new Error("model reply is not a JSON object");
}

export function createChatModel({
  apiKey,
  model = DEFAULT_VERIFY_MODEL,
  baseUrl = GROQ_BASE_URL,
  fetchImpl = globalThis.fetch,
  deadline = Number.POSITIVE_INFINITY,
  now = Date.now,
  sleep = defaultSleep,
  maxAttempts = 5,
} = {}) {
  if (!apiKey) throw new Error("verifier API key is missing");
  const usage = { calls: 0, failures: 0, retries: 0, promptTokens: 0, completionTokens: 0, unmeteredFailures: 0 };

  async function once(request) {
    const body = {
      model,
      temperature: 0,
      // Caps a runaway claims list; Groq's JSON validator rejects truncated or
      // overlong output.
      max_completion_tokens: MAX_COMPLETION_TOKENS,
      messages: [
        { role: "system", content: String(request?.system ?? "") },
        { role: "user", content: String(request?.user ?? "") },
      ],
    };
    // A short reasoning pass keeps gpt-oss from producing output that the
    // provider's JSON validator rejects.
    if (model.startsWith("openai/gpt-oss")) body.reasoning_effort = "low";
    if (request?.json) body.response_format = { type: "json_object" };
    let fellBack = false;
    for (let attempt = 1; ; attempt++) {
      if (now() > deadline) throw new Error("verification time budget exhausted");
      let res;
      try {
        res = await fetchImpl(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
      } catch (err) {
        if (attempt >= maxAttempts) throw new Error(`verifier request failed (${err?.name ?? "error"})`);
        usage.retries++;
        await sleep(2000 * attempt);
        continue;
      }
      if (res.status === 429 || res.status >= 500) {
        if (attempt >= maxAttempts) throw new Error(`verifier HTTP ${res.status}`);
        const after = Number(res.headers.get("retry-after"));
        const wait = Math.min(MAX_WAIT_MS, Number.isFinite(after) && after > 0 ? after * 1000 : 2000 * 2 ** attempt);
        if (now() + wait > deadline) throw new Error("verification time budget exhausted");
        usage.retries++;
        await sleep(wait);
        continue;
      }
      if (!res.ok) {
        // Diagnostics only. failed_generation is the model's raw output and is
        // never kept, only whether it was present.
        const errBody = await res.json().catch(() => null);
        const e = errBody?.error;
        const err = new Error(`verifier HTTP ${res.status}`);
        err.status = Number.isInteger(res.status) ? res.status : undefined;
        err.type = safeIdent(e?.type);
        err.code = safeIdent(e?.code);
        err.hasFailedGeneration = typeof e?.failed_generation === "string" && e.failed_generation.length > 0;
        err.providerMessage = sanitizeMessage(e?.message);
        // Groq rejects JSON-mode output it cannot validate. Retry once without
        // response_format; parseJsonObject copes with prose or code fences.
        const jsonValidateFailed =
          res.status === 400 &&
          (e?.code === "json_validate_failed" || (e?.type === "invalid_request_error" && err.hasFailedGeneration));
        if (jsonValidateFailed && body.response_format && !fellBack) {
          fellBack = true;
          delete body.response_format;
          usage.retries++;
          continue;
        }
        throw err;
      }
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("verifier reply is not JSON");
      }
      usage.promptTokens += Number(data?.usage?.prompt_tokens) || 0;
      usage.completionTokens += Number(data?.usage?.completion_tokens) || 0;
      try {
        return parseJsonObject(data?.choices?.[0]?.message?.content);
      } catch (err) {
        err.metered = true;
        throw err;
      }
    }
  }

  const call = async (request) => {
    usage.calls++;
    try {
      return await once(request);
    } catch (err) {
      usage.failures++;
      // A failed call may not report tokens, so its usage is unknown, not zero.
      if (err?.metered !== true) usage.unmeteredFailures++;
      call.lastError = {
        status: Number.isInteger(err?.status) ? err.status : undefined,
        type: safeIdent(err?.type),
        code: safeIdent(err?.code),
        hasFailedGeneration: err?.hasFailedGeneration === true,
        message: sanitizeMessage(err?.providerMessage),
      };
      throw err;
    }
  };
  call.usage = usage;
  call.modelId = model;
  call.estimateUsd = () => {
    const p = PRICES[model];
    if (!p) return null;
    return (usage.promptTokens * p.input + usage.completionTokens * p.output) / 1_000_000;
  };
  return call;
}
