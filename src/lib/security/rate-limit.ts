interface RateLimitEntry {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitEntry>();

/**
 * Lightweight in-memory sliding-window rate limiter.
 * For horizontally scaled production deployments, replace the Map backing store
 * with Redis / Upstash Ratelimit.
 */
export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number }
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const windowStart = now - options.windowMs;

  const entry = buckets.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

  if (entry.timestamps.length >= options.limit) {
    const oldest = entry.timestamps[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + options.windowMs,
    };
  }

  entry.timestamps.push(now);
  buckets.set(key, entry);

  // Opportunistic cleanup to keep memory bounded
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      const fresh = v.timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) buckets.delete(k);
      else buckets.set(k, { timestamps: fresh });
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - entry.timestamps.length),
    resetAt: now + options.windowMs,
  };
}
