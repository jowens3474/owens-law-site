// Validates the food section's data: data/food/spots.json and
// data/food/lists.json. Run with `npm run food:check`; lib/food.test.mjs runs
// the same checks under `npm test`. Exits 1 and prints each problem if the
// data is wrong. See docs/FOOD-SECTION.md.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_LIST_SIZE = 10;
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ["open", "closed"];

const isText = (v) => typeof v === "string" && v.trim().length > 0;

// A real calendar day written yyyy-mm-dd.
function isDay(v) {
  if (typeof v !== "string" || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/**
 * Every problem in the food data, as plain sentences. An empty array means
 * the data is valid.
 * @param {{ spots?: unknown }} spotsFile  contents of data/food/spots.json
 * @param {{ updated?: unknown, areas?: unknown, lists?: unknown }} listsFile  contents of data/food/lists.json
 * @returns {string[]}
 */
export function validateFood(spotsFile, listsFile) {
  const errors = [];
  const spots = Array.isArray(spotsFile?.spots) ? spotsFile.spots : null;
  const areas = Array.isArray(listsFile?.areas) ? listsFile.areas : null;
  const lists = Array.isArray(listsFile?.lists) ? listsFile.lists : null;
  if (!spots) errors.push("spots.json: \"spots\" must be an array");
  if (!areas) errors.push("lists.json: \"areas\" must be an array");
  if (!lists) errors.push("lists.json: \"lists\" must be an array");
  if (!spots || !areas || !lists) return errors;

  if (!isDay(listsFile.updated)) {
    errors.push("lists.json: \"updated\" must be a date written yyyy-mm-dd");
  }

  const areaSet = new Set();
  for (const area of areas) {
    if (!isText(area)) errors.push("lists.json: every area must be a non-empty string");
    else if (areaSet.has(area)) errors.push(`lists.json: area "${area}" is listed twice`);
    else areaSet.add(area);
  }

  const spotIds = new Set();
  for (const [i, spot] of spots.entries()) {
    const where = `spots.json: spot ${isText(spot?.id) ? `"${spot.id}"` : `#${i + 1}`}`;
    if (!isText(spot?.id) || !ID_RE.test(spot.id)) {
      errors.push(`${where}: id must be lowercase letters, numbers and hyphens`);
    } else if (spotIds.has(spot.id)) {
      errors.push(`${where}: id is used twice`);
    } else {
      spotIds.add(spot.id);
    }
    if (!isText(spot?.name)) errors.push(`${where}: name is missing`);
    if (!isText(spot?.address)) errors.push(`${where}: address is missing`);
    if (!isText(spot?.area)) errors.push(`${where}: area is missing`);
    else if (!areaSet.has(spot.area)) {
      errors.push(`${where}: area "${spot.area}" is not in lists.json "areas"`);
    }
    if (!STATUSES.includes(spot?.status)) {
      errors.push(`${where}: status must be "open" or "closed"`);
    }
  }

  const slugs = new Set();
  for (const [i, list] of lists.entries()) {
    const where = `lists.json: list ${isText(list?.slug) ? `"${list.slug}"` : `#${i + 1}`}`;
    if (!isText(list?.slug) || !ID_RE.test(list.slug)) {
      errors.push(`${where}: slug must be lowercase letters, numbers and hyphens`);
    } else if (slugs.has(list.slug)) {
      errors.push(`${where}: slug is used twice`);
    } else {
      slugs.add(list.slug);
    }
    if (!isText(list?.title)) errors.push(`${where}: title is missing`);
    if (!isText(list?.seoTitle)) errors.push(`${where}: seoTitle is missing`);
    if (list?.note !== undefined && !isText(list.note)) {
      errors.push(`${where}: note, when present, must be a non-empty string`);
    }

    // Ten entries, unless the list sets its own "size".
    let size = DEFAULT_LIST_SIZE;
    if (list?.size !== undefined) {
      if (Number.isInteger(list.size) && list.size > 0) size = list.size;
      else errors.push(`${where}: size, when present, must be a whole number above zero`);
    }
    const entries = Array.isArray(list?.entries) ? list.entries : null;
    if (!entries) {
      errors.push(`${where}: "entries" must be an array`);
      continue;
    }
    if (entries.length !== size) {
      errors.push(`${where}: has ${entries.length} entries, expected ${size}`);
    }

    const ranks = new Set();
    const listed = new Set();
    for (const [j, entry] of entries.entries()) {
      const at = `${where}, entry #${j + 1}`;
      if (!Number.isInteger(entry?.rank) || entry.rank < 1 || entry.rank > size) {
        errors.push(`${at}: rank must be a whole number from 1 to ${size}`);
      } else if (ranks.has(entry.rank)) {
        errors.push(`${at}: rank ${entry.rank} is used twice`);
      } else {
        ranks.add(entry.rank);
      }
      if (!isText(entry?.spot) || !spotIds.has(entry.spot)) {
        errors.push(`${at}: spot "${entry?.spot}" is not in spots.json`);
      } else if (listed.has(entry.spot)) {
        errors.push(`${at}: spot "${entry.spot}" is on this list twice`);
      } else {
        listed.add(entry.spot);
      }
      if (!isText(entry?.knownFor)) errors.push(`${at}: knownFor is missing`);
      if (typeof entry?.jasonsNote !== "string") {
        errors.push(`${at}: jasonsNote must be a string (empty until Jason visits)`);
      }
      if (entry?.visited !== null && !isDay(entry?.visited)) {
        errors.push(`${at}: visited must be null or a date written yyyy-mm-dd`);
      }
    }
    for (let rank = 1; rank <= size; rank++) {
      if (!ranks.has(rank)) errors.push(`${where}: no entry has rank ${rank}`);
    }
  }

  return errors;
}

function main() {
  const root = join(fileURLToPath(import.meta.url), "../..");
  const read = (name) => JSON.parse(readFileSync(join(root, "data/food", name), "utf8"));
  let errors;
  try {
    errors = validateFood(read("spots.json"), read("lists.json"));
  } catch (e) {
    errors = [`could not read the food data: ${e.message}`];
  }
  if (errors.length) {
    console.error(`food-check: ${errors.length} problem(s)`);
    for (const e of errors) console.error(`  ${e}`);
    return 1;
  }
  console.log("food-check: OK");
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main());
}
