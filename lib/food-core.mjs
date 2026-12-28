// The parts of the food section that need no data and no browser: the
// directions link and the "Tried It" checklist format.
//
// Plain ESM with JSDoc types so the Next app (allowJs) and the node tests
// (lib/food.test.mjs) share one code path.

// Where the reader's checklist is saved in localStorage: a JSON array of spot
// ids. The "v1" lets a later format change start clean.
export const TRIED_STORAGE_KEY = "jw_food_tried_v1";

/**
 * A Google Maps search for the spot's name and address. On a phone it opens
 * the map app.
 * @param {{ name: string, address: string }} spot
 * @returns {string}
 */
export function directionsUrl(spot) {
  const query = encodeURIComponent(`${spot.name}, ${spot.address}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/**
 * Read a saved checklist. Anything that is not a JSON array of strings
 * (nothing saved yet, a damaged value) reads as an empty checklist.
 * @param {string | null | undefined} raw
 * @returns {string[]}
 */
export function parseTried(raw) {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((id) => typeof id === "string"))];
  } catch {
    return [];
  }
}

/**
 * The checklist with one spot switched: added if absent, removed if present.
 * @param {string[]} tried
 * @param {string} spotId
 * @returns {string[]}
 */
export function toggleTried(tried, spotId) {
  return tried.includes(spotId)
    ? tried.filter((id) => id !== spotId)
    : [...tried, spotId];
}

/**
 * How many of the given spots are on the checklist.
 * @param {string[]} tried
 * @param {string[]} spotIds
 * @returns {number}
 */
export function countTried(tried, spotIds) {
  const have = new Set(tried);
  return spotIds.filter((id) => have.has(id)).length;
}
