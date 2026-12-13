// SSRF-hardened fetch used by the gate to retrieve cited sources itself.
// All I/O is injected (fetchImpl, resolveImpl) so tests open no sockets.
import dns from "node:dns/promises";
import { sha256 } from "./util.mjs";

export class FetchGuardError extends Error {
  constructor(reason, message) {
    super(message ? `${reason}: ${message}` : reason);
    this.name = "FetchGuardError";
    this.reason = reason;
  }
}

// ---- IP classification ------------------------------------------------------

const NUMERIC_PART = /^(0x[0-9a-f]*|\d+)$/i;

function parseV4Part(part) {
  if (/^0x[0-9a-f]*$/i.test(part)) return part.length === 2 ? 0 : parseInt(part.slice(2), 16);
  if (/^0[0-7]*$/.test(part)) return part === "0" ? 0 : parseInt(part, 8);
  if (/^[1-9]\d*$/.test(part)) return parseInt(part, 10);
  return NaN; // e.g. 08 (bad octal)
}

// inet_aton-style parsing: 1-4 parts, each decimal, 0x hex or 0 octal, the last
// part filling the remaining bytes. Returns 4 bytes, null if the text is not
// numeric at all, or throws if it looks numeric but is malformed.
export function parseLooseIPv4(host) {
  const text = host.endsWith(".") ? host.slice(0, -1) : host;
  const parts = text.split(".");
  if (parts.length > 4 || !parts.every((p) => NUMERIC_PART.test(p))) return null;
  const nums = parts.map(parseV4Part);
  if (nums.some((n) => !Number.isFinite(n))) {
    throw new FetchGuardError("invalid_host", `malformed numeric host ${host}`);
  }
  const last = nums[nums.length - 1];
  const lastLimit = 256 ** (5 - nums.length);
  if (nums.slice(0, -1).some((n) => n > 255) || last >= lastLimit) {
    throw new FetchGuardError("invalid_host", `numeric host out of range ${host}`);
  }
  let value = last;
  nums.slice(0, -1).forEach((n, i) => {
    value += n * 256 ** (3 - i);
  });
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

export function isBlockedV4([a, b, c]) {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224 // multicast, reserved, broadcast
  );
}

function parseIPv6(input) {
  let s = input.split("%")[0];
  if (!s.includes(":")) return null;
  const lastColon = s.lastIndexOf(":");
  const tail = s.slice(lastColon + 1);
  if (tail.includes(".")) {
    const v4 = parseLooseIPv4(tail);
    if (!v4) return null;
    s = `${s.slice(0, lastColon + 1)}${((v4[0] << 8) | v4[1]).toString(16)}:${((v4[2] << 8) | v4[3]).toString(16)}`;
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  let groups;
  if (halves.length === 1) {
    if (head.length !== 8) return null;
    groups = head;
  } else {
    const fill = 8 - head.length - rest.length;
    if (fill < 1) return null;
    groups = [...head, ...Array(fill).fill("0"), ...rest];
  }
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/i.test(g))) return null;
  return groups.map((g) => parseInt(g, 16));
}

const v4Of = (hi, lo) => [hi >> 8, hi & 255, lo >> 8, lo & 255];

function isBlockedV6(g) {
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return isBlockedV4(v4Of(g[6], g[7]));
  if (g.slice(0, 4).every((x) => x === 0) && g[4] === 0xffff && g[5] === 0) return true; // ::ffff:0:a.b.c.d (IPv4-translated)
  if (g.slice(0, 6).every((x) => x === 0)) {
    return g[6] === 0 && g[7] <= 1 ? true : isBlockedV4(v4Of(g[6], g[7])); // ::, ::1, ::a.b.c.d
  }
  if (g[0] === 0x64 && g[1] === 0xff9b) {
    return g[2] !== 0 || g.slice(2, 6).some((x) => x !== 0) ? true : isBlockedV4(v4Of(g[6], g[7]));
  }
  if (g[0] === 0x2002) return isBlockedV4(v4Of(g[1], g[2])); // 6to4
  if (g[0] === 0x2001 && (g[1] === 0 || g[1] === 0xdb8)) return true; // Teredo, documentation
  if ((g[0] & 0xfe00) === 0xfc00) return true; // unique local
  if ((g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xffc0) === 0xfec0) return true; // link/site local
  if (g[0] >> 8 === 0xff) return true; // multicast
  return false;
}

// True when the address text is private/reserved or cannot be understood.
export function isBlockedAddress(address) {
  const text = String(address).trim().replace(/^\[|\]$/g, "");
  let v4;
  try {
    v4 = parseLooseIPv4(text);
  } catch {
    return true;
  }
  if (v4) return isBlockedV4(v4);
  let v6;
  try {
    v6 = parseIPv6(text);
  } catch {
    return true;
  }
  return v6 ? isBlockedV6(v6) : true;
}

// ---- allowlist and URL validation -------------------------------------------

