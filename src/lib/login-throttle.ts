// Limits password guessing on the owner login. Failed attempts are counted per
// client address inside a rolling window; a successful sign-in clears the count.
// State lives in process memory, which is correct for the single-instance
// deployment Kite targets.
export type FailureThrottle = {
  isLocked(key: string): boolean;
  recordFailure(key: string): void;
  reset(key: string): void;
};

export function createFailureThrottle(
  maxFailures = 8,
  windowMs = 15 * 60 * 1000,
  now: () => number = Date.now
): FailureThrottle {
  const failures = new Map<string, { count: number; windowStart: number }>();

  function current(key: string) {
    const entry = failures.get(key);
    if (!entry) return undefined;
    if (now() - entry.windowStart >= windowMs) {
      failures.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    isLocked(key) {
      const entry = current(key);
      return Boolean(entry && entry.count >= maxFailures);
    },
    recordFailure(key) {
      const entry = current(key);
      if (entry) entry.count += 1;
      else failures.set(key, { count: 1, windowStart: now() });
      if (failures.size > 5_000) {
        for (const k of [...failures.keys()]) current(k);
      }
    },
    reset(key) {
      failures.delete(key);
    },
  };
}

/** Best-effort client address for throttling. Only the first hop of a forwarded header is used. */
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
