// Chief of Staff assignment intake. The Chief of Staff's weekly review writes
// its desk assignments to an outbox on the publisher's Mac; a publisher-owned
// sender passes them to the Assignments workflow, which runs this code and
// changes one list file. The input is data: every item is checked field by
// field and re-serialized, and anything unexpected rejects the whole batch.
//
// The batch is the Chief of Staff's complete current list for that desk:
// - an item already on the list (same id) is updated, keeping the desk's skip
//   count and the date it was added;
// - an item not on the list is added only if its id is dated within the last
//   NEW_ITEM_DAYS days, so a later resend cannot revive an item the desk has
//   already finished or dropped;
// - a Chief of Staff item missing from the batch is withdrawn;
// - items anyone else added are never touched and stay ahead of the Chief of
//   Staff's items.
import { ASSIGNMENT_TYPES } from "./assignments.mjs";

export const LISTS = { news: "data/assignments.json", sports: "data/sports-assignments.json" };
export const COS = "chief-of-staff";
export const MAX_ITEMS = 10;
export const MAX_PAYLOAD_CHARS = 20000;
export const NEW_ITEM_DAYS = 3;
const LIMITS = { topic: 200, angle: 600, type: 30, source: 300, sources: 5 };
const KEYS = new Set(["id", "topic", "angle", "type", "sources"]);
const ID = /^cos-(\d{4})(\d{2})(\d{2})-[a-z0-9][a-z0-9-]{0,50}$/;
// Control, format (bidi, zero-width, soft hyphen, Unicode tag characters), private-use,
// surrogate and unassigned code points, and variation selectors: anything invisible
// that could carry hidden text to the desk's model.
const UNSAFE = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Cn}\p{Variation_Selector}]/u;

export class IntakeError extends Error {
  constructor(message) {
    super(message);
    this.name = "IntakeError";
  }
}
const reject = (why) => {
  throw new IntakeError(why);
};

function plainText(value, field, max, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) reject(`${field} is required`);
    return undefined;
  }
  if (typeof value !== "string") reject(`${field} must be text`);
  if (UNSAFE.test(value)) reject(`${field} contains control or invisible characters`);
  const v = value.replace(/\s+/g, " ").trim();
  if (required && !v) reject(`${field} is required`);
  if ([...v].length > max) reject(`${field} is longer than ${max} characters`);
  return v || undefined;
}

export function idDate(id) {
  const m = ID.exec(id);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]) ? d : null;
}

// Parses and validates one batch. Returns the clean items (without addedBy,
// addedAt or skips, which the merge sets).
export function parseIncoming(raw, list) {
  if (!Object.hasOwn(LISTS, list)) reject("unknown list");
  if (typeof raw !== "string") reject("items must be a JSON string");
  if (raw.length > MAX_PAYLOAD_CHARS) reject(`items are longer than ${MAX_PAYLOAD_CHARS} characters`);
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    reject("items are not valid JSON");
  }
  if (!Array.isArray(parsed)) reject("items must be a JSON array");
  if (parsed.length > MAX_ITEMS) reject(`more than ${MAX_ITEMS} items`);
  const ids = new Set();
  return parsed.map((item, i) => {
    const at = `item ${i + 1}`;
    if (!item || typeof item !== "object" || Array.isArray(item)) reject(`${at} is not an object`);
    for (const k of Object.keys(item)) if (!KEYS.has(k)) reject(`${at} has an unexpected field`);
    if (typeof item.id !== "string" || !idDate(item.id)) reject(`${at} id must look like cos-YYYYMMDD-short-name`);
    if (ids.has(item.id)) reject(`${at} repeats an id`);
    ids.add(item.id);
    const out = { id: item.id, topic: plainText(item.topic, `${at} topic`, LIMITS.topic, { required: true }) };
    const angle = plainText(item.angle, `${at} angle`, LIMITS.angle);
    if (angle) out.angle = angle;
    const type = plainText(item.type, `${at} type`, LIMITS.type);
    if (type) {
      if (list === "news" && !Object.hasOwn(ASSIGNMENT_TYPES, type)) reject(`${at} type is not a news desk type`);
      if (list === "sports" && !/^[a-z][a-z-]*$/.test(type)) reject(`${at} type must be a lowercase word`);
      out.type = type;
    }
    if (item.sources !== undefined) {
      if (!Array.isArray(item.sources) || item.sources.length > LIMITS.sources) reject(`${at} sources must be a list of at most ${LIMITS.sources}`);
      out.sources = item.sources.map((s) => {
        const v = plainText(s, `${at} source`, LIMITS.source, { required: true });
        let u;
        try {
          u = new URL(v);
        } catch {
          reject(`${at} source is not a URL`);
        }
        if (u.protocol !== "https:" || u.username || u.password) reject(`${at} source must be a plain https URL`);
        return u.toString();
      });
    }
    return out;
  });
}

// existing: the list file's items. today: a Date. Returns { items, added, updated, withdrawn, ignored }.
export function mergeIncoming(existing, incoming, today) {
  if (!Array.isArray(existing)) reject("the current list is not a JSON array; fix it by hand first");
  const isCos = (it) => it && typeof it === "object" && it.addedBy === COS;
  const current = new Map(existing.filter(isCos).map((it) => [it.id, it]));
  const day = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const cos = [];
  const result = { added: [], updated: [], withdrawn: [], ignored: [] };
  for (const item of incoming) {
    const prior = current.get(item.id);
    if (prior) {
      cos.push({ ...item, addedBy: COS, addedAt: prior.addedAt, ...(Number.isInteger(prior.skips) && prior.skips > 0 ? { skips: prior.skips } : {}) });
      result.updated.push(item.id);
      continue;
    }
    const ageDays = (day - idDate(item.id)) / 86_400_000;
    if (ageDays < -1 || ageDays > NEW_ITEM_DAYS) {
      result.ignored.push(item.id);
      continue;
    }
    cos.push({ ...item, addedBy: COS, addedAt: day.toISOString().slice(0, 10) });
    result.added.push(item.id);
  }
  const kept = new Set(cos.map((it) => it.id));
  for (const id of current.keys()) if (!kept.has(id)) result.withdrawn.push(id);
  return { items: [...existing.filter((it) => !isCos(it)), ...cos], ...result };
}
