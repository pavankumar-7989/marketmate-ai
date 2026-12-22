import { describe, expect, it } from "vitest";
import {
  isPrivateIPv4,
  isPrivateIPv6,
  validateUrlSyntax,
} from "../src/lib/security/url-validator";

describe("SSRF & URL validation", () => {
  it("blocks private, loopback, link-local, and metadata IPv4 ranges", () => {
    expect(isPrivateIPv4("127.0.0.1")).toBe(true);
    expect(isPrivateIPv4("10.0.0.5")).toBe(true);
    expect(isPrivateIPv4("172.16.0.1")).toBe(true);
    expect(isPrivateIPv4("192.168.1.1")).toBe(true);
    expect(isPrivateIPv4("169.254.169.254")).toBe(true);
    expect(isPrivateIPv4("100.64.0.1")).toBe(true);
    expect(isPrivateIPv4("0.0.0.0")).toBe(true);
    expect(isPrivateIPv4("8.8.8.8")).toBe(false);
    expect(isPrivateIPv4("1.1.1.1")).toBe(false);
  });

  it("blocks private and mapped IPv6 addresses", () => {
    expect(isPrivateIPv6("::1")).toBe(true);
    expect(isPrivateIPv6("fc00::1")).toBe(true);
    expect(isPrivateIPv6("fe80::1")).toBe(true);
    expect(isPrivateIPv6("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateIPv6("::ffff:192.168.0.10")).toBe(true);
    expect(isPrivateIPv6("2001:4860:4860::8888")).toBe(false);
  });

  it("rejects non-HTTP schemes, credentials, and local hostnames", () => {
    expect(validateUrlSyntax("ftp://example.com").valid).toBe(false);
    expect(validateUrlSyntax("javascript:alert(1)").valid).toBe(false);
    expect(validateUrlSyntax("http://localhost:3000").valid).toBe(false);
    expect(validateUrlSyntax("http://metadata.google.internal").valid).toBe(false);
    expect(validateUrlSyntax("https://user:pass@example.com").valid).toBe(false);
    expect(validateUrlSyntax("http://127.0.0.1/admin").valid).toBe(false);
  });

  it("accepts valid public URLs and normalizes missing https scheme", () => {
    const res = validateUrlSyntax("example.com");
    expect(res.valid).toBe(true);
    expect(res.normalizedUrl).toBe("https://example.com/");
  });
});
