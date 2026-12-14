export type LinkSegment = { text: string; href?: string };

const URL_RE = /https?:\/\/[^\s<>"'‘’“”]+/g;
const TRAIL = new Set([".", ",", ";", ":", "]", "'", '"', "‘", "’", "“", "”"]);

function count(s: string, ch: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) if (s[i] === ch) n++;
  return n;
}

function trimUrl(raw: string): string {
  let end = raw.length;
  const opens = count(raw, "(");
  let closes = count(raw, ")");
  while (end > 0) {
    const ch = raw[end - 1];
    if (TRAIL.has(ch)) {
      end--;
    } else if (ch === ")" && closes > opens) {
      closes--;
      end--;
    } else {
      break;
    }
  }
  return raw.slice(0, end);
}

export function linkify(text: string): LinkSegment[] {
  const out: LinkSegment[] = [];
  let last = 0;
  const push = (t: string, href?: string) => {
    if (!t) return;
    const prev = out[out.length - 1];
    if (!href && prev && !prev.href) prev.text += t;
    else out.push(href ? { text: t, href } : { text: t });
  };
  for (const m of text.matchAll(URL_RE)) {
    const start = m.index ?? 0;
    const url = trimUrl(m[0]);
    push(text.slice(last, start));
    if (/^https?:\/\/[^\p{L}\p{N}]*$/u.test(url)) push(url);
    else push(url, url);
    last = start + url.length;
  }
  push(text.slice(last));
  return out;
}