// "example.com" matches that host only; "*.example.com" matches subdomains
// only; a RegExp is tested against the host. An empty list allows nothing.
export function hostAllowed(host, allowHosts) {
  return (allowHosts ?? []).some((pattern) => {
    if (pattern instanceof RegExp) return pattern.test(host);
    const p = String(pattern).toLowerCase();
    return p.startsWith("*.") ? host.endsWith(p.slice(1)) && host.length > p.length - 1 : host === p;
  });
}

const LOCAL_SUFFIXES = [".localhost", ".local", ".internal", ".localdomain", ".lan", ".home.arpa"];

async function defaultResolve(host) {
  const rows = await dns.lookup(host, { all: true });
  return rows.map((row) => row.address);
}

async function validateUrl(urlText, { allowHosts, resolveImpl }) {
  let u;
  try {
    u = new URL(urlText);
  } catch {
    throw new FetchGuardError("invalid_url", String(urlText).slice(0, 200));
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new FetchGuardError("bad_scheme", u.protocol);
  }
  if (u.username || u.password) throw new FetchGuardError("credentials_in_url");
  if (u.port && u.port !== "80" && u.port !== "443") {
    throw new FetchGuardError("bad_port", u.port);
  }
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.$/, "");
  if (!host) throw new FetchGuardError("invalid_url", "empty host");
  if (host === "localhost" || LOCAL_SUFFIXES.some((s) => host.endsWith(s))) {
    throw new FetchGuardError("private_address", host);
  }
  const literal = host.includes(":") || host.split(".").every((p) => NUMERIC_PART.test(p));
  if (literal) {
    // Literal IP in any notation (the URL parser normalizes most, we re-check).
    if (isBlockedAddress(host)) throw new FetchGuardError("private_address", host);
  }
  if (!hostAllowed(host, allowHosts)) throw new FetchGuardError("host_not_allowed", host);
  if (literal) return u;
  let addresses;
  try {
    addresses = (await resolveImpl(host)).map((a) => (typeof a === "string" ? a : a?.address));
  } catch (err) {
    throw new FetchGuardError("dns_failure", `${host}: ${err?.message}`);
  }
  if (!addresses.length || addresses.some((a) => typeof a !== "string")) {
    throw new FetchGuardError("dns_failure", host);
  }
  const bad = addresses.find((a) => isBlockedAddress(a));
  if (bad) throw new FetchGuardError("private_address", `${host} resolves to ${bad}`);
  return u;
}

// ---- fetching ---------------------------------------------------------------

async function readCapped(res, maxBytes) {
  const tooLarge = () => new FetchGuardError("too_large", `over ${maxBytes} bytes`);
  const reader = res.body?.getReader?.();
  if (!reader) {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxBytes) throw tooLarge();
    return buf;
  }
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function guardedFetch(url, options = {}) {
  const {
    fetchImpl = globalThis.fetch,
    resolveImpl = defaultResolve,
    allowHosts = [],
    maxBytes = 2_000_000,
    timeoutMs = 10_000,
    maxRedirects = 3,
    now = () => new Date(),
  } = options;
  const controller = new AbortController();
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new FetchGuardError("timeout", `${timeoutMs}ms`));
    }, timeoutMs);
  });
  deadline.catch(() => {});

  async function run() {
    let current = url;
    for (let hop = 0; ; hop++) {
      const u = await validateUrl(current, { allowHosts, resolveImpl });
      let res;
      try {
        res = await fetchImpl(u.href, {
          redirect: "manual",
          signal: controller.signal,
          headers: {
            accept: "text/*, application/json, application/pdf",
            "user-agent": "JacksonWireVerifier/1.0",
          },
        });
      } catch (err) {
        if (err instanceof FetchGuardError) throw err;
        throw new FetchGuardError("network_error", err?.message);
      }
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        await res.body?.cancel?.().catch?.(() => {});
        if (!location) throw new FetchGuardError("bad_redirect", "no location");
        if (hop >= maxRedirects) throw new FetchGuardError("too_many_redirects");
        try {
          current = new URL(location, u).href;
        } catch {
          throw new FetchGuardError("bad_redirect", location.slice(0, 200));
        }
        continue;
      }
      if (res.status < 200 || res.status >= 300) {
        throw new FetchGuardError("http_status", String(res.status));
      }
      const contentType = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      const textual =
        contentType.startsWith("text/") || contentType === "application/json" || contentType.endsWith("+json");
      const binary = contentType === "application/pdf";
      if (!textual && !binary) throw new FetchGuardError("content_type", contentType || "missing");
      const declared = Number(res.headers.get("content-length"));
      if (Number.isFinite(declared) && declared > maxBytes) {
        throw new FetchGuardError("too_large", `declared ${declared} bytes`);
      }
      const bytes = await readCapped(res, maxBytes);
      return {
        url,
        finalUrl: u.href,
        status: res.status,
        contentType,
        binary,
        text: binary ? "" : new TextDecoder("utf-8").decode(bytes),
        sha256: sha256(bytes),
        fetchedAt: now().toISOString(),
      };
    }
  }

  try {
    const work = run();
    work.catch(() => {});
    return await Promise.race([work, deadline]);
  } finally {
    clearTimeout(timer);
  }
}
