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
// USD per million tokens, from Groq's models page as read on 2026-12-13.
export const PRICES = {
  "openai/gpt-oss-120b": { input: 0.33, output: 0.71 },
  "openai/gpt-oss-20b": { input: 0.17, output: 0.36 },
};
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_WAIT_MS = 60_000;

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
  const usage = { calls: 0, failures: 0, retries: 0, promptTokens: 0, completionTokens: 0 };

  async function once(request) {
    const body = {
      model,
      temperature: 0,
      messages: [
        { role: "system", content: String(request?.system ?? "") },
        { role: "user", content: String(request?.user ?? "") },
      ],
    };
    if (request?.json) body.response_format = { type: "json_object" };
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
      if (!res.ok) throw new Error(`verifier HTTP ${res.status}`);
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("verifier reply is not JSON");
      }
      usage.promptTokens += Number(data?.usage?.prompt_tokens) || 0;
      usage.completionTokens += Number(data?.usage?.completion_tokens) || 0;
      return parseJsonObject(data?.choices?.[0]?.message?.content);
    }
  }

  const call = async (request) => {
    usage.calls++;
    try {
      return await once(request);
    } catch (err) {
      usage.failures++;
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
