import dns from "node:dns/promises";
import net from "node:net";

const MAX_REDIRECTS = 5;
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB cap

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
  "0.0.0.0",
  "[::1]",
  "::1",
]);

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
}

/**
 * Checks whether an IPv4 address falls inside private, loopback, link-local,
 * multicast, or cloud metadata ranges.
 */
export function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true; // treat malformed as unsafe
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8 "this network"
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & AWS/GCP metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved
  return false;
}

/**
 * Checks whether an IPv6 address is loopback, unique-local, link-local,
 * multicast, or an IPv4-mapped private IP.
 */
export function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // fc00::/7 ULA
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true; // fe80::/10 link-local
  }
  if (normalized.startsWith("ff")) return true; // multicast
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
  }
  return false;
}

export function isPrivateIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * Pure syntactic URL validation (no DNS calls) suitable for both client & server.
 */
export function validateUrlSyntax(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter a website URL." };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, error: "Invalid URL format. Example: https://yourbusiness.com" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, error: "Only http:// and https:// URLs are allowed." };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: "URLs containing credentials are not allowed." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes(".")) {
    return { valid: false, error: "Please enter a public domain name (e.g., example.com)." };
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".arpa")
  ) {
    return { valid: false, error: "Local and internal hostnames are blocked for security." };
  }

  // Block raw numeric IPs that resolve to private networks
  const cleanHost = hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(cleanHost)) {
    if (isPrivateIp(cleanHost)) {
      return { valid: false, error: "Private, loopback, and reserved IP addresses are blocked." };
    }
  }

  parsed.hash = "";
  return { valid: true, normalizedUrl: parsed.toString() };
}

/**
 * Full server-side SSRF validation including DNS resolution checks.
 */
export async function validateSafePublicUrl(rawInput: string): Promise<UrlValidationResult> {
  const syntax = validateUrlSyntax(rawInput);
  if (!syntax.valid || !syntax.normalizedUrl) return syntax;

  const parsed = new URL(syntax.normalizedUrl);
  const cleanHost = parsed.hostname.replace(/^\[|\]$/g, "");

  if (net.isIP(cleanHost)) {
    return isPrivateIp(cleanHost)
      ? { valid: false, error: "Private network IP addresses are not permitted." }
      : syntax;
  }

  try {
    const records = await dns.lookup(cleanHost, { all: true, verbatim: true });
    if (!records.length) {
      return { valid: false, error: "Could not resolve domain name." };
    }
    for (const record of records) {
      if (isPrivateIp(record.address)) {
        return {
          valid: false,
          error: "This domain resolves to a private or restricted network address.",
        };
      }
    }
  } catch {
    return {
      valid: false,
      error: "Could not resolve domain name. Please check the URL and try again.",
    };
  }

  return syntax;
}

export interface SafeFetchResult {
  url: string;
  status: number;
  headers: Headers;
  bodyText: string;
  responseTimeMs: number;
}

/**
 * Fetches a public URL with SSRF protection, manual redirect validation,
 * timeout enforcement, and response byte size cap.
 */
export async function safeFetch(
  initialUrl: string,
  options: {
    method?: "GET" | "HEAD";
    timeoutMs?: number;
    maxBytes?: number;
    maxRedirects?: number;
  } = {}
): Promise<SafeFetchResult> {
  const method = options.method ?? "GET";
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxRedirects = options.maxRedirects ?? MAX_REDIRECTS;

  let currentUrl = initialUrl;
  const startTime = Date.now();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = await validateSafePublicUrl(currentUrl);
    if (!check.valid || !check.normalizedUrl) {
      throw new Error(check.error ?? "Unsafe URL blocked.");
    }
    currentUrl = check.normalizedUrl;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res: Response;
    try {
      res = await fetch(currentUrl, {
        method,
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "MarketMateAI-Auditor/1.0 (+https://marketmate.ai/bot)",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        cache: "no-store",
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error(`Request timed out after ${timeoutMs / 1000}s.`);
      }
      throw new Error("Could not connect to the website.");
    }

    if (res.status >= 300 && res.status < 400) {
      clearTimeout(timer);
      const location = res.headers.get("location");
      if (!location) {
        throw new Error("Received redirect without a Location header.");
      }
      if (hop === maxRedirects) {
        throw new Error("Too many redirects.");
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    let bodyText = "";
    if (method !== "HEAD" && res.body) {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            received += value.byteLength;
            if (received > maxBytes) {
              chunks.push(value.subarray(0, value.byteLength - (received - maxBytes)));
              await reader.cancel();
              break;
            }
            chunks.push(value);
          }
        }
      } finally {
        clearTimeout(timer);
      }
      const merged = new Uint8Array(
        chunks.reduce((acc, chunk) => acc + chunk.byteLength, 0)
      );
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      bodyText = new TextDecoder("utf-8", { fatal: false }).decode(merged);
    } else {
      clearTimeout(timer);
    }

    return {
      url: currentUrl,
      status: res.status,
      headers: res.headers,
      bodyText,
      responseTimeMs: Date.now() - startTime,
    };
  }

  throw new Error("Redirect limit exceeded.");
}
