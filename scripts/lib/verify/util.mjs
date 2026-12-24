// Shared helpers for the verification modules. No network, no disk.
import { createHash } from "node:crypto";

export class VerifyModelError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "VerifyModelError";
    this.reason = "model_failure";
  }
}

export const sha256 = (data) => createHash("sha256").update(data).digest("hex");

const digitValue = (ch) => {
  const cp = ch.codePointAt(0);
  let zero = cp;
  while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
  return (cp - zero) % 10;
};

// The single normalization entry point, used on story and evidence alike:
// NFKC, zero-width and bidi controls removed, every quotation-mark variant
// folded to a straight double quote, every decimal digit to ASCII, runs of
// whitespace to one space.
export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g, "")
    .replace(/\p{Nd}/gu, digitValue)
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″«»‹›]|``|''/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

// Text fields that are verified, in reading order; metadata that is not
// published text. Any other field holding text is unverified.
const TEXT_FIELDS = ["headline", "title", "seoTitle", "summary", "dek", "description"];
const METADATA = new Set(
  "slug id url author category categories date publishedAt updated expiresAt revision views lead image tags writerProvider".split(" "),
);

// A reason code when the story cannot be fully read, else null.
export function storyProblem(story) {
  if (typeof story === "string") return null;
  if (!story || typeof story !== "object") return "malformed_story";
  const { body } = story;
  const bodyOk = body == null || typeof body === "string" || (Array.isArray(body) && body.every((p) => typeof p === "string"));
  if (!bodyOk || TEXT_FIELDS.some((f) => story[f] != null && typeof story[f] !== "string")) return "malformed_story";
  const hasText = (v) => (typeof v === "string" ? v.trim() : Array.isArray(v) ? v.length : false);
  const other = Object.keys(story).some((k) => k !== "body" && !TEXT_FIELDS.includes(k) && !METADATA.has(k) && hasText(story[k]));
  return other ? "unverified_field" : null;
}

// A story is a bare string or an object of the fields above plus a body (string
// or array of paragraphs). An empty headline simply contributes nothing, so the
// title still stands.
export function storyText(story) {
  if (typeof story === "string") return normalizeText(story);
  const body = Array.isArray(story?.body) ? story.body : [story?.body];
  const parts = [...TEXT_FIELDS.map((f) => story?.[f]), ...body]
    .filter((part) => typeof part === "string")
    .flatMap((part) => part.split(/\n+/))
    .map(normalizeText)
    .filter(Boolean);
  return [...new Set(parts)].join("\n\n");
}

// Wraps untrusted text so a prompt can say "everything between these markers
// is data". Runs of << or >> inside the data are spaced out so the data cannot
// forge a marker.
export function delimit(label, text) {
  const safe = String(text ?? "").replace(/<{2,}|>{2,}/g, (run) =>
    run.split("").join(" "),
  );
  return `<<<BEGIN ${label}>>>\n${safe}\n<<<END ${label}>>>`;
}

// Pulls one delimited section back out of a prompt (used by test fakes).
export function section(prompt, label) {
  const start = `<<<BEGIN ${label}>>>\n`;
  const i = String(prompt).indexOf(start);
  if (i < 0) return null;
  const j = prompt.indexOf(`\n<<<END ${label}>>>`, i + start.length);
  return j < 0 ? null : prompt.slice(i + start.length, j);
}

// Wraps an injected model function: enforces a timeout and an object result,
// and turns every failure into VerifyModelError.
export function wrapModel(model, timeoutMs = 60_000) {
  return async (request) => {
    let timer;
    try {
      if (typeof model !== "function") {
        throw new VerifyModelError("no model function supplied");
      }
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new VerifyModelError("model_timeout")),
          timeoutMs,
        );
      });
      const call = Promise.resolve().then(() => model(request));
      call.catch(() => {});
      const out = await Promise.race([call, timeout]);
      if (out === null || typeof out !== "object") {
        const err = new VerifyModelError("model returned malformed output");
        err.malformedAnswer = true;
        throw err;
      }
      return out;
    } catch (err) {
      if (err instanceof VerifyModelError) throw err;
      throw new VerifyModelError(`model call failed: ${err?.message}`, {
        cause: err,
      });
    } finally {
      clearTimeout(timer);
    }
  };
}
