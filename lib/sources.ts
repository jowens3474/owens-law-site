// Builds the "Sources and documents" list: URLs linked in the body first,
// then outlets named in the body. No runtime imports so tests can load it.
export type Citation = { name: string; url?: string };
export type SourceItem = { key: string; label: string; href?: string };

const bareHost = (host: string): string => host.replace(/^www\./, "").toLowerCase();

function normalise(u: URL): string {
  const copy = new URL(u.href);
  copy.hash = "";
  return copy.href.replace(/\/+$/, "");
}

export function buildSources(
  hrefs: readonly string[],
  outlets: readonly Citation[],
  selfHost?: string,
): SourceItem[] {
  const out: SourceItem[] = [];
  const seen = new Set<string>();
  const hostCounts = new Map<string, number>();
  const self = selfHost ? bareHost(selfHost) : null;

  for (const raw of hrefs) {
    let u: URL;
    try {
      u = new URL(raw);
    } catch {
      continue;
    }
    const host = bareHost(u.hostname);
    if (self && host === self) continue;
    const norm = normalise(u);
    if (seen.has(norm)) continue;
    seen.add(norm);
    const n = (hostCounts.get(host) ?? 0) + 1;
    hostCounts.set(host, n);
    out.push({
      key: `u:${norm}`,
      label: n === 1 ? host : `${host} (${n})`,
      href: u.href,
    });
  }

  for (const o of outlets) {
    if (o.url) {
      try {
        if (hostCounts.has(bareHost(new URL(o.url).hostname))) continue;
      } catch {
        // an unparseable outlet URL is shown as plain text
      }
    }
    out.push({ key: `o:${o.name}`, label: o.name, href: o.url });
  }
  return out;
}
