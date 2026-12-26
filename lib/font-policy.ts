// Which self-hosted font files to preload. File names carry a content hash, so
// entries are matched by family-name prefix, never by full name. A missing
// family throws so a font rename fails the build instead of silently dropping
// a preload.
const baseName = (e: string) => e.slice(e.lastIndexOf("/") + 1);

function pick(entries: readonly string[], prefix: string): string {
  // Upright files only: an italic file shares the family prefix.
  const hit = entries.find(
    (e) =>
      baseName(e).startsWith(prefix) &&
      baseName(e).endsWith(".woff2") &&
      !baseName(e).includes("-italic-"),
  );
  if (!hit) {
    throw new Error(`font-policy: no preload entry starting with "${prefix}"`);
  }
  return hit;
}

// Headline and UI fonts: needed on every page.
export function siteFontPreloads(entries: readonly string[]): string[] {
  return [
    pick(entries, "bodoni-moda-latin-"),
    pick(entries, "libre-franklin-latin-"),
  ];
}

// Article body serif, upright only.
export function articleFontPreloads(entries: readonly string[]): string[] {
  return [pick(entries, "source-serif-4-latin-")];
}
