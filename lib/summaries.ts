// Editor-written summaries only. Nothing here is generated. An article with
// no entry renders exactly as it did before. No runtime imports.
export type Summary = { points: string[]; editor: string; checked: string }; // checked is YYYY-MM-DD

export const SUMMARIES: Record<string, Summary> = {};

export function checkSummaries(
  entries: Record<string, Summary>,
  isKnownSlug: (slug: string) => boolean,
): void {
  for (const slug of Object.keys(entries)) {
    const s = entries[slug];
    if (!isKnownSlug(slug)) throw new Error(`summary for unknown slug: ${slug}`);
    if (!Array.isArray(s.points) || s.points.length < 2 || s.points.length > 4) {
      throw new Error(`summary needs 2 to 4 points: ${slug}`);
    }
    if (s.points.some((p) => typeof p !== "string" || p.trim() === "")) {
      throw new Error(`summary has a blank point: ${slug}`);
    }
    if (typeof s.editor !== "string" || s.editor.trim() === "") {
      throw new Error(`summary has a blank editor: ${slug}`);
    }
    if (typeof s.checked !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s.checked)) {
      throw new Error(`summary has a bad checked date: ${slug}`);
    }
  }
}

export function summaryFor(
  slug: string,
  entries: Record<string, Summary> = SUMMARIES,
): Summary | null {
  return Object.prototype.hasOwnProperty.call(entries, slug) ? entries[slug] : null;
}
